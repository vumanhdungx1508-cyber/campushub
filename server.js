/**
 * CampusHub School Server — Node.js / Express
 * Thay thế server.ps1, chạy được trên Render.com / Railway / VPS 24/7
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;
const DB_PATH = path.join(__dirname, 'server', 'database.json');

// ─── Middleware ───────────────────────────────────────────────
app.use(express.json({ limit: '20mb' }));
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

// Serve static files (HTML, CSS, JS, images)
app.use(express.static(path.join(__dirname)));

// ─── Database helpers ─────────────────────────────────────────
function readDB() {
    try {
        return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch (e) {
        console.error('DB read error:', e.message);
        return { users: [], recruitments: [], events: [], forumPosts: [], activities: [], notifications: [], auditLogs: [], announcements: [] };
    }
}

function writeDB(db) {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

// ─── API Routes ───────────────────────────────────────────────

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'CampusHub Server đang hoạt động ✅', time: new Date().toISOString() });
});

// Get all app data
app.get('/api/data', (req, res) => {
    const db = readDB();
    // Remove passwords before sending
    const safeUsers = (db.users || []).map(u => {
        const { password, ...safe } = u;
        return safe;
    });
    res.json({ ...db, users: safeUsers });
});

// Save app data (recruitments, posts, events, etc.)
app.post('/api/data', (req, res) => {
    const db = readDB();
    const body = req.body;
    if (body.recruitments)  db.recruitments  = body.recruitments;
    if (body.events)        db.events        = body.events;
    if (body.forumPosts)    db.forumPosts    = body.forumPosts;
    if (body.activities)    db.activities    = body.activities;
    if (body.announcements) db.announcements = body.announcements;
    writeDB(db);
    res.json({ success: true, message: 'Dữ liệu đã được lưu trên máy chủ!' });
});

// Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const db = readDB();
    const user = (db.users || []).find(u =>
        u.email.toLowerCase() === (email || '').toLowerCase().trim() &&
        u.password === password
    );
    if (!user) {
        return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng!' });
    }
    // Add audit log
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.push({ action: 'LOGIN', userId: user.id, timestamp: new Date().toISOString(), details: `Đăng nhập thành công: ${user.name}` });
    writeDB(db);
    const { password: _pw, ...safeUser } = user;
    res.json({ success: true, user: safeUser, mustChangePassword: !!user.mustChangePassword });
});

// Change password (student self-service)
app.post('/api/change-password', (req, res) => {
    const { userId, oldPassword, newPassword } = req.body;
    const db = readDB();
    const user = (db.users || []).find(u => u.id === userId);
    if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
    if (user.password !== oldPassword) return res.status(401).json({ success: false, message: 'Mật khẩu cũ không đúng!' });
    if (!newPassword || newPassword.length < 6) return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' });
    user.password = newPassword;
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date().toISOString();
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.push({ action: 'CHANGE_PASSWORD', userId: user.id, timestamp: new Date().toISOString(), details: `Học sinh ${user.name} đã đổi mật khẩu.` });
    writeDB(db);
    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
});

// Admin: Get all users (with passwords for admin panel)
app.get('/api/admin/users', (req, res) => {
    const db = readDB();
    res.json({ success: true, users: db.users || [] });
});

// Admin: Create single user
app.post('/api/admin/create-user', (req, res) => {
    const db = readDB();
    const data = req.body;
    db.users = db.users || [];
    if (db.users.find(u => u.email.toLowerCase() === (data.email || '').toLowerCase())) {
        return res.status(400).json({ success: false, message: 'Email đã tồn tại trong hệ thống!' });
    }
    const newUser = {
        id: 'u' + Date.now(),
        studentCode: data.studentCode || '',
        name: data.name || '',
        email: (data.email || '').toLowerCase().trim(),
        password: data.initialPassword || 'School@2026',
        role: data.role || 'student',
        class: data.class || '',
        grade: data.grade || '',
        mustChangePassword: true,
        passwordChangedAt: null,
        createdAt: new Date().toISOString(),
        createdBy: data.createdBy || 'admin'
    };
    db.users.push(newUser);
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.push({ action: 'CREATE_USER', timestamp: new Date().toISOString(), details: `Tạo tài khoản: ${newUser.name} (${newUser.email})` });
    writeDB(db);
    const { password: _pw, ...safeUser } = newUser;
    res.json({ success: true, user: safeUser, message: `Tạo tài khoản thành công cho ${newUser.name}!` });
});

// Admin: Batch create users
app.post('/api/admin/batch-create-users', (req, res) => {
    const db = readDB();
    db.users = db.users || [];
    const items = req.body.users || [];
    let created = 0, skipped = 0;
    for (const item of items) {
        if (db.users.find(u => u.email.toLowerCase() === (item.email || '').toLowerCase())) { skipped++; continue; }
        db.users.push({
            id: 'u' + Date.now() + Math.random().toString(36).slice(2, 6),
            studentCode: item.studentCode || '',
            name: item.name || '',
            email: (item.email || '').toLowerCase().trim(),
            password: item.password || 'School@2026',
            role: item.role || 'student',
            class: item.class || '',
            grade: item.grade || '',
            mustChangePassword: true,
            passwordChangedAt: null,
            createdAt: new Date().toISOString(),
            createdBy: 'admin'
        });
        created++;
    }
    writeDB(db);
    res.json({ success: true, created, skipped, message: `Đã tạo ${created} tài khoản, bỏ qua ${skipped} tài khoản trùng.` });
});

// Admin: Reset password
app.post('/api/admin/reset-password', (req, res) => {
    const { userId, newPassword } = req.body;
    const db = readDB();
    const user = (db.users || []).find(u => u.id === userId);
    if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
    user.password = newPassword || 'School@2026';
    user.mustChangePassword = true;
    user.passwordChangedAt = null;
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.push({ action: 'RESET_PASSWORD', userId: user.id, timestamp: new Date().toISOString(), details: `Admin đặt lại mật khẩu của ${user.name}` });
    writeDB(db);
    res.json({ success: true, message: `Đã đặt lại mật khẩu cho ${user.name}!` });
});

// Admin: Delete user
app.delete('/api/admin/users/:userId', (req, res) => {
    const db = readDB();
    const idx = (db.users || []).findIndex(u => u.id === req.params.userId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
    const removed = db.users.splice(idx, 1)[0];
    writeDB(db);
    res.json({ success: true, message: `Đã xóa tài khoản ${removed.name}!` });
});

// Admin: Get audit logs
app.get('/api/admin/audit-logs', (req, res) => {
    const db = readDB();
    res.json({ success: true, logs: (db.auditLogs || []).slice(-200).reverse() });
});

// Fallback: serve index.html for any unknown route
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ─── Start server ─────────────────────────────────────────────
app.listen(PORT, () => {
    console.log('='.repeat(55));
    console.log(`🎓 CampusHub Server đang chạy tại: http://localhost:${PORT}`);
    console.log(`💾 Cơ sở dữ liệu: ${DB_PATH}`);
    console.log('='.repeat(55));
});
