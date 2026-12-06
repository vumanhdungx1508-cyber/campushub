/**
 * CampusHub Admin Module
 * - Tạo tài khoản học sinh lẻ hoặc hàng loạt bằng file Excel (.xlsx, .xls, .csv) / danh sách text
 * - Tải file Excel mẫu & Xuất danh sách tài khoản ra Excel
 * - Tìm kiếm, lọc & phân trang hỗ trợ > 1.000 - 50.000+ tài khoản mượt mà
 * - Đặt lại mật khẩu, xóa tài khoản, Audit Logs & duyệt bài tuyển dụng
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Admin = (() => {
    let userQuery = { page: 1, limit: 25, search: '', role: '', grade: '', status: '' };
    let excelParsedUsers = [];
    let searchDebounceTimer = null;

    function escapeAttr(str) {
        return String(str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    async function render() {
        const user = CampusHub.Data.getCurrentUser();
        if (user?.role !== 'admin') {
            document.getElementById('main-content').innerHTML = `
                <div class="empty-state py-20 bg-white rounded-2xl border border-gray-100 p-8">
                    <span class="empty-icon">🔒</span>
                    <p class="text-lg font-bold text-gray-800">Truy cập bị hạn chế</p>
                    <p class="text-sm text-gray-500 mt-1">Chỉ Quản trị viên (Giáo viên Đoàn trường) mới có quyền truy cập trang này.</p>
                </div>
            `;
            return;
        }

        const pendingRecruitments = CampusHub.Data.getRecruitments({ approved: false });
        const auditLogs = CampusHub.Data.getAuditLogs();
        const isLive = CampusHub.Data.isServerConnected();
        const pageData = await CampusHub.Data.fetchAdminUsers(userQuery);
        const stats = pageData.stats || CampusHub.Data.getUserStats();

        const html = `
            <div class="max-w-6xl mx-auto space-y-6">
                <!-- Header -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div class="flex flex-wrap items-center gap-2 mb-1">
                            <h1 class="text-2xl font-extrabold text-gray-900">⚙️ Bảng Quản trị & Máy chủ Trường học</h1>
                            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${isLive ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-amber-100 text-amber-800 border border-amber-200'}">
                                ${isLive ? '🟢 SQLite Server: Đang hoạt động' : '🟡 Chế độ cục bộ (Offline)'}
                            </span>
                        </div>
                        <p class="text-gray-500 text-sm">Cấp phát tài khoản học sinh qua Excel, quản trị mật khẩu nội bộ (>1.000+ tài khoản) và kiểm duyệt</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button onclick="CampusHub.Admin.exportUsersToExcel()"
                            class="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-semibold transition flex items-center gap-1.5">
                            📤 Xuất Excel
                        </button>
                        <button onclick="CampusHub.Admin.showBatchCreateModal()"
                            class="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-semibold hover:from-purple-700 hover:to-indigo-700 transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5">
                            📊 Nhập Excel / Tạo hàng loạt
                        </button>
                        <button onclick="CampusHub.Admin.showCreateUserModal()"
                            class="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition shadow-md shadow-primary-500/20 flex items-center gap-1.5">
                            ➕ Cấp tài khoản lẻ
                        </button>
                    </div>
                </div>

                <!-- Admin Stats -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-bold">👥</div>
                            <div>
                                <p class="text-2xl font-extrabold text-gray-900" id="stat-total-users">${stats.total || 0}</p>
                                <p class="text-xs text-gray-500">Tổng tài khoản đã cấp</p>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold">⏳</div>
                            <div>
                                <p class="text-2xl font-extrabold text-amber-600">${stats.pendingPassword || 0}</p>
                                <p class="text-xs text-gray-500">Chưa đổi mật khẩu</p>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-xl font-bold">✅</div>
                            <div>
                                <p class="text-2xl font-extrabold text-green-600">${stats.changedPasswordStudents || 0}</p>
                                <p class="text-xs text-gray-500">Học sinh đã đổi MK</p>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl font-bold">📋</div>
                            <div>
                                <p class="text-2xl font-extrabold text-purple-600">${pendingRecruitments.length}</p>
                                <p class="text-xs text-gray-500">Bài chờ duyệt</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- SECTION 1: ACCOUNT PROVISIONING & STUDENT MANAGEMENT (PAGINATED) -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div class="p-5 border-b border-gray-100 space-y-3">
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div class="flex items-center gap-2">
                                <span class="text-xl">🎓</span>
                                <div>
                                    <h2 class="text-lg font-bold text-gray-900">Danh sách tài khoản & Quản trị mật khẩu</h2>
                                    <p class="text-xs text-gray-500">Hỗ trợ lưu trữ & tìm kiếm nhanh trên 1.000+ tài khoản học sinh</p>
                                </div>
                            </div>
                            <span id="admin-users-count-badge" class="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg font-medium self-start sm:self-auto">
                                Tìm thấy: ${pageData.total} tài khoản
                            </span>
                        </div>

                        <!-- Search & Filters -->
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
                            <div class="lg:col-span-2 relative">
                                <input type="search" id="admin-user-search" value="${escapeAttr(userQuery.search)}"
                                    oninput="CampusHub.Admin.onUserSearch(this.value)"
                                    placeholder="🔍 Tìm tên, email, mã HS, lớp..."
                                    class="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-primary-500 outline-none">
                            </div>
                            <select id="admin-user-role" onchange="CampusHub.Admin.onUserFilterChange('role', this.value)"
                                class="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none">
                                <option value="">Tất cả vai trò</option>
                                <option value="student" ${userQuery.role === 'student' ? 'selected' : ''}>Học sinh</option>
                                <option value="club_leader" ${userQuery.role === 'club_leader' ? 'selected' : ''}>Chủ nhiệm CLB</option>
                                <option value="admin" ${userQuery.role === 'admin' ? 'selected' : ''}>Quản trị viên</option>
                            </select>
                            <select id="admin-user-grade" onchange="CampusHub.Admin.onUserFilterChange('grade', this.value)"
                                class="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none">
                                <option value="">Tất cả khối</option>
                                <option value="10" ${userQuery.grade === '10' ? 'selected' : ''}>Khối 10</option>
                                <option value="11" ${userQuery.grade === '11' ? 'selected' : ''}>Khối 11</option>
                                <option value="12" ${userQuery.grade === '12' ? 'selected' : ''}>Khối 12</option>
                            </select>
                            <select id="admin-user-status" onchange="CampusHub.Admin.onUserFilterChange('status', this.value)"
                                class="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none">
                                <option value="">Mọi trạng thái MK</option>
                                <option value="pending" ${userQuery.status === 'pending' ? 'selected' : ''}>⏳ Chưa đổi MK</option>
                                <option value="changed" ${userQuery.status === 'changed' ? 'selected' : ''}>🔒 Đã đổi MK riêng</option>
                            </select>
                        </div>
                    </div>

                    <div id="admin-users-table-wrap">
                        ${renderUsersTableHTML(pageData)}
                    </div>
                </div>

                <!-- SECTION 2: AUDIT LOGS -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div class="p-5 border-b border-gray-100 flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <span class="text-xl">📜</span>
                            <h2 class="text-lg font-bold text-gray-900">Nhật ký hoạt động máy chủ (Server Audit Trail)</h2>
                        </div>
                        <span class="text-xs text-gray-400">${auditLogs.length} sự kiện gần nhất</span>
                    </div>
                    <div class="p-4 divide-y divide-gray-50 max-h-64 overflow-y-auto">
                        ${auditLogs.map(log => {
                            const isChangePass = log.action === 'CHANGE_PASSWORD';
                            const isCreate = log.action === 'CREATE_USER' || log.action === 'BATCH_CREATE_USERS';
                            const badgeColor = isChangePass ? 'bg-blue-100 text-blue-700' : isCreate ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700';

                            return `
                                <div class="py-2.5 flex items-start justify-between gap-3 text-xs">
                                    <div class="flex items-start gap-2.5">
                                        <span class="px-2 py-0.5 rounded font-mono font-bold text-[10px] ${badgeColor} mt-0.5">
                                            ${log.action}
                                        </span>
                                        <div>
                                            <p class="text-gray-800 font-medium">${log.details}</p>
                                            <p class="text-gray-400 text-[11px] mt-0.5">Thực hiện bởi: <b>${log.actor || 'system'}</b></p>
                                        </div>
                                    </div>
                                    <span class="text-gray-400 whitespace-nowrap text-[11px]">${CampusHub.Utils.formatDateTime(log.timestamp)}</span>
                                </div>
                            `;
                        }).join('')}
                        ${auditLogs.length === 0 ? '<p class="text-center text-gray-400 py-4 text-xs">Chưa có nhật ký ghi nhận</p>' : ''}
                    </div>
                </div>

                <!-- SECTION 3: PENDING RECRUITMENTS -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div class="p-5 border-b border-gray-100 flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <span class="text-xl">⏳</span>
                            <h2 class="text-lg font-bold text-gray-900">Bài tuyển dụng chờ duyệt</h2>
                        </div>
                        ${pendingRecruitments.length > 0 ? `<span class="bg-amber-100 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full">${pendingRecruitments.length}</span>` : ''}
                    </div>
                    ${pendingRecruitments.length === 0 ? `
                    <div class="p-8 text-center text-gray-400">
                        <span class="text-3xl block mb-2">✅</span>
                        <p class="text-sm">Tất cả bài đăng tuyển dụng đều đã được xử lý.</p>
                    </div>
                    ` : `
                    <div class="divide-y divide-gray-50">
                        ${pendingRecruitments.map(r => {
                            const author = CampusHub.Data.getUserById(r.authorId);
                            return `
                            <div class="p-5 hover:bg-gray-50 transition">
                                <div class="flex items-start justify-between gap-4">
                                    <div class="flex-1">
                                        <h3 class="font-bold text-gray-900 text-sm">${r.title}</h3>
                                        <p class="text-xs text-gray-500 mt-1">
                                            ${r.clubName} • Đăng bởi: <b>${author?.name || 'N/A'}</b> • ${CampusHub.Utils.formatRelativeTime(r.createdAt)}
                                        </p>
                                        <p class="text-sm text-gray-600 mt-2">${CampusHub.Utils.truncate(r.description, 160)}</p>
                                    </div>
                                    <div class="flex gap-2 flex-shrink-0">
                                        <button onclick="CampusHub.Admin.approve('${r.id}')"
                                            class="px-4 py-2 bg-green-500 text-white rounded-xl text-xs font-bold hover:bg-green-600 transition shadow-sm">
                                            ✅ Duyệt bài
                                        </button>
                                        <button onclick="CampusHub.Admin.reject('${r.id}')"
                                            class="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100 transition">
                                            ❌ Từ chối
                                        </button>
                                    </div>
                                </div>
                            </div>
                            `;
                        }).join('')}
                    </div>
                    `}
                </div>
            </div>
        `;

        document.getElementById('main-content').innerHTML = html;
    }

    function renderUsersTableHTML(pageData) {
        const list = pageData.users || [];
        const total = pageData.total || 0;
        const page = pageData.page || 1;
        const totalPages = pageData.totalPages || 1;
        const limit = pageData.limit || 25;
        const startIdx = total === 0 ? 0 : (page - 1) * limit + 1;
        const endIdx = Math.min(page * limit, total);

        return `
            <div class="overflow-x-auto">
                <table class="w-full text-sm">
                    <thead>
                        <tr class="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                            <th class="text-left px-5 py-3.5 font-bold">Học sinh / Người dùng</th>
                            <th class="text-left px-5 py-3.5 font-bold">Mã HS / Email</th>
                            <th class="text-left px-5 py-3.5 font-bold">Lớp / Khối</th>
                            <th class="text-left px-5 py-3.5 font-bold">Vai trò</th>
                            <th class="text-left px-5 py-3.5 font-bold">Trạng thái mật khẩu</th>
                            <th class="text-right px-5 py-3.5 font-bold">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-50">
                        ${list.length === 0 ? `
                        <tr>
                            <td colspan="6" class="px-5 py-10 text-center text-gray-400 text-sm">
                                Không tìm thấy tài khoản nào phù hợp với bộ lọc.
                            </td>
                        </tr>
                        ` : list.map(u => {
                            const isPending = !!u.mustChangePassword;
                            return `
                            <tr class="hover:bg-gray-50/80 transition">
                                <td class="px-5 py-3.5">
                                    <div class="flex items-center gap-3">
                                        ${CampusHub.Utils.avatarHTML(u.name, 'w-9 h-9', 'text-xs')}
                                        <div>
                                            <p class="font-bold text-gray-800 text-sm leading-tight">${u.name}</p>
                                            <p class="text-[11px] text-gray-400 mt-0.5">Tạo: ${CampusHub.Utils.formatDate(u.createdAt)}</p>
                                        </div>
                                    </div>
                                </td>
                                <td class="px-5 py-3.5">
                                    <p class="font-mono text-xs font-bold text-primary-700">${u.studentCode || 'N/A'}</p>
                                    <p class="text-xs text-gray-500">${u.email}</p>
                                </td>
                                <td class="px-5 py-3.5 text-xs text-gray-700">
                                    <span class="font-semibold">${u.className || '-'}</span>
                                    ${u.grade ? `<span class="text-gray-400">(Khối ${u.grade})</span>` : ''}
                                </td>
                                <td class="px-5 py-3.5">
                                    <span class="badge ${u.role === 'admin' ? 'bg-red-100 text-red-700' : u.role === 'club_leader' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}">
                                        ${CampusHub.Utils.getRoleLabel(u.role)}
                                    </span>
                                </td>
                                <td class="px-5 py-3.5 text-xs">
                                    ${isPending ? `
                                    <span class="inline-flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-bold text-[11px]">
                                        <span>⏳</span> Chờ đổi MK
                                    </span>
                                    ` : `
                                    <span class="inline-flex items-center gap-1 text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full font-bold text-[11px]">
                                        <span>🔒</span> Đã đổi MK riêng
                                    </span>
                                    `}
                                </td>
                                <td class="px-5 py-3.5 text-right">
                                    <div class="flex items-center justify-end gap-1.5">
                                        <button data-uid="${escapeAttr(u.id)}" data-uname="${escapeAttr(u.name)}"
                                            onclick="CampusHub.Admin.showResetPasswordModal(this.dataset.uid, this.dataset.uname)"
                                            class="px-2.5 py-1.5 bg-gray-100 hover:bg-amber-100 hover:text-amber-800 text-gray-700 rounded-lg text-xs font-semibold transition" title="Đặt lại mật khẩu">
                                            🔄 Đặt lại MK
                                        </button>
                                        ${u.role !== 'admin' ? `
                                        <button data-uid="${escapeAttr(u.id)}" data-uname="${escapeAttr(u.name)}"
                                            onclick="CampusHub.Admin.deleteUser(this.dataset.uid, this.dataset.uname)"
                                            class="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-lg transition" title="Xóa tài khoản">
                                            🗑️
                                        </button>
                                        ` : ''}
                                    </div>
                                </td>
                            </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Pagination Footer -->
            <div class="px-5 py-3.5 bg-gray-50/70 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
                <div>
                    Hiển thị <b>${startIdx}–${endIdx}</b> trong tổng <b>${total}</b> tài khoản
                </div>
                <div class="flex items-center gap-2">
                    <button onclick="CampusHub.Admin.goToUserPage(${page - 1})" ${page <= 1 ? 'disabled' : ''}
                        class="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition">
                        ← Trước
                    </button>
                    <span class="px-2 font-bold text-gray-700">Trang ${page} / ${totalPages}</span>
                    <button onclick="CampusHub.Admin.goToUserPage(${page + 1})" ${page >= totalPages ? 'disabled' : ''}
                        class="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition">
                        Sau →
                    </button>
                </div>
            </div>
        `;
    }

    async function refreshUsersTable() {
        const pageData = await CampusHub.Data.fetchAdminUsers(userQuery);
        const wrap = document.getElementById('admin-users-table-wrap');
        const badge = document.getElementById('admin-users-count-badge');
        if (wrap) wrap.innerHTML = renderUsersTableHTML(pageData);
        if (badge) badge.textContent = `Tìm thấy: ${pageData.total} tài khoản`;
    }

    function onUserSearch(val) {
        userQuery.search = val;
        userQuery.page = 1;
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => refreshUsersTable(), 220);
    }

    function onUserFilterChange(field, val) {
        userQuery[field] = val;
        userQuery.page = 1;
        refreshUsersTable();
    }

    function goToUserPage(p) {
        if (p < 1) return;
        userQuery.page = p;
        refreshUsersTable();
    }

    // ─── Single Create Modal ────────────────────────────────────
    function showCreateUserModal() {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Admin.submitCreateUser();" class="space-y-4">
                <div class="p-3 bg-blue-50 text-blue-800 rounded-xl text-xs leading-relaxed">
                    ℹ️ <b>Quy trình cấp tài khoản:</b> Học sinh không thể tự tạo tài khoản. Quản trị viên cấp tài khoản kèm mật khẩu khởi tạo (mặc định: <code class="bg-blue-100 px-1 rounded font-bold">School@2026</code>).
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Họ và tên học sinh *</label>
                        <input type="text" id="admin-new-name" required placeholder="Nguyễn Văn A"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Mã học sinh (Student ID) *</label>
                        <input type="text" id="admin-new-code" required placeholder="VD: HS2026-1010"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Email trường cấp *</label>
                    <input type="email" id="admin-new-email" required placeholder="a.nguyen@school.edu.vn"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <div class="grid grid-cols-3 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Khối lớp *</label>
                        <select id="admin-new-grade" class="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none">
                            <option value="10">Khối 10</option>
                            <option value="11">Khối 11</option>
                            <option value="12">Khối 12</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Tên lớp *</label>
                        <input type="text" id="admin-new-class" required placeholder="10A1"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Vai trò</label>
                        <select id="admin-new-role" class="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none">
                            <option value="student">Học sinh</option>
                            <option value="club_leader">Chủ nhiệm CLB</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu khởi tạo ban đầu</label>
                    <input type="text" id="admin-new-password" value="School@2026"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <button type="submit"
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition shadow-lg shadow-primary-500/25 text-sm">
                    💾 Tạo tài khoản & Lưu vào máy chủ
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Cấp tài khoản học sinh mới', html);
    }

    async function submitCreateUser() {
        const name = document.getElementById('admin-new-name')?.value.trim();
        const studentCode = document.getElementById('admin-new-code')?.value.trim();
        const email = document.getElementById('admin-new-email')?.value.trim();
        const grade = document.getElementById('admin-new-grade')?.value;
        const className = document.getElementById('admin-new-class')?.value.trim();
        const role = document.getElementById('admin-new-role')?.value;
        const initialPassword = document.getElementById('admin-new-password')?.value.trim();

        if (!name || !email || !studentCode || !className) {
            CampusHub.Utils.showToast('Vui lòng điền đầy đủ các thông tin có dấu *!', 'warning');
            return;
        }

        const res = await CampusHub.Data.adminCreateUser({
            name, studentCode, email, grade, className, role, initialPassword
        });

        if (res.success) {
            CampusHub.Utils.closeModal();
            CampusHub.Utils.showToast(res.message, 'success');
            render();
        } else {
            CampusHub.Utils.showToast(res.message, 'error');
        }
    }

    // ─── Excel + Batch Create Modal ─────────────────────────────
    function showBatchCreateModal() {
        excelParsedUsers = [];
        const html = `
            <div class="space-y-4">
                <!-- Excel Upload Box -->
                <div class="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl space-y-3">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h4 class="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                                <span>📊</span> Nhập nhanh từ file Excel (.xlsx, .xls, .csv)
                            </h4>
                            <p class="text-xs text-emerald-700 mt-0.5">Hỗ trợ import hàng trăm đến hàng nghìn học sinh trong 1 lần</p>
                        </div>
                        <button type="button" onclick="CampusHub.Admin.downloadExcelTemplate()"
                            class="px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition shadow-sm whitespace-nowrap">
                            📥 Tải file Excel mẫu
                        </button>
                    </div>

                    <div class="image-upload-dropzone bg-white/80 hover:bg-white border-emerald-300"
                        onclick="document.getElementById('admin-excel-file').click()"
                        ondragover="event.preventDefault(); this.classList.add('dragover')"
                        ondragleave="this.classList.remove('dragover')"
                        ondrop="event.preventDefault(); this.classList.remove('dragover'); CampusHub.Admin.onExcelDrop(event)">
                        <input type="file" id="admin-excel-file" accept=".xlsx,.xls,.csv" class="hidden"
                            onchange="CampusHub.Admin.onExcelFileChange(event)">
                        <div class="text-2xl mb-1">📁</div>
                        <p class="text-sm font-semibold text-gray-800">Kéo thả hoặc bấm để chọn file Excel danh sách học sinh</p>
                        <p class="text-[11px] text-gray-500 mt-0.5">Cột hỗ trợ: <b>Họ và tên</b>, <b>Mã học sinh</b>, <b>Email</b>, <b>Lớp</b>, <b>Khối</b>, <b>Vai trò</b>, <b>Mật khẩu</b></p>
                    </div>

                    <div id="excel-preview-box" class="hidden bg-white rounded-xl border border-emerald-200 p-3 space-y-2"></div>
                </div>

                <!-- Or Paste Text -->
                <form onsubmit="event.preventDefault(); CampusHub.Admin.submitBatchCreate();" class="space-y-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">
                            Hoặc dán danh sách dạng văn bản (mỗi học sinh 1 dòng: <code class="font-mono text-indigo-600">Họ tên, Mã HS, Email, Lớp, Khối</code>)
                        </label>
                        <textarea id="admin-batch-input" rows="4"
                            class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-mono focus:ring-2 focus:ring-primary-500 outline-none leading-relaxed"
                            placeholder="Lê Bảo Ngọc, HS2026-1021, ngoc.lb@school.edu.vn, 10A2, 10&#10;Đỗ Tuấn Kiệt, HS2026-1022, kiet.dt@school.edu.vn, 10A2, 10"></textarea>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu mặc định (nếu file không có cột Mật khẩu)</label>
                        <input type="text" id="admin-batch-password" value="School@2026"
                            class="w-full px-4 py-2 rounded-xl border border-gray-200 text-xs font-mono focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                    <button type="submit" id="admin-batch-submit-btn"
                        class="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold hover:from-purple-700 hover:to-indigo-700 transition shadow-lg text-sm">
                        🚀 Tiến hành tạo hàng loạt & Lưu máy chủ
                    </button>
                </form>
            </div>
        `;
        CampusHub.Utils.openModal('Nhập Excel & Cấp tài khoản hàng loạt', html);
    }

    function downloadExcelTemplate() {
        if (typeof XLSX === 'undefined') {
            CampusHub.Utils.showToast('Thư viện Excel chưa tải xong, vui lòng thử lại sau vài giây!', 'warning');
            return;
        }
        const sampleRows = [
            { 'Họ và tên': 'Nguyễn Minh Khôi', 'Mã học sinh': 'HS2026-1001', 'Email': 'khoi.nm@school.edu.vn', 'Lớp': '10A1', 'Khối': '10', 'Vai trò': 'student', 'Mật khẩu': 'School@2026' },
            { 'Họ và tên': 'Trần Thảo Vy', 'Mã học sinh': 'HS2026-1002', 'Email': 'vy.tt@school.edu.vn', 'Lớp': '11A2', 'Khối': '11', 'Vai trò': 'student', 'Mật khẩu': 'School@2026' },
            { 'Họ và tên': 'Lê Hoàng Nam', 'Mã học sinh': 'HS2026-1003', 'Email': 'nam.lh@school.edu.vn', 'Lớp': '12A1', 'Khối': '12', 'Vai trò': 'club_leader', 'Mật khẩu': 'School@2026' }
        ];
        const ws = XLSX.utils.json_to_sheet(sampleRows);
        ws['!cols'] = [{ wch: 22 }, { wch: 15 }, { wch: 26 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 15 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'DanhSachHocSinh');
        XLSX.writeFile(wb, 'Danh_sach_hoc_sinh_mau.xlsx');
        CampusHub.Utils.showToast('Đã tải xuống file Excel mẫu!', 'success');
    }

    function normalizeKey(k) {
        return String(k || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9]/g, '');
    }

    function mapExcelRow(rawRow, defaultPassword) {
        const normalized = {};
        Object.keys(rawRow).forEach(k => {
            normalized[normalizeKey(k)] = rawRow[k];
        });

        const name = String(normalized.hovaten || normalized.hoten || normalized.ten || normalized.name || normalized.fullname || '').trim();
        const email = String(normalized.email || normalized.mail || normalized.gmail || '').trim().toLowerCase();
        const studentCode = String(normalized.mahocsinh || normalized.mahs || normalized.masv || normalized.studentcode || normalized.code || normalized.id || '').trim();
        const className = String(normalized.lop || normalized.tenlop || normalized.class || normalized.classname || '10A1').trim();
        const gradeRaw = String(normalized.khoi || normalized.grade || '').trim();
        const grade = gradeRaw || (className.match(/^(10|11|12)/)?.[1] || '10');
        const roleRaw = String(normalized.vaitro || normalized.role || 'student').trim().toLowerCase();
        const role = (roleRaw.includes('club') || roleRaw.includes('chunhiem') || roleRaw.includes('clb')) ? 'club_leader' : 'student';
        const password = String(normalized.matkhau || normalized.password || normalized.pass || defaultPassword || 'School@2026').trim();

        return { name, email, studentCode, className, grade, role, password };
    }

    async function onExcelFileChange(event) {
        const file = event.target.files?.[0];
        if (file) await parseExcelFile(file);
        event.target.value = '';
    }

    async function onExcelDrop(event) {
        const file = event.dataTransfer?.files?.[0];
        if (file) await parseExcelFile(file);
    }

    async function parseExcelFile(file) {
        if (typeof XLSX === 'undefined') {
            CampusHub.Utils.showToast('Thư viện đọc Excel đang tải, vui lòng thử lại sau 2 giây!', 'warning');
            return;
        }
        try {
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });
            const firstSheetName = wb.SheetNames[0];
            const sheet = wb.Sheets[firstSheetName];
            const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
            const defaultPass = document.getElementById('admin-batch-password')?.value.trim() || 'School@2026';

            const parsed = rows
                .map(r => mapExcelRow(r, defaultPass))
                .filter(u => u.name && u.email);

            excelParsedUsers = parsed;
            const previewBox = document.getElementById('excel-preview-box');
            if (!previewBox) return;

            if (parsed.length === 0) {
                previewBox.classList.remove('hidden');
                previewBox.innerHTML = `<p class="text-xs text-red-600 font-semibold">⚠️ Không tìm thấy dòng hợp lệ nào trong file "${file.name}". Hãy kiểm tra tên cột (Họ và tên, Email...).</p>`;
                return;
            }

            previewBox.classList.remove('hidden');
            previewBox.innerHTML = `
                <div class="flex items-center justify-between text-xs">
                    <span class="font-bold text-emerald-800">✅ Đã đọc file "${file.name}": <span class="text-emerald-600">${parsed.length} tài khoản hợp lệ</span></span>
                    <button type="button" onclick="CampusHub.Admin.clearExcelImport()" class="text-red-500 hover:underline font-semibold">Xóa file</button>
                </div>
                <div class="max-h-36 overflow-y-auto border border-gray-100 rounded-lg">
                    <table class="w-full text-[11px]">
                        <thead class="bg-gray-50 text-gray-500">
                            <tr>
                                <th class="text-left px-2 py-1">Họ tên</th>
                                <th class="text-left px-2 py-1">Mã HS</th>
                                <th class="text-left px-2 py-1">Email</th>
                                <th class="text-left px-2 py-1">Lớp</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-50">
                            ${parsed.slice(0, 8).map(u => `
                                <tr>
                                    <td class="px-2 py-1 font-medium text-gray-800">${u.name}</td>
                                    <td class="px-2 py-1 font-mono text-gray-600">${u.studentCode || '-'}</td>
                                    <td class="px-2 py-1 text-gray-600">${u.email}</td>
                                    <td class="px-2 py-1 text-gray-600">${u.className}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                ${parsed.length > 8 ? `<p class="text-[11px] text-gray-400">... và ${parsed.length - 8} tài khoản nữa</p>` : ''}
            `;
            CampusHub.Utils.showToast(`Đã đọc ${parsed.length} tài khoản từ Excel!`, 'success');
        } catch (err) {
            CampusHub.Utils.showToast('Không thể đọc file Excel: ' + err.message, 'error');
        }
    }

    function clearExcelImport() {
        excelParsedUsers = [];
        const previewBox = document.getElementById('excel-preview-box');
        if (previewBox) {
            previewBox.classList.add('hidden');
            previewBox.innerHTML = '';
        }
    }

    async function submitBatchCreate() {
        const raw = document.getElementById('admin-batch-input')?.value.trim();
        const defaultPassword = document.getElementById('admin-batch-password')?.value.trim() || 'School@2026';

        let studentList = [...excelParsedUsers];

        if (raw) {
            const lines = raw.split('\n').filter(l => l.trim().length > 0);
            for (const line of lines) {
                const parts = line.split(',').map(s => s.trim());
                if (parts.length >= 3) {
                    studentList.push({
                        name: parts[0],
                        studentCode: parts[1],
                        email: parts[2],
                        className: parts[3] || '10A1',
                        grade: parts[4] || '10',
                        password: defaultPassword
                    });
                }
            }
        }

        if (studentList.length === 0) {
            CampusHub.Utils.showToast('Vui lòng tải file Excel hoặc nhập danh sách học sinh!', 'warning');
            return;
        }

        const btn = document.getElementById('admin-batch-submit-btn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = `⏳ Đang lưu ${studentList.length} tài khoản vào máy chủ...`;
        }

        try {
            const res = await CampusHub.Data.adminBatchCreate(studentList);
            excelParsedUsers = [];
            CampusHub.Utils.closeModal();
            CampusHub.Utils.showToast(res.message || `Đã tạo ${res.createdCount || 0} tài khoản!`, 'success');
            render();
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = '🚀 Tiến hành tạo hàng loạt & Lưu máy chủ';
            }
        }
    }

    async function exportUsersToExcel() {
        if (typeof XLSX === 'undefined') {
            CampusHub.Utils.showToast('Thư viện Excel chưa tải xong!', 'warning');
            return;
        }
        const pageData = await CampusHub.Data.fetchAdminUsers({ page: 1, limit: 200, search: userQuery.search, role: userQuery.role, grade: userQuery.grade, status: userQuery.status });
        const allExport = (CampusHub.Data.getUsers().length > pageData.users.length && !userQuery.search && !userQuery.role && !userQuery.grade && !userQuery.status)
            ? CampusHub.Data.getUsers()
            : pageData.users;

        const rows = allExport.map(u => ({
            'Họ và tên': u.name,
            'Mã học sinh': u.studentCode || '',
            'Email': u.email,
            'Lớp': u.className || '',
            'Khối': u.grade || '',
            'Vai trò': CampusHub.Utils.getRoleLabel(u.role),
            'Trạng thái mật khẩu': u.mustChangePassword ? 'Chờ đổi MK khởi tạo' : 'Đã đổi MK riêng'
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'TaiKhoanCampusHub');
        XLSX.writeFile(wb, `Danh_sach_tai_khoan_${new Date().toISOString().slice(0, 10)}.xlsx`);
        CampusHub.Utils.showToast(`Đã xuất ${rows.length} tài khoản ra file Excel!`, 'success');
    }

    function showResetPasswordModal(userId, userName) {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Admin.submitResetPassword('${escapeAttr(userId)}');" class="space-y-4">
                <div class="p-3 bg-amber-50 text-amber-800 rounded-xl text-xs leading-relaxed">
                    ⚠️ Đặt lại mật khẩu cho học sinh: <b>${userName}</b>. Sau khi đặt lại, học sinh sẽ sử dụng mật khẩu này để đăng nhập và bắt buộc phải đổi lại mật khẩu mới.
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu mới cấp lại *</label>
                    <input type="text" id="admin-reset-newpass" value="School@2026" required
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <button type="submit"
                    class="w-full py-2.5 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition text-sm">
                    🔄 Đặt lại mật khẩu
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Đặt lại mật khẩu học sinh', html);
    }

    async function submitResetPassword(userId) {
        const newPass = document.getElementById('admin-reset-newpass')?.value.trim();
        if (!newPass) return;

        const res = await CampusHub.Data.adminResetPassword(userId, newPass);
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast(res.message, 'success');
        render();
    }

    async function deleteUser(userId, userName) {
        if (confirm(`Bạn có chắc chắn muốn xóa tài khoản của học sinh ${userName}? Thao tác này sẽ ghi lại trên nhật ký máy chủ.`)) {
            const res = await CampusHub.Data.deleteUser(userId);
            CampusHub.Utils.showToast(res?.message || `Đã xóa tài khoản học sinh ${userName}!`, 'info');
            render();
        }
    }

    function approve(id) {
        CampusHub.Data.approveRecruitment(id);
        CampusHub.Utils.showToast('✅ Đã duyệt bài đăng!', 'success');
        CampusHub.Data.addNotification({
            message: `Bài tuyển dụng "${CampusHub.Data.getRecruitmentById(id).title}" đã được duyệt và hiển thị.`,
            type: 'recruitment',
            link: id
        });
        render();
    }

    function reject(id) {
        CampusHub.Data.updateRecruitment(id, { status: 'closed', approved: false });
        CampusHub.Utils.showToast('❌ Đã từ chối bài đăng.', 'info');
        render();
    }

    return {
        render, approve, reject,
        showCreateUserModal, submitCreateUser,
        showBatchCreateModal, submitBatchCreate,
        downloadExcelTemplate, onExcelFileChange, onExcelDrop, clearExcelImport, exportUsersToExcel,
        onUserSearch, onUserFilterChange, goToUserPage,
        showResetPasswordModal, submitResetPassword,
        deleteUser
    };
})();
