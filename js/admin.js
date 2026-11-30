/**
 * CampusHub Admin Module
 * Full School Administration & Account Provisioning:
 * - Create student accounts with default temporary passwords
 * - Batch provision accounts by class lists
 * - Reset student passwords
 * - Audit logs of all server activities (account creation, password changes)
 * - Content moderation & recruitment approval
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Admin = (() => {

    function render() {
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

        const stats = CampusHub.Data.getStats();
        const pendingRecruitments = CampusHub.Data.getRecruitments({ approved: false });
        const allUsers = CampusHub.Data.getUsers();
        const auditLogs = CampusHub.Data.getAuditLogs();
        const isLive = CampusHub.Data.isServerConnected();

        const html = `
            <div class="max-w-6xl mx-auto space-y-6">
                <!-- Header -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div class="flex items-center gap-2 mb-1">
                            <h1 class="text-2xl font-extrabold text-gray-900">⚙️ Bảng Quản trị & Máy chủ Trường học</h1>
                            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${isLive ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-amber-100 text-amber-800 border border-amber-200'}">
                                ${isLive ? '🟢 Máy chủ Live Server: Đang hoạt động' : '🟡 Máy chủ: Lưu trữ cục bộ (Offline Mode)'}
                            </span>
                        </div>
                        <p class="text-gray-500 text-sm">Cấp phát tài khoản học sinh, quản trị mật khẩu nội bộ và kiểm duyệt nội dung</p>
                    </div>
                    <div class="flex items-center gap-2">
                        <button onclick="CampusHub.Admin.showBatchCreateModal()" 
                            class="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-semibold hover:from-purple-700 hover:to-indigo-700 transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5">
                            ⚡ Cấp tài khoản theo lớp
                        </button>
                        <button onclick="CampusHub.Admin.showCreateUserModal()" 
                            class="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition shadow-md shadow-primary-500/20 flex items-center gap-1.5">
                            ➕ Cấp tài khoản học sinh
                        </button>
                    </div>
                </div>

                <!-- Admin Stats -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-bold">👥</div>
                            <div>
                                <p class="text-2xl font-extrabold text-gray-900">${allUsers.length}</p>
                                <p class="text-xs text-gray-500">Tài khoản đã cấp</p>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold">⏳</div>
                            <div>
                                <p class="text-2xl font-extrabold text-amber-600">${allUsers.filter(u => u.mustChangePassword).length}</p>
                                <p class="text-xs text-gray-500">Chưa đổi mật khẩu</p>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm card-hover">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-xl font-bold">✅</div>
                            <div>
                                <p class="text-2xl font-extrabold text-green-600">${allUsers.filter(u => !u.mustChangePassword && u.role === 'student').length}</p>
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

                <!-- SECTION 1: ACCOUNT PROVISIONING & STUDENT MANAGEMENT -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div class="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="flex items-center gap-2">
                            <span class="text-xl">🎓</span>
                            <div>
                                <h2 class="text-lg font-bold text-gray-900">Danh sách tài khoản học sinh & Quản trị mật khẩu</h2>
                                <p class="text-xs text-gray-500">Tất cả thông tin tài khoản và mật khẩu được lưu trữ an toàn trong máy chủ trường học</p>
                            </div>
                        </div>
                        <span class="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg font-medium self-start sm:self-auto">
                            Tổng: ${allUsers.length} tài khoản
                        </span>
                    </div>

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
                                ${allUsers.map(u => {
                                    const isStudent = u.role === 'student' || u.role === 'club_leader';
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
                                                <span>⏳</span> Mật khẩu khởi tạo (Chờ đổi)
                                            </span>
                                            ` : `
                                            <span class="inline-flex items-center gap-1 text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full font-bold text-[11px]">
                                                <span>🔒</span> Đã đổi mật khẩu riêng
                                            </span>
                                            `}
                                        </td>
                                        <td class="px-5 py-3.5 text-right">
                                            <div class="flex items-center justify-end gap-1.5">
                                                <button onclick="CampusHub.Admin.showResetPasswordModal('${u.id}', '${u.name}')" 
                                                    class="px-2.5 py-1.5 bg-gray-100 hover:bg-amber-100 hover:text-amber-800 text-gray-700 rounded-lg text-xs font-semibold transition" title="Đặt lại mật khẩu">
                                                    🔄 Đặt lại MK
                                                </button>
                                                ${u.role !== 'admin' ? `
                                                <button onclick="CampusHub.Admin.deleteUser('${u.id}', '${u.name}')" 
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
                </div>

                <!-- SECTION 2: AUDIT LOGS (Nhật ký thay đổi máy chủ) -->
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
                            const isReset = log.action === 'RESET_PASSWORD';
                            const badgeColor = isChangePass ? 'bg-blue-100 text-blue-700' : isCreate ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700';

                            return `
                                <div class="py-2.5 flex items-start justify-between gap-3 text-xs">
                                    <div class="flex items-start gap-2.5">
                                        <span class="px-2 py-0.5 rounded font-mono font-bold text-[10px] ${badgeColor} mt-0.5">
                                            ${log.action}
                                        </span>
                                        <div>
                                            <p class="text-gray-800 font-medium">${log.details}</p>
                                            <p class="text-gray-400 text-[11px] mt-0.5">Thực hiện bởi: <b>${log.actor}</b></p>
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

    function showCreateUserModal() {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Admin.submitCreateUser();" class="space-y-4">
                <div class="p-3 bg-blue-50 text-blue-800 rounded-xl text-xs leading-relaxed">
                    ℹ️ <b>Quy trình cấp tài khoản:</b> Học sinh không thể tự tạo tài khoản. Quản trị viên cấp tài khoản kèm mật khẩu khởi tạo (mặc định: <code class="bg-blue-100 px-1 rounded font-bold">School@2026</code>). Khi học sinh đăng nhập lần đầu, hệ thống sẽ tự động yêu cầu đổi mật khẩu riêng.
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Họ và tên học sinh *</label>
                        <input type="text" id="admin-new-name" required placeholder="Nguyễn Văn A"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Mã học sinh (Student ID) *</label>
                        <input type="text" id="admin-new-code" required placeholder="VD: HS2025-1010"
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
                    <p class="text-[11px] text-gray-400 mt-1">Học sinh bắt buộc phải đổi mật khẩu ngay khi đăng nhập lần đầu.</p>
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

    function showBatchCreateModal() {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Admin.submitBatchCreate();" class="space-y-4">
                <div class="p-3 bg-indigo-50 text-indigo-800 rounded-xl text-xs leading-relaxed">
                    ⚡ <b>Cấp tài khoản hàng loạt theo danh sách lớp:</b> Nhập mỗi học sinh trên một dòng theo định dạng:<br>
                    <code class="font-mono bg-white px-1.5 py-0.5 rounded border border-indigo-200 block mt-1">Họ và tên, Mã học sinh, Email, Lớp, Khối</code>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Danh sách học sinh *</label>
                    <textarea id="admin-batch-input" rows="7" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-mono focus:ring-2 focus:ring-primary-500 outline-none leading-relaxed" placeholder="Lê Bảo Ngọc, HS2025-1021, ngoc.lb@school.edu.vn, 10A2, 10&#10;Đỗ Tuấn Kiệt, HS2025-1022, kiet.dt@school.edu.vn, 10A2, 10&#10;Phan Thùy Trang, HS2025-1023, trang.pt@school.edu.vn, 10A2, 10"></textarea>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu khởi tạo chung</label>
                    <input type="text" id="admin-batch-password" value="School@2026"
                        class="w-full px-4 py-2 rounded-xl border border-gray-200 text-xs font-mono focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <button type="submit" 
                    class="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold hover:from-purple-700 hover:to-indigo-700 transition shadow-lg text-sm">
                    🚀 Tiến hành tạo hàng loạt & Lưu máy chủ
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Cấp tài khoản hàng loạt theo lớp', html);
    }

    async function submitBatchCreate() {
        const raw = document.getElementById('admin-batch-input')?.value.trim();
        const defaultPassword = document.getElementById('admin-batch-password')?.value.trim() || 'School@2026';

        if (!raw) {
            CampusHub.Utils.showToast('Vui lòng nhập danh sách học sinh!', 'warning');
            return;
        }

        const lines = raw.split('\n').filter(l => l.trim().length > 0);
        const studentList = [];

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

        if (studentList.length === 0) {
            CampusHub.Utils.showToast('Định dạng danh sách không hợp lệ!', 'error');
            return;
        }

        const res = await CampusHub.Data.adminBatchCreate(studentList);
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast(res.message, 'success');
        render();
    }

    function showResetPasswordModal(userId, userName) {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Admin.submitResetPassword('${userId}');" class="space-y-4">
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

    function deleteUser(userId, userName) {
        if (confirm(`Bạn có chắc chắn muốn xóa tài khoản của học sinh ${userName}? Thao tác này sẽ ghi lại trên nhật ký máy chủ.`)) {
            CampusHub.Data.deleteUser(userId);
            CampusHub.Utils.showToast(`Đã xóa tài khoản học sinh ${userName}!`, 'info');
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
        showResetPasswordModal, submitResetPassword,
        deleteUser
    };
})();
