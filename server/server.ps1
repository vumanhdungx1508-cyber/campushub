# ==============================================================================
# CampusHub School Backend Server
# REST API & Static File Server running on native Windows PowerShell (TcpListener)
# No Node.js / Python / Admin rights required!
# ==============================================================================

param(
    [int]$Port = 8080,
    [string]$RootPath = (Join-Path $PSScriptRoot "..")
)

$ErrorActionPreference = "Stop"
$DatabasePath = Join-Path $PSScriptRoot "database.json"

# Load database
function Get-Database {
    if (Test-Path $DatabasePath) {
        $raw = [System.IO.File]::ReadAllText($DatabasePath, [System.Text.Encoding]::UTF8)
        return ConvertFrom-Json $raw
    } else {
        throw "database.json not found at $DatabasePath"
    }
}

# Save database
function Save-Database($db) {
    $json = ConvertTo-Json $db -Depth 10
    [System.IO.File]::WriteAllText($DatabasePath, $json, [System.Text.Encoding]::UTF8)
}

function Get-MimeType($extension) {
    switch ($extension.ToLower()) {
        ".html" { return "text/html; charset=utf-8" }
        ".htm"  { return "text/html; charset=utf-8" }
        ".css"  { return "text/css; charset=utf-8" }
        ".js"   { return "application/javascript; charset=utf-8" }
        ".json" { return "application/json; charset=utf-8" }
        ".png"  { return "image/png" }
        ".jpg"  { return "image/jpeg" }
        ".jpeg" { return "image/jpeg" }
        ".gif"  { return "image/gif" }
        ".svg"  { return "image/svg+xml" }
        ".ico"  { return "image/x-icon" }
        default { return "application/octet-stream" }
    }
}

function Send-HttpResponse($stream, [int]$statusCode, [string]$statusText, [string]$contentType, [byte[]]$bodyBytes) {
    $len = if ($bodyBytes) { $bodyBytes.Length } else { 0 }
    $headers = "HTTP/1.1 $statusCode $statusText`r`n" +
               "Content-Type: $contentType`r`n" +
               "Content-Length: $len`r`n" +
               "Access-Control-Allow-Origin: *`r`n" +
               "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`r`n" +
               "Access-Control-Allow-Headers: Content-Type, Authorization`r`n" +
               "Connection: close`r`n`r`n"
    $headBytes = [System.Text.Encoding]::UTF8.GetBytes($headers)
    $stream.Write($headBytes, 0, $headBytes.Length)
    if ($len -gt 0) {
        $stream.Write($bodyBytes, 0, $len)
    }
    $stream.Flush()
}

function Send-JsonResponse($stream, $data, [int]$statusCode = 200) {
    $jsonString = ConvertTo-Json $data -Depth 10 -Compress
    $buffer = [System.Text.Encoding]::UTF8.GetBytes($jsonString)
    $statusText = switch ($statusCode) {
        200 { "OK" }
        201 { "Created" }
        400 { "Bad Request" }
        401 { "Unauthorized" }
        403 { "Forbidden" }
        404 { "Not Found" }
        500 { "Internal Server Error" }
        default { "OK" }
    }
    Send-HttpResponse $stream $statusCode $statusText "application/json; charset=utf-8" $buffer
}

function Send-FileResponse($stream, $filePath) {
    if (-not (Test-Path $filePath)) {
        $notFoundBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $filePath")
        Send-HttpResponse $stream 404 "Not Found" "text/plain; charset=utf-8" $notFoundBytes
        return
    }
    $ext = [System.IO.Path]::GetExtension($filePath)
    $mime = Get-MimeType $ext
    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    Send-HttpResponse $stream 200 "OK" $mime $bytes
}

# Start TCP Listener on Any IP (IPv4)
$endpoint = New-Object System.Net.IPEndPoint([System.Net.IPAddress]::Any, $Port)
$listener = New-Object System.Net.Sockets.TcpListener($endpoint)

try {
    $listener.Start()
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "🎓 CampusHub School Server dang chay tai: http://localhost:$Port" -ForegroundColor Cyan
    Write-Host "📂 Thu muc goc web: $RootPath" -ForegroundColor DarkGray
    Write-Host "💾 Co so du lieu:  $DatabasePath" -ForegroundColor DarkGray
    Write-Host "Bam Ctrl+C de dung may chu." -ForegroundColor Yellow
    Write-Host "==========================================================" -ForegroundColor Green
} catch {
    Write-Host "Loi khoi dong Server: $_" -ForegroundColor Red
    exit 1
}

