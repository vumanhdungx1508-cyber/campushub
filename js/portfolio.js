/**
 * CampusHub Portfolio Module
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Portfolio = (() => {

    function render() {
        const user = CampusHub.Data.getCurrentUser();
        const activities = CampusHub.Data.getActivitiesByUser(user.id);
        const clubs = activities.filter(a => a.type === 'club');
        const projects = activities.filter(a => a.type === 'project');
        const events = activities.filter(a => a.type === 'event');

        const html = `
            <div class="max-w-4xl mx-auto">
                <!-- Profile Header -->
                <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden mb-6">
                    <div class="h-32 bg-gradient-to-r from-primary-600 via-primary-700 to-purple-700 relative">
                        <div class="absolute inset-0 opacity-20">
                            <div class="absolute top-5 right-10 w-40 h-40 bg-white rounded-full blur-3xl"></div>
                        </div>
                    </div>
                    <div class="px-6 pb-6 relative">
                        <div class="flex flex-col sm:flex-row sm:items-end gap-4 -mt-10">
                            <div class="w-24 h-24 rounded-2xl bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-3xl border-4 border-white shadow-lg">
                                ${CampusHub.Utils.getInitials(user.name)}
                            </div>
                            <div class="flex-1">
                                <h1 class="text-2xl font-bold text-gray-900">${user.name}</h1>
                                <p class="text-gray-500 text-sm">${CampusHub.Utils.getRoleLabel(user.role)} • Lớp ${user.className} • Khối ${user.grade} ${user.studentCode ? `• Mã HS: <span class="font-mono font-semibold">${user.studentCode}</span>` : ''}</p>
                            </div>
                            <div class="flex items-center gap-2">
                                <button onclick="CampusHub.Portfolio.showChangePasswordModal()" 
                                    class="px-3.5 py-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-bold hover:bg-amber-100 transition flex items-center gap-1.5 shadow-sm">
                                    🔑 Đổi mật khẩu
                                </button>
                                <button onclick="CampusHub.Portfolio.showEditProfile()" 
                                    class="px-3.5 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">
                                    ✏️ Chỉnh sửa hồ sơ
                                </button>
                            </div>
                        </div>
                        ${user.bio ? `<p class="mt-4 text-sm text-gray-600">${user.bio}</p>` : ''}
                        ${user.skills && user.skills.length > 0 ? `
                        <div class="flex flex-wrap gap-2 mt-3">
                            ${user.skills.map(s => `<span class="text-xs bg-primary-50 text-primary-700 px-3 py-1 rounded-full font-medium">${s}</span>`).join('')}
                        </div>` : ''}
                    </div>
                </div>

                <!-- Stats Summary -->
                <div class="grid grid-cols-3 gap-4 mb-6">
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 text-center card-hover">
                        <div class="text-3xl font-bold text-primary-600">${clubs.length}</div>
                        <p class="text-sm text-gray-500 mt-1">CLB tham gia</p>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 text-center card-hover">
                        <div class="text-3xl font-bold text-campus-green">${projects.length}</div>
                        <p class="text-sm text-gray-500 mt-1">Dự án</p>
                    </div>
                    <div class="bg-white rounded-2xl border border-gray-100 p-5 text-center card-hover">
                        <div class="text-3xl font-bold text-campus-orange">${events.length}</div>
                        <p class="text-sm text-gray-500 mt-1">Sự kiện</p>
                    </div>
                </div>

                <!-- Activity List -->
                <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden mb-6">
                    <div class="p-5 border-b border-gray-100 flex justify-between items-center">
                        <h2 class="text-lg font-bold text-gray-900">🏆 Hồ sơ Hoạt động Ngoại khóa</h2>
                        <button onclick="CampusHub.Portfolio.showAddActivity()" 
                            class="px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition">
                            ➕ Thêm hoạt động
                        </button>
                    </div>

                    ${activities.length === 0 ? `
                    <div class="empty-state py-12">
                        <span class="empty-icon">📂</span>
                        <p class="text-lg font-medium text-gray-600">Chưa có hoạt động nào</p>
                        <p class="text-sm text-gray-400 mt-1">Thêm các hoạt động ngoại khóa để xây dựng hồ sơ của bạn</p>
                    </div>
                    ` : `
                    <div class="divide-y divide-gray-50">
                        <!-- CLB -->
                        ${clubs.length > 0 ? `
                        <div class="p-5">
                            <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <span class="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">🏫</span> Câu lạc bộ
                            </h3>
                            <div class="space-y-3">
                                ${clubs.map(a => activityCard(a)).join('')}
                            </div>
                        </div>` : ''}

                        <!-- Projects -->
                        ${projects.length > 0 ? `
                        <div class="p-5">
                            <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <span class="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">🚀</span> Dự án
                            </h3>
                            <div class="space-y-3">
                                ${projects.map(a => activityCard(a)).join('')}
                            </div>
                        </div>` : ''}

                        <!-- Events -->
                        ${events.length > 0 ? `
                        <div class="p-5">
                            <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <span class="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">🎉</span> Sự kiện
                            </h3>
                            <div class="space-y-3">
                                ${events.map(a => activityCard(a)).join('')}
                            </div>
                        </div>` : ''}
                    </div>
                    `}
                </div>

                <!-- Export PDF Button -->
                ${activities.length > 0 ? `
                <div class="bg-gradient-to-r from-primary-50 to-purple-50 rounded-2xl p-6 border border-primary-100 text-center">
                    <div class="text-3xl mb-2">📄</div>
                    <h3 class="font-bold text-gray-800 mb-1">Xuất Hồ sơ Hoạt động</h3>
                    <p class="text-sm text-gray-500 mb-4">Tạo file PDF tóm tắt hoạt động ngoại khóa để đính kèm hồ sơ xét tuyển Đại học/Học bổng</p>
                    <button onclick="CampusHub.Portfolio.exportPDF()" 
                        class="px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all transform hover:scale-[1.02] shadow-lg shadow-primary-500/25 text-sm">
                        📥 Xuất file PDF
                    </button>
                </div>` : ''}
            </div>
        `;

        document.getElementById('main-content').innerHTML = html;
    }

    function activityCard(a) {
        const isActive = !a.endDate;
        const typeColors = {
            club: 'border-l-primary-500',
            project: 'border-l-green-500',
            event: 'border-l-amber-500'
        };

        return `
            <div class="border-l-4 ${typeColors[a.type] || 'border-l-gray-300'} bg-gray-50 rounded-r-xl p-4 hover:bg-gray-100 transition">
                <div class="flex items-start justify-between">
                    <div class="flex-1">
                        <div class="flex items-center gap-2">
                            <h4 class="font-semibold text-gray-800 text-sm">${a.name}</h4>
                            ${isActive ? '<span class="w-2 h-2 rounded-full bg-green-500 pulse-dot" title="Đang hoạt động"></span>' : ''}
                        </div>
                        <p class="text-xs text-primary-600 font-medium mt-0.5">${a.role}</p>
                        <p class="text-xs text-gray-400 mt-1">
                            📅 ${CampusHub.Utils.formatDate(a.startDate)} ${a.endDate ? '→ ' + CampusHub.Utils.formatDate(a.endDate) : '→ Hiện tại'}
                        </p>
                        ${a.description ? `<p class="text-xs text-gray-500 mt-2">${a.description}</p>` : ''}
                    </div>
                    <button onclick="CampusHub.Portfolio.deleteActivity('${a.id}')" 
                        class="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="Xóa">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }

    function showAddActivity() {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Portfolio.addActivity();" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Loại hoạt động *</label>
                    <select id="new-a-type" required
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                        <option value="club">🏫 Câu lạc bộ</option>
                        <option value="project">🚀 Dự án</option>
                        <option value="event">🎉 Sự kiện / Cuộc thi</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Tên hoạt động *</label>
                    <input type="text" id="new-a-name" required placeholder="VD: CLB Truyền thông Media"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Vị trí / Vai trò *</label>
                    <input type="text" id="new-a-role" required placeholder="VD: Thành viên - Graphic Designer"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Ngày bắt đầu *</label>
                        <input type="date" id="new-a-start" required
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Ngày kết thúc</label>
                        <input type="date" id="new-a-end"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                        <p class="text-xs text-gray-400 mt-1">Bỏ trống nếu đang hoạt động</p>
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                    <textarea id="new-a-desc" rows="3" placeholder="Mô tả công việc, thành tích..."
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                </div>
                <button type="submit" 
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all text-sm shadow-lg shadow-primary-500/25">
                    ➕ Thêm hoạt động
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Thêm hoạt động mới', html);
    }

    function addActivity() {
        const type = document.getElementById('new-a-type').value;
        const name = document.getElementById('new-a-name').value.trim();
        const role = document.getElementById('new-a-role').value.trim();
        const startDate = document.getElementById('new-a-start').value;
        const endDate = document.getElementById('new-a-end').value || null;
        const description = document.getElementById('new-a-desc').value.trim();

        if (!name || !role || !startDate) {
            CampusHub.Utils.showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'warning');
            return;
        }

        CampusHub.Data.addActivity({ type, name, role, startDate, endDate, description });
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast('Đã thêm hoạt động!', 'success');
        render();
    }

    function deleteActivity(id) {
        if (confirm('Bạn có chắc muốn xóa hoạt động này?')) {
            CampusHub.Data.deleteActivity(id);
            CampusHub.Utils.showToast('Đã xóa hoạt động!', 'info');
            render();
        }
    }

    function showEditProfile() {
        const user = CampusHub.Data.getCurrentUser();
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Portfolio.updateProfile();" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
                    <input type="text" id="edit-name" value="${user.name}"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Lớp</label>
                        <input type="text" id="edit-class" value="${user.className}"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Khối</label>
                        <select id="edit-grade" class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                            <option value="10" ${user.grade === '10' ? 'selected' : ''}>Lớp 10</option>
                            <option value="11" ${user.grade === '11' ? 'selected' : ''}>Lớp 11</option>
                            <option value="12" ${user.grade === '12' ? 'selected' : ''}>Lớp 12</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Giới thiệu bản thân</label>
                    <textarea id="edit-bio" rows="3" placeholder="Viết vài dòng về bạn..."
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">${user.bio || ''}</textarea>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Kỹ năng (phân cách bằng dấu phẩy)</label>
                    <input type="text" id="edit-skills" value="${(user.skills || []).join(', ')}" placeholder="VD: Design, Content Writing, Photography"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>
                <button type="submit" 
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all text-sm">
                    💾 Lưu thay đổi
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Chỉnh sửa hồ sơ', html);
    }

    function updateProfile() {
        const name = document.getElementById('edit-name').value.trim();
        const className = document.getElementById('edit-class').value.trim();
        const grade = document.getElementById('edit-grade').value;
        const bio = document.getElementById('edit-bio').value.trim();
        const skills = document.getElementById('edit-skills').value.split(',').map(s => s.trim()).filter(Boolean);

        CampusHub.Data.updateUser({ name, className, grade, bio, skills });
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast('Đã cập nhật hồ sơ!', 'success');
        CampusHub.App.updateUserUI();
        render();
    }

    function exportPDF() {
        const user = CampusHub.Data.getCurrentUser();
        const activities = CampusHub.Data.getActivitiesByUser(user.id);
        const clubs = activities.filter(a => a.type === 'club');
        const projects = activities.filter(a => a.type === 'project');
        const eventActs = activities.filter(a => a.type === 'event');

        const pdfContent = document.createElement('div');
        pdfContent.className = 'pdf-container';
        pdfContent.innerHTML = `
            <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #4f46e5;">
                <h1 style="color: #4f46e5; font-size: 24px; margin-bottom: 5px;">HỒ SƠ HOẠT ĐỘNG NGOẠI KHÓA</h1>
                <p style="color: #666; font-size: 14px;">CampusHub - Nền tảng Kết nối Hoạt động Học sinh</p>
            </div>

            <div style="margin-bottom: 25px; padding: 15px; background: #f9fafb; border-radius: 8px;">
                <h2 style="color: #1f2937; font-size: 18px; margin-bottom: 10px;">📋 Thông tin cá nhân</h2>
                <table style="width: 100%; font-size: 14px;">
                    <tr><td style="padding: 4px 0; color: #6b7280; width: 150px;">Họ và tên:</td><td style="font-weight: 600;">${user.name}</td></tr>
                    <tr><td style="padding: 4px 0; color: #6b7280;">Email:</td><td>${user.email}</td></tr>
                    <tr><td style="padding: 4px 0; color: #6b7280;">Lớp:</td><td>${user.className} - Khối ${user.grade}</td></tr>
                    ${user.bio ? `<tr><td style="padding: 4px 0; color: #6b7280;">Giới thiệu:</td><td>${user.bio}</td></tr>` : ''}
                    ${user.skills?.length ? `<tr><td style="padding: 4px 0; color: #6b7280;">Kỹ năng:</td><td>${user.skills.join(', ')}</td></tr>` : ''}
                </table>
            </div>

            ${clubs.length > 0 ? `
            <div style="margin-bottom: 25px;">
                <h2 style="color: #1f2937; font-size: 16px; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px solid #e5e7eb;">🏫 Câu lạc bộ (${clubs.length})</h2>
                ${clubs.map(a => `
                <div style="padding: 10px 15px; border-left: 3px solid #4f46e5; margin-bottom: 10px; background: #f9fafb; border-radius: 0 8px 8px 0;">
                    <div style="font-weight: 600; color: #1f2937;">${a.name}</div>
                    <div style="color: #4f46e5; font-size: 13px; margin: 3px 0;">${a.role}</div>
                    <div style="color: #9ca3af; font-size: 12px;">📅 ${a.startDate} → ${a.endDate || 'Hiện tại'}</div>
                    ${a.description ? `<div style="color: #6b7280; font-size: 13px; margin-top: 5px;">${a.description}</div>` : ''}
                </div>`).join('')}
            </div>` : ''}

            ${projects.length > 0 ? `
            <div style="margin-bottom: 25px;">
                <h2 style="color: #1f2937; font-size: 16px; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px solid #e5e7eb;">🚀 Dự án (${projects.length})</h2>
                ${projects.map(a => `
                <div style="padding: 10px 15px; border-left: 3px solid #10b981; margin-bottom: 10px; background: #f9fafb; border-radius: 0 8px 8px 0;">
                    <div style="font-weight: 600; color: #1f2937;">${a.name}</div>
                    <div style="color: #10b981; font-size: 13px; margin: 3px 0;">${a.role}</div>
                    <div style="color: #9ca3af; font-size: 12px;">📅 ${a.startDate} → ${a.endDate || 'Hiện tại'}</div>
                    ${a.description ? `<div style="color: #6b7280; font-size: 13px; margin-top: 5px;">${a.description}</div>` : ''}
                </div>`).join('')}
            </div>` : ''}

            ${eventActs.length > 0 ? `
            <div style="margin-bottom: 25px;">
                <h2 style="color: #1f2937; font-size: 16px; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px solid #e5e7eb;">🎉 Sự kiện & Cuộc thi (${eventActs.length})</h2>
                ${eventActs.map(a => `
                <div style="padding: 10px 15px; border-left: 3px solid #f59e0b; margin-bottom: 10px; background: #f9fafb; border-radius: 0 8px 8px 0;">
                    <div style="font-weight: 600; color: #1f2937;">${a.name}</div>
                    <div style="color: #f59e0b; font-size: 13px; margin: 3px 0;">${a.role}</div>
                    <div style="color: #9ca3af; font-size: 12px;">📅 ${a.startDate} → ${a.endDate || 'Hiện tại'}</div>
                    ${a.description ? `<div style="color: #6b7280; font-size: 13px; margin-top: 5px;">${a.description}</div>` : ''}
                </div>`).join('')}
            </div>` : ''}

            <div style="text-align: center; margin-top: 30px; padding-top: 15px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 11px;">
                Hồ sơ được xuất từ CampusHub • ${new Date().toLocaleDateString('vi-VN')} • campushub.edu.vn
            </div>
        `;

        document.body.appendChild(pdfContent);

        const opt = {
            margin: [10, 10, 10, 10],
            filename: `HoSo_HoatDong_${user.name.replace(/\s+/g, '_')}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        CampusHub.Utils.showToast('Đang tạo file PDF...', 'info');

        html2pdf().set(opt).from(pdfContent).save().then(() => {
            document.body.removeChild(pdfContent);
            CampusHub.Utils.showToast('Đã xuất file PDF thành công!', 'success');
        }).catch(() => {
            document.body.removeChild(pdfContent);
            CampusHub.Utils.showToast('Có lỗi khi xuất PDF. Vui lòng thử lại.', 'error');
        });
    }

    function showChangePasswordModal() {
        const user = CampusHub.Data.getCurrentUser();
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Portfolio.submitChangePassword();" class="space-y-4">
                <div class="p-3.5 bg-blue-50 text-blue-800 rounded-xl text-xs leading-relaxed">
                    ℹ️ Bạn đang đổi mật khẩu cho tài khoản: <b>${user.email}</b> (${user.name}). Mật khẩu mới sẽ được lưu trực tiếp vào cơ sở dữ liệu máy chủ trường học.
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu hiện tại *</label>
                    <input type="password" id="change-old-password" required placeholder="Nhập mật khẩu đang dùng"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Mật khẩu mới *</label>
                    <input type="password" id="change-new-password" required placeholder="Tối thiểu 6 ký tự"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 mb-1">Xác nhận mật khẩu mới *</label>
                    <input type="password" id="change-confirm-password" required placeholder="Nhập lại mật khẩu mới"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                </div>
                <button type="submit" 
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition shadow-lg shadow-primary-500/25 text-sm">
                    💾 Cập nhật mật khẩu trên máy chủ
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Đổi mật khẩu tài khoản cá nhân', html);
    }

    async function submitChangePassword() {
        const oldPassword = document.getElementById('change-old-password')?.value;
        const newPassword = document.getElementById('change-new-password')?.value;
        const confirmPassword = document.getElementById('change-confirm-password')?.value;

        if (!oldPassword || !newPassword) {
            CampusHub.Utils.showToast('Vui lòng nhập đầy đủ thông tin!', 'warning');
            return;
        }

        if (newPassword.length < 6) {
            CampusHub.Utils.showToast('Mật khẩu mới phải có tối thiểu 6 ký tự!', 'warning');
            return;
        }

        if (newPassword !== confirmPassword) {
            CampusHub.Utils.showToast('Xác nhận mật khẩu mới không khớp!', 'warning');
            return;
        }

        const res = await CampusHub.Data.changePassword(oldPassword, newPassword);
        if (res.success) {
            CampusHub.Utils.closeModal();
            CampusHub.Utils.showToast(res.message, 'success');
        } else {
            CampusHub.Utils.showToast(res.message, 'error');
        }
    }

    return { 
        render, showAddActivity, addActivity, deleteActivity, 
        showEditProfile, updateProfile, exportPDF,
        showChangePasswordModal, submitChangePassword 
    };
})();
