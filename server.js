/**
 * CampusHub School Server — Node.js / Express + SQLite (sql.js)
 * Hỗ trợ lưu trữ & truy vấn nhanh > 1.000 - 50.000+ tài khoản học sinh.
 * Tự động khởi tạo dữ liệu mẫu từ server/database.json ở lần chạy đầu tiên.
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const app = express();
const PORT = process.env.PORT || 8080;
const SEED_JSON_PATH = path.join(__dirname, 'server', 'database.json');
const SQLITE_PATH = path.join(__dirname, 'server', 'campushub.sqlite');

let db = null;
let saveQueued = false;

// ─── Middleware ───────────────────────────────────────────────
app.use(express.json({ limit: '30mb' }));
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

app.use(express.static(path.join(__dirname)));

// ─── SQLite Persistence & Schema ──────────────────────────────
function persistSQLite() {
    if (!db) return;
    if (saveQueued) return;
    saveQueued = true;
    setImmediate(() => {
        saveQueued = false;
        try {
            const binary = db.export();
            const tmpPath = SQLITE_PATH + '.tmp';
            fs.writeFileSync(tmpPath, Buffer.from(binary));
            fs.renameSync(tmpPath, SQLITE_PATH);
        } catch (err) {
            console.error('SQLite save error:', err.message);
        }
    });
}

function persistSQLiteSync() {
    if (!db) return;
    const binary = db.export();
    const tmpPath = SQLITE_PATH + '.tmp';
    fs.writeFileSync(tmpPath, Buffer.from(binary));
    fs.renameSync(tmpPath, SQLITE_PATH);
}

function ensureSchema() {
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            studentCode TEXT DEFAULT '',
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'student',
            className TEXT DEFAULT '',
            grade TEXT DEFAULT '',
            mustChangePassword INTEGER DEFAULT 1,
            passwordChangedAt TEXT,
            bio TEXT DEFAULT '',
            skills TEXT DEFAULT '[]',
            createdAt TEXT,
            createdBy TEXT DEFAULT 'admin'
        );
        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_users_studentCode ON users(studentCode);
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        CREATE INDEX IF NOT EXISTS idx_users_grade ON users(grade);
        CREATE INDEX IF NOT EXISTS idx_users_class ON users(className);

        CREATE TABLE IF NOT EXISTS audit_logs (
            id TEXT PRIMARY KEY,
            timestamp TEXT NOT NULL,
            actor TEXT DEFAULT 'system',
            action TEXT NOT NULL,
            target TEXT DEFAULT '',
            details TEXT DEFAULT ''
        );
        CREATE INDEX IF NOT EXISTS idx_audit_ts ON audit_logs(timestamp DESC);

        CREATE TABLE IF NOT EXISTS app_collections (
            key TEXT PRIMARY KEY,
            data TEXT NOT NULL
        );
    `);
}

function seedFromJsonIfEmpty() {
    const countRes = db.exec('SELECT COUNT(*) AS cnt FROM users');
    const userCount = countRes[0]?.values?.[0]?.[0] || 0;
    if (userCount > 0) return;

    if (!fs.existsSync(SEED_JSON_PATH)) return;
    console.log('🌱 Đang khởi tạo dữ liệu mẫu vào SQLite từ database.json...');
    const seed = JSON.parse(fs.readFileSync(SEED_JSON_PATH, 'utf8'));

    db.run('BEGIN TRANSACTION');
    try {
        const insertUser = db.prepare(`
            INSERT OR IGNORE INTO users
            (id, studentCode, name, email, password, role, className, grade, mustChangePassword, passwordChangedAt, bio, skills, createdAt, createdBy)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const u of (seed.users || [])) {
            insertUser.run([
                u.id,
                u.studentCode || '',
                u.name || '',
                (u.email || '').toLowerCase().trim(),
                u.password || 'School@2026',
                u.role || 'student',
                u.className || u.class || '',
                String(u.grade || ''),
                u.mustChangePassword ? 1 : 0,
                u.passwordChangedAt || null,
                u.bio || '',
                JSON.stringify(u.skills || []),
                u.createdAt || new Date().toISOString(),
                u.createdBy || 'admin'
            ]);
        }
        insertUser.free();

        const insertLog = db.prepare(`
            INSERT OR IGNORE INTO audit_logs (id, timestamp, actor, action, target, details)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
        for (const l of (seed.auditLogs || [])) {
            insertLog.run([
                l.id || ('log_' + Math.random().toString(36).slice(2, 10)),
                l.timestamp || new Date().toISOString(),
                l.actor || 'admin@school.edu.vn',
                l.action || 'INFO',
                l.target || '',
                l.details || ''
            ]);
        }
        insertLog.free();

        const collectionKeys = ['clubs', 'recruitments', 'events', 'forumPosts', 'activities', 'notifications', 'announcements'];
        const insertCol = db.prepare('INSERT OR REPLACE INTO app_collections (key, data) VALUES (?, ?)');
        for (const k of collectionKeys) {
            if (seed[k] !== undefined) {
                insertCol.run([k, JSON.stringify(seed[k])]);
            }
        }
        insertCol.free();

        db.run('COMMIT');
        persistSQLiteSync();
        console.log(`✅ Đã nạp ${(seed.users || []).length} tài khoản mẫu vào SQLite.`);
    } catch (e) {
        db.run('ROLLBACK');
        console.error('Seed error:', e);
    }
}

// ─── Query Helpers ────────────────────────────────────────────
function mapUserRow(row, includePassword = false) {
    const user = {
        id: row.id,
        studentCode: row.studentCode || '',
        name: row.name,
        email: row.email,
        role: row.role || 'student',
        className: row.className || '',
        grade: row.grade || '',
        mustChangePassword: !!row.mustChangePassword,
        passwordChangedAt: row.passwordChangedAt || null,
        bio: row.bio || '',
        skills: (() => { try { return JSON.parse(row.skills || '[]'); } catch { return []; } })(),
        createdAt: row.createdAt,
        createdBy: row.createdBy || 'admin'
    };
    if (includePassword) user.password = row.password;
    return user;
}

function queryAll(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
}

function queryOne(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const row = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return row;
}

function addAuditLog(actor, action, target, details) {
    const id = 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    db.run(
        'INSERT INTO audit_logs (id, timestamp, actor, action, target, details) VALUES (?, ?, ?, ?, ?, ?)',
        [id, new Date().toISOString(), actor || 'system', action, target || '', details || '']
    );
}

function getCollection(key, fallback = []) {
    const row = queryOne('SELECT data FROM app_collections WHERE key = ?', [key]);
    if (!row) return fallback;
    try { return JSON.parse(row.data); } catch { return fallback; }
}

function setCollection(key, value) {
    db.run('INSERT OR REPLACE INTO app_collections (key, data) VALUES (?, ?)', [key, JSON.stringify(value)]);
}

function getUserStats() {
    const row = queryOne(`
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN mustChangePassword = 1 THEN 1 ELSE 0 END) AS pendingPassword,
            SUM(CASE WHEN mustChangePassword = 0 AND role = 'student' THEN 1 ELSE 0 END) AS changedPasswordStudents,
            SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS students,
            SUM(CASE WHEN role = 'club_leader' THEN 1 ELSE 0 END) AS clubLeaders,
            SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS admins
        FROM users
    `);
    return {
        total: row?.total || 0,
        pendingPassword: row?.pendingPassword || 0,
        changedPasswordStudents: row?.changedPasswordStudents || 0,
        students: row?.students || 0,
        clubLeaders: row?.clubLeaders || 0,
        admins: row?.admins || 0
    };
}

// ─── API Routes ───────────────────────────────────────────────

app.get('/api/health', (req, res) => {
    const stats = getUserStats();
    res.json({
        status: 'ok',
        engine: 'SQLite',
        totalUsers: stats.total,
        message: 'CampusHub SQLite Server đang hoạt động ✅',
        time: new Date().toISOString()
    });
});

app.get('/api/data', (req, res) => {
    const userRows = queryAll(`
        SELECT id, studentCode, name, email, role, className, grade, mustChangePassword, passwordChangedAt, createdAt
        FROM users ORDER BY createdAt DESC LIMIT 5000
    `);
    const logs = queryAll('SELECT id, timestamp, actor, action, target, details FROM audit_logs ORDER BY timestamp DESC LIMIT 100');

    res.json({
        users: userRows.map(r => mapUserRow(r, false)),
        userStats: getUserStats(),
        auditLogs: logs,
        clubs: getCollection('clubs', []),
        recruitments: getCollection('recruitments', []),
        events: getCollection('events', []),
        forumPosts: getCollection('forumPosts', []),
        activities: getCollection('activities', []),
        notifications: getCollection('notifications', []),
        announcements: getCollection('announcements', [])
    });
});

app.post('/api/data', (req, res) => {
    const body = req.body || {};
    const keys = ['clubs', 'recruitments', 'events', 'forumPosts', 'activities', 'notifications', 'announcements'];
    for (const k of keys) {
        if (body[k] !== undefined) setCollection(k, body[k]);
    }
    persistSQLite();
    res.json({ success: true, message: 'Dữ liệu đã được lưu trên máy chủ SQLite!' });
});

app.post('/api/login', (req, res) => {
    const identifier = (req.body?.email || '').toLowerCase().trim();
    const password = req.body?.password || '';
    const row = queryOne(
        'SELECT * FROM users WHERE (LOWER(email) = ? OR LOWER(studentCode) = ?) AND password = ? LIMIT 1',
        [identifier, identifier, password]
    );
    if (!row) {
        return res.status(401).json({ success: false, message: 'Email/Mã học sinh hoặc mật khẩu không đúng!' });
    }
    addAuditLog(row.email, 'LOGIN', row.email, `Đăng nhập thành công: ${row.name}`);
    persistSQLite();
    res.json({
        success: true,
        user: mapUserRow(row, false),
        mustChangePassword: !!row.mustChangePassword
    });
});

app.post('/api/change-password', (req, res) => {
    const { userId, oldPassword, newPassword } = req.body || {};
    const row = queryOne('SELECT * FROM users WHERE id = ?', [userId]);
    if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
    if (row.password !== oldPassword) return res.status(401).json({ success: false, message: 'Mật khẩu cũ không đúng!' });
    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' });
    }

    const now = new Date().toISOString();
    db.run(
        'UPDATE users SET password = ?, mustChangePassword = 0, passwordChangedAt = ? WHERE id = ?',
        [newPassword, now, userId]
    );
    addAuditLog(row.email, 'CHANGE_PASSWORD', row.email, `Học sinh ${row.name} đã tự đổi mật khẩu bảo mật.`);
    persistSQLite();
    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
});

// Paginated + searchable Admin Users endpoint (scalable to >1,000 - 50,000+ users)
app.get('/api/admin/users', (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const search = (req.query.search || '').trim().toLowerCase();
    const role = (req.query.role || '').trim();
    const grade = (req.query.grade || '').trim();
    const status = (req.query.status || '').trim(); // 'pending' | 'changed'

    const where = [];
    const params = [];

    if (search) {
        where.push('(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(studentCode) LIKE ? OR LOWER(className) LIKE ?)');
        const q = `%${search}%`;
        params.push(q, q, q, q);
    }
    if (role) {
        where.push('role = ?');
        params.push(role);
    }
    if (grade) {
        where.push('grade = ?');
        params.push(grade);
    }
    if (status === 'pending') {
        where.push('mustChangePassword = 1');
    } else if (status === 'changed') {
        where.push('mustChangePassword = 0');
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRow = queryOne(`SELECT COUNT(*) AS cnt FROM users ${whereClause}`, params);
    const total = countRow?.cnt || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const rows = queryAll(
        `SELECT id, studentCode, name, email, role, className, grade, mustChangePassword, passwordChangedAt, createdAt, createdBy
         FROM users ${whereClause}
         ORDER BY createdAt DESC, id DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
    );

    res.json({
        success: true,
        users: rows.map(r => mapUserRow(r, false)),
        total,
        page: safePage,
        limit,
        totalPages,
        stats: getUserStats()
    });
});

app.post('/api/admin/create-user', (req, res) => {
    const data = req.body || {};
    const email = (data.email || '').toLowerCase().trim();
    const name = (data.name || '').trim();
    if (!email || !name) {
        return res.status(400).json({ success: false, message: 'Thiếu họ tên hoặc email!' });
    }
    const exists = queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
    if (exists) {
        return res.status(400).json({ success: false, message: 'Email đã tồn tại trong hệ thống!' });
    }

    const id = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const now = new Date().toISOString();
    const className = data.className || data.class || '';
    const studentCode = data.studentCode || ('HS-' + Math.floor(1000 + Math.random() * 9000));
    const role = data.role || 'student';
    const grade = String(data.grade || '');
    const password = data.initialPassword || 'School@2026';

    db.run(
        `INSERT INTO users (id, studentCode, name, email, password, role, className, grade, mustChangePassword, passwordChangedAt, createdAt, createdBy)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?)`,
        [id, studentCode, name, email, password, role, className, grade, now, data.createdBy || 'admin']
    );
    addAuditLog(data.actor || 'admin@school.edu.vn', 'CREATE_USER', email, `Cấp tài khoản: ${name} (${className}) - Mã: ${studentCode}`);
    persistSQLite();

    const createdRow = queryOne('SELECT * FROM users WHERE id = ?', [id]);
    res.json({
        success: true,
        user: mapUserRow(createdRow, false),
        message: `Tạo tài khoản thành công cho ${name}!`
    });
});

// High-speed transactional batch create (supports 1,000+ Excel rows in <50ms)
app.post('/api/admin/batch-create-users', (req, res) => {
    const items = Array.isArray(req.body?.users) ? req.body.users : [];
    const actor = req.body?.actor || 'admin@school.edu.vn';
    if (!items.length) {
        return res.status(400).json({ success: false, message: 'Danh sách trống!' });
    }

    // Build O(1) lookup set of existing emails
    const existingRows = queryAll('SELECT LOWER(email) AS email FROM users');
    const existingEmails = new Set(existingRows.map(r => r.email));

    let createdCount = 0;
    let skippedCount = 0;
    const now = new Date().toISOString();

    db.run('BEGIN TRANSACTION');
    try {
        const stmt = db.prepare(`
            INSERT INTO users (id, studentCode, name, email, password, role, className, grade, mustChangePassword, passwordChangedAt, createdAt, createdBy)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, 'admin')
        `);

        for (let i = 0; i < items.length; i++) {
            const item = items[i] || {};
            const email = String(item.email || '').toLowerCase().trim();
            const name = String(item.name || '').trim();
            if (!email || !name || existingEmails.has(email)) {
                skippedCount++;
                continue;
            }
            existingEmails.add(email);
            const id = `u_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
            const studentCode = String(item.studentCode || `HS-${1000 + i}`).trim();
            const className = String(item.className || item.class || '10A1').trim();
            const grade = String(item.grade || '10').trim();
            const role = ['student', 'club_leader', 'admin'].includes(item.role) ? item.role : 'student';
            const password = String(item.password || item.initialPassword || 'School@2026').trim();

            stmt.run([id, studentCode, name, email, password, role, className, grade, now]);
            createdCount++;
        }
        stmt.free();

        addAuditLog(actor, 'BATCH_CREATE_USERS', 'Excel/Batch', `Tạo hàng loạt ${createdCount} tài khoản mới (bỏ qua ${skippedCount} trùng/lỗi).`);
        db.run('COMMIT');
        persistSQLite();
    } catch (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ success: false, message: 'Lỗi khi lưu hàng loạt: ' + err.message });
    }

    res.json({
        success: true,
        createdCount,
        skippedCount,
        totalUsers: getUserStats().total,
        message: `Đã cấp thành công ${createdCount} tài khoản mới${skippedCount ? ` (bỏ qua ${skippedCount} dòng trùng/thiếu)` : ''}!`
    });
});

app.post('/api/admin/reset-password', (req, res) => {
    const { userId, newPassword } = req.body || {};
    const row = queryOne('SELECT * FROM users WHERE id = ?', [userId]);
    if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });

    const pass = newPassword || 'School@2026';
    db.run('UPDATE users SET password = ?, mustChangePassword = 1, passwordChangedAt = NULL WHERE id = ?', [pass, userId]);
    addAuditLog(req.body?.actor || 'admin@school.edu.vn', 'RESET_PASSWORD', row.email, `Đặt lại mật khẩu của ${row.name} về ${pass}`);
    persistSQLite();
    res.json({ success: true, message: `Đã đặt lại mật khẩu cho ${row.name} về: ${pass}` });
});

app.delete('/api/admin/users/:userId', (req, res) => {
    const row = queryOne('SELECT * FROM users WHERE id = ?', [req.params.userId]);
    if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
    if (row.role === 'admin') return res.status(403).json({ success: false, message: 'Không thể xóa tài khoản Quản trị viên!' });

    db.run('DELETE FROM users WHERE id = ?', [req.params.userId]);
    addAuditLog('admin@school.edu.vn', 'DELETE_USER', row.email, `Xóa tài khoản ${row.name} (${row.className || ''})`);
    persistSQLite();
    res.json({ success: true, message: `Đã xóa tài khoản ${row.name}!` });
});

app.get('/api/admin/audit-logs', (req, res) => {
    const logs = queryAll('SELECT id, timestamp, actor, action, target, details FROM audit_logs ORDER BY timestamp DESC LIMIT 200');
    res.json({ success: true, logs });
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ─── Bootstrap SQLite + Express ───────────────────────────────
async function start() {
    const SQL = await initSqlJs();
    if (fs.existsSync(SQLITE_PATH)) {
        const fileBuffer = fs.readFileSync(SQLITE_PATH);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }
    ensureSchema();
    seedFromJsonIfEmpty();

    app.listen(PORT, () => {
        const stats = getUserStats();
        console.log('='.repeat(58));
        console.log(`🎓 CampusHub SQLite Server đang chạy tại: http://localhost:${PORT}`);
        console.log(`💾 Cơ sở dữ liệu SQLite: ${SQLITE_PATH} (${stats.total} tài khoản)`);
        console.log('='.repeat(58));
    });
}

start().catch(err => {
    console.error('Failed to start CampusHub server:', err);
    process.exit(1);
});