# Request processing loop
while ($true) {
    try {
        $client = $listener.AcceptTcpClient()
    } catch {
        break
    }

    try {
        $stream = $client.GetStream()
        $stream.ReadTimeout = 4000
        $stream.WriteTimeout = 4000

        # Read HTTP request header
        $mem = New-Object System.IO.MemoryStream
        $buf = New-Object byte[] 4096
        $headerEnd = -1

        while ($true) {
            $bytesRead = $stream.Read($buf, 0, $buf.Length)
            if ($bytesRead -le 0) { break }
            $mem.Write($buf, 0, $bytesRead)

            $allBytes = $mem.ToArray()
            for ($i = 3; $i -lt $allBytes.Length; $i++) {
                if ($allBytes[$i-3] -eq 13 -and $allBytes[$i-2] -eq 10 -and $allBytes[$i-1] -eq 13 -and $allBytes[$i] -eq 10) {
                    $headerEnd = $i + 1
                    break
                }
            }
            if ($headerEnd -gt 0) { break }
        }

        if ($headerEnd -le 0) {
            $client.Close()
            continue
        }

        $allBytes = $mem.ToArray()
        $headerText = [System.Text.Encoding]::UTF8.GetString($allBytes, 0, $headerEnd)
        $headerLines = $headerText -split "`r`n"
        $reqTokens = $headerLines[0] -split " "
        $method = $reqTokens[0].ToUpper()
        $rawUrl = $reqTokens[1]

        # Extract url path without query params
        $urlPath = $rawUrl
        if ($urlPath.Contains("?")) {
            $urlPath = $urlPath.Substring(0, $urlPath.IndexOf("?"))
        }

        # Handle CORS Preflight
        if ($method -eq "OPTIONS") {
            Send-HttpResponse $stream 200 "OK" "text/plain" (New-Object byte[] 0)
            $client.Close()
            continue
        }

        # Parse Content-Length
        $contentLength = 0
        foreach ($hl in $headerLines) {
            if ($hl -match "^Content-Length:\s*(\d+)") {
                $contentLength = [int]$matches[1]
            }
        }

        # Read Request Body
        $body = $null
        if ($contentLength -gt 0) {
            $bodyBytesAlready = $allBytes.Length - $headerEnd
            $bodyMem = New-Object System.IO.MemoryStream
            if ($bodyBytesAlready -gt 0) {
                $take = [Math]::Min($bodyBytesAlready, $contentLength)
                $bodyMem.Write($allBytes, $headerEnd, $take)
            }
            while ($bodyMem.Length -lt $contentLength) {
                $toRead = [Math]::Min(4096, ($contentLength - $bodyMem.Length))
                $r = $stream.Read($buf, 0, $toRead)
                if ($r -le 0) { break }
                $bodyMem.Write($buf, 0, $r)
            }
            $rawBody = [System.Text.Encoding]::UTF8.GetString($bodyMem.ToArray())
            if (-not [string]::IsNullOrWhiteSpace($rawBody)) {
                try {
                    $body = ConvertFrom-Json $rawBody
                } catch {}
            }
        }

        # ----------------- API ROUTING -----------------
        if ($urlPath.StartsWith("/api/")) {
            $db = Get-Database

            # GET /api/health
            if ($urlPath -eq "/api/health" -and $method -eq "GET") {
                Send-JsonResponse $stream @{
                    status = "ok"
                    server = "CampusHub Admin Server (PowerShell TcpListener)"
                    version = "2.0"
                    userCount = $db.users.Count
                    timestamp = (Get-Date).ToString("o")
                }
                $client.Close()
                continue
            }

            # POST /api/login
            if ($urlPath -eq "/api/login" -and $method -eq "POST") {
                $email = $body.email.Trim().ToLower()
                $password = $body.password

                $matchedUser = $db.users | Where-Object { 
                    ($_.email.ToLower() -eq $email -or $_.studentCode.ToLower() -eq $email) -and $_.password -eq $password 
                } | Select-Object -First 1

                if ($matchedUser) {
                    $safeUser = $matchedUser | Select-Object id, studentCode, name, email, role, grade, className, mustChangePassword, passwordChangedAt, bio, skills, createdAt
                    Send-JsonResponse $stream @{
                        success = $true
                        user = $safeUser
                        mustChangePassword = [bool]$matchedUser.mustChangePassword
                        message = "Đăng nhập thành công!"
                    }
                } else {
                    Send-JsonResponse $stream @{
                        success = $false
                        message = "Email/Mã số hoặc mật khẩu không chính xác!"
                    } 401
                }
                $client.Close()
                continue
            }

            # POST /api/change-password
            if ($urlPath -eq "/api/change-password" -and $method -eq "POST") {
                $userId = $body.userId
                $oldPassword = $body.oldPassword
                $newPassword = $body.newPassword

                if ([string]::IsNullOrWhiteSpace($newPassword) -or $newPassword.Length -lt 6) {
                    Send-JsonResponse $stream @{
                        success = $false
                        message = "Mật khẩu mới phải có tối thiểu 6 ký tự!"
                    } 400
                    $client.Close()
                    continue
                }

                $user = $db.users | Where-Object { $_.id -eq $userId } | Select-Object -First 1
                if (-not $user) {
                    Send-JsonResponse $stream @{ success = $false; message = "Không tìm thấy tài khoản!" } 404
                    $client.Close()
                    continue
                }

                # Verify old password if provided
                if ($oldPassword -and $user.password -ne $oldPassword) {
                    Send-JsonResponse $stream @{ success = $false; message = "Mật khẩu hiện tại không đúng!" } 400
                    $client.Close()
                    continue
                }

                # Update password in database
                $user.password = $newPassword
                $user.mustChangePassword = $false
                $user.passwordChangedAt = (Get-Date).ToString("o")

                # Add Audit Log
                $newLog = @{
                    id = "log" + (Get-Date).Ticks
                    timestamp = (Get-Date).ToString("o")
                    actor = $user.email
                    action = "CHANGE_PASSWORD"
                    target = $user.email
                    details = "Học sinh $($user.name) ($($user.className)) đã tự đổi mật khẩu thành công."
                }
                $db.auditLogs = @($newLog) + @($db.auditLogs)

                Save-Database $db

                Send-JsonResponse $stream @{
                    success = $true
                    message = "Đổi mật khẩu thành công! Thông tin đã được cập nhật trên máy chủ."
                    passwordChangedAt = $user.passwordChangedAt
                }
                $client.Close()
                continue
            }

            # POST /api/admin/create-user
            if ($urlPath -eq "/api/admin/create-user" -and $method -eq "POST") {
                $adminId = $body.adminId
                $adminUser = $db.users | Where-Object { $_.id -eq $adminId -and $_.role -eq "admin" } | Select-Object -First 1
                if (-not $adminUser) {
                    Send-JsonResponse $stream @{ success = $false; message = "Chỉ Quản trị viên mới có quyền tạo tài khoản!" } 403
                    $client.Close()
                    continue
                }

                $email = $body.email.Trim().ToLower()
                $studentCode = if ($body.studentCode) { $body.studentCode.Trim().ToUpper() } else { "HS-" + (Get-Random -Minimum 1000 -Maximum 9999) }
                $name = $body.name.Trim()
                $className = $body.className.Trim()
                $grade = $body.grade
                $role = if ($body.role) { $body.role } else { "student" }
                $initialPassword = if ($body.initialPassword) { $body.initialPassword } else { "School@2026" }

                # Check duplicate
                $exists = $db.users | Where-Object { $_.email.ToLower() -eq $email -or $_.studentCode.ToLower() -eq $studentCode.ToLower() }
                if ($exists) {
                    Send-JsonResponse $stream @{ success = $false; message = "Email hoặc Mã học sinh đã tồn tại trong hệ thống!" } 400
                    $client.Close()
                    continue
                }

                $newUserId = "u" + ($db.users.Count + 1)
                $newUser = @{
                    id = $newUserId
                    studentCode = $studentCode
                    name = $name
                    email = $email
                    password = $initialPassword
                    role = $role
                    grade = [string]$grade
                    className = $className
                    mustChangePassword = $true
                    passwordChangedAt = $null
                    bio = ""
                    skills = @()
                    createdAt = (Get-Date).ToString("o")
                }

                $db.users += $newUser

                # Audit Log
                $newLog = @{
                    id = "log" + (Get-Date).Ticks
                    timestamp = (Get-Date).ToString("o")
                    actor = $adminUser.email
                    action = "CREATE_USER"
                    target = $email
                    details = "Admin cấp tài khoản mới cho học sinh $name ($className) - Mã: $studentCode"
                }
                $db.auditLogs = @($newLog) + @($db.auditLogs)

                Save-Database $db

                Send-JsonResponse $stream @{
                    success = $true
                    message = "Đã tạo tài khoản học sinh thành công trên máy chủ!"
                    user = $newUser
                }
                $client.Close()
                continue
            }

            # POST /api/admin/batch-create-users
            if ($urlPath -eq "/api/admin/batch-create-users" -and $method -eq "POST") {
                $userList = $body.users
                $created = 0
                $skipped = 0

                foreach ($item in $userList) {
                    $email = $item.email.Trim().ToLower()
                    $exists = $db.users | Where-Object { $_.email.ToLower() -eq $email }
                    if ($exists) {
                        $skipped++
                        continue
                    }

                    $newUserId = "u" + ($db.users.Count + 1)
                    $newUser = @{
                        id = $newUserId
                        studentCode = if ($item.studentCode) { $item.studentCode } else { "HS-" + (Get-Random -Minimum 1000 -Maximum 9999) }
                        name = $item.name.Trim()
                        email = $email
                        password = if ($item.password) { $item.password } else { "School@2026" }
                        role = "student"
                        grade = [string]$item.grade
                        className = $item.className
                        mustChangePassword = $true
                        passwordChangedAt = $null
                        bio = ""
                        skills = @()
                        createdAt = (Get-Date).ToString("o")
                    }
                    $db.users += $newUser
                    $created++
                }

                # Audit Log
                $newLog = @{
                    id = "log" + (Get-Date).Ticks
                    timestamp = (Get-Date).ToString("o")
                    actor = "Admin"
                    action = "BATCH_CREATE_USERS"
                    target = "Batch"
                    details = "Admin cấp hàng loạt $created tài khoản học sinh (bỏ qua $skipped tài khoản trùng lặp)."
                }
                $db.auditLogs = @($newLog) + @($db.auditLogs)

                Save-Database $db

                Send-JsonResponse $stream @{
                    success = $true
                    createdCount = $created
                    skippedCount = $skipped
                    message = "Cấp thành công $created tài khoản học sinh mới!"
                }
                $client.Close()
                continue
            }

            # POST /api/admin/reset-password
            if ($urlPath -eq "/api/admin/reset-password" -and $method -eq "POST") {
                $userId = $body.userId
                $newPassword = if ($body.newPassword) { $body.newPassword } else { "School@2026" }

                $targetUser = $db.users | Where-Object { $_.id -eq $userId } | Select-Object -First 1
                if ($targetUser) {
                    $targetUser.password = $newPassword
                    $targetUser.mustChangePassword = $true
                    $targetUser.passwordChangedAt = $null

                    $newLog = @{
                        id = "log" + (Get-Date).Ticks
                        timestamp = (Get-Date).ToString("o")
                        actor = "Admin"
                        action = "RESET_PASSWORD"
                        target = $targetUser.email
                        details = "Admin đã đặt lại mật khẩu cho học sinh $($targetUser.name) ($($targetUser.className)) về: $newPassword"
                    }
                    $db.auditLogs = @($newLog) + @($db.auditLogs)

                    Save-Database $db
                    Send-JsonResponse $stream @{ success = $true; message = "Đã đặt lại mật khẩu về: $newPassword" }
                } else {
                    Send-JsonResponse $stream @{ success = $false; message = "Không tìm thấy học sinh!" } 404
                }
                $client.Close()
                continue
            }

            # GET /api/users
            if ($urlPath -eq "/api/users" -and $method -eq "GET") {
                $safeUsers = $db.users | ForEach-Object {
                    [PSCustomObject]@{
                        id = $_.id
                        studentCode = $_.studentCode
                        name = $_.name
                        email = $_.email
                        role = $_.role
                        grade = $_.grade
                        className = $_.className
                        mustChangePassword = [bool]$_.mustChangePassword
                        passwordChangedAt = $_.passwordChangedAt
                        createdAt = $_.createdAt
                    }
                }
                Send-JsonResponse $stream @{
                    users = $safeUsers
                    auditLogs = $db.auditLogs
                }
                $client.Close()
                continue
            }

            # GET /api/data (full app state)
            if ($urlPath -eq "/api/data" -and $method -eq "GET") {
                Send-JsonResponse $stream $db
                $client.Close()
                continue
            }

            # POST /api/data (save/sync entities like recruitments, posts, etc.)
            if ($urlPath -eq "/api/data" -and $method -eq "POST") {
                if ($body.recruitments) { $db.recruitments = $body.recruitments }
                if ($body.events) { $db.events = $body.events }
                if ($body.forumPosts) { $db.forumPosts = $body.forumPosts }
                if ($body.activities) { $db.activities = $body.activities }
                if ($body.announcements) { $db.announcements = $body.announcements }
                Save-Database $db
                Send-JsonResponse $stream @{ success = $true; message = "Dữ liệu đã được lưu trên máy chủ!" }
                $client.Close()
                continue
            }

            # Unknown API route
            Send-JsonResponse $stream @{ error = "API route not found: $urlPath" } 404
            $client.Close()
            continue
        }

        # ----------------- STATIC FILE SERVING -----------------
        if ($urlPath -eq "/" -or $urlPath -eq "") {
            $urlPath = "/index.html"
        }

        $cleanPath = $urlPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
        $filePath = Join-Path $RootPath $cleanPath

        Send-FileResponse $stream $filePath
        $client.Close()

    } catch {
        # ignore or log client socket error
        try { $client.Close() } catch {}
    }
}
