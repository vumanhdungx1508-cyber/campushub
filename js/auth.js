/**
 * CampusHub Auth Module
 * School Standard Authentication:
 * - Students cannot self-register (accounts issued by Admin/School)
 * - Mandatory password change on first-time login
 * - Persisted credentials on Admin Server
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Auth = (() => {
    let pendingTempPassword = null;

    function showLogin() {
        document.getElementById('login-form')?.classList.remove('hidden');
        document.getElementById('register-form')?.classList.add('hidden');
    }

    function showRegistrationPolicy() {
        const html = `
            <div class="space-y-4 text-center py-2">
                <div class="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-3xl mx-auto">
                    🔒
                </div>
                <h3 class="text-xl font-bold text-gray-900">Quy định cấp phát tài khoản</h3>
                <div class="text-sm text-gray-600 leading-relaxed text-left bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
                    <p><b>1. Học sinh không thể tự đăng ký tài khoản:</b> Nhằm đảm bảo an toàn thông tin và văn hóa học đường, toàn bộ tài khoản CampusHub được <b>Ban Giám Hiệu & BCH Đoàn trường cấp sẵn</b> theo danh sách lớp học chính thức.</p>
                    <p><b>2. Thông tin đăng nhập:</b> Học sinh sử dụng Email trường cấp (VD: <code class="bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded font-mono">student@school.edu.vn</code>) hoặc <b>Mã học sinh</b> (VD: <code class="bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded font-mono">HS2024-1103</code>) kèm mật khẩu khởi tạo.</p>
                    <p><b>3. Tự đổi mật khẩu:</b> Ngay trong lần đăng nhập đầu tiên, hệ thống sẽ yêu cầu học sinh tự đổi mật khẩu mới để bảo mật tài khoản cá nhân.</p>
                </div>
                <div class="p-3 bg-blue-50 text-blue-700 rounded-xl text-xs text-left">
                    💡 <b>Bạn chưa nhận được tài khoản?</b> Vui lòng liên hệ Giáo viên chủ nhiệm hoặc Văn phòng Đoàn trường (P.201) để được cấp mã kích hoạt.
                </div>
                <button onclick="CampusHub.Utils.closeModal()" class="w-full py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition">
                    Đã hiểu
                </button>
            </div>
        `;
        CampusHub.Utils.openModal('Thông báo cấp phát tài khoản', html);
    }

    async function login() {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        if (!email || !password) {
            CampusHub.Utils.showToast('Vui lòng nhập đầy đủ Email/Mã học sinh và Mật khẩu!', 'warning');
            return;
        }

        const loginBtn = document.querySelector('#login-form button[onclick="CampusHub.Auth.login()"]');
        if (loginBtn) {
            loginBtn.disabled = true;
            loginBtn.textContent = 'Đang xác thực với máy chủ...';
        }

        try {
            const result = await CampusHub.Data.login(email, password);
            if (result.success) {
                pendingTempPassword = password;

                if (result.mustChangePassword) {
                    CampusHub.Utils.showToast('Đăng nhập thành công! Vui lòng đổi mật khẩu khởi tạo.', 'info');
                    promptMandatoryPasswordChange(result.user, password);
                } else {
                    CampusHub.Utils.showToast(`Chào mừng ${result.user.name}!`, 'success');
                    CampusHub.App.onLoginSuccess();
                }
            } else {
                CampusHub.Utils.showToast(result.message, 'error');
            }
        } finally {
            if (loginBtn) {
                loginBtn.disabled = false;
                loginBtn.textContent = 'Đăng nhập vào CampusHub';
            }
        }
    }

    function promptMandatoryPasswordChange(user, currentPassword) {
        const html = `
            <div class="space-y-4">
                <div class="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-sm flex items-start gap-3">
                    <span class="text-2xl">⚠️</span>
                    <div>
                        <p class="font-bold">Yêu cầu đổi mật khẩu lần đầu</p>
                        <p class="text-xs text-amber-700 mt-0.5">Tài khoản của bạn đang sử dụng mật khẩu khởi tạo do nhà trường cấp. Hãy thiết lập mật khẩu riêng để bảo vệ quyền riêng tư.</p>
                    </div>
                </div>

                <form onsubmit="event.preventDefault(); CampusHub.Auth.submitMandatoryPasswordChange();" class="space-y-3">
                    <div>
                        <label class="block text-xs font-semibold text-gray-700 mb-1">Mật khẩu mới *</label>
                        <input type="password" id="mandatory-new-password" required placeholder="Tối thiểu 6 ký tự"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-gray-700 mb-1">Xác nhận mật khẩu mới *</label>
                        <input type="password" id="mandatory-confirm-password" required placeholder="Nhập lại mật khẩu mới"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-primary-500 outline-none">
                    </div>
                    <button type="submit" 
                        class="w-full py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition shadow-lg shadow-primary-500/25 text-sm">
                        💾 Lưu mật khẩu mới & Tiếp tục
                    </button>
                </form>
            </div>
        `;
        CampusHub.Utils.openModal('Thiết lập mật khẩu cá nhân', html);
    }

    async function submitMandatoryPasswordChange() {
        const newPassword = document.getElementById('mandatory-new-password')?.value;
        const confirmPassword = document.getElementById('mandatory-confirm-password')?.value;

        if (!newPassword || newPassword.length < 6) {
            CampusHub.Utils.showToast('Mật khẩu mới phải có tối thiểu 6 ký tự!', 'warning');
            return;
        }

        if (newPassword !== confirmPassword) {
            CampusHub.Utils.showToast('Xác nhận mật khẩu không khớp!', 'warning');
            return;
        }

        const res = await CampusHub.Data.changePassword(pendingTempPassword, newPassword);
        if (res.success) {
            CampusHub.Utils.closeModal();
            CampusHub.Utils.showToast('Mật khẩu mới đã được cập nhật an toàn trên máy chủ!', 'success');
            CampusHub.App.onLoginSuccess();
        } else {
            CampusHub.Utils.showToast(res.message, 'error');
        }
    }

    function quickLogin(email, password) {
        const emailInput = document.getElementById('login-email');
        const passInput = document.getElementById('login-password');
        if (emailInput && passInput) {
            emailInput.value = email;
            passInput.value = password;
            login();
        }
    }

    function logout() {
        CampusHub.Data.logout();
        pendingTempPassword = null;
        CampusHub.Utils.closeModal();
        document.getElementById('notif-dropdown')?.classList.add('hidden');
        document.getElementById('nav-admin')?.classList.add('hidden');
        document.getElementById('nav-admin')?.classList.remove('flex');
        document.getElementById('main-app').classList.add('hidden');
        document.getElementById('auth-page').classList.remove('hidden');
        document.getElementById('login-email').value = '';
        document.getElementById('login-password').value = '';
        showLogin();
        CampusHub.Utils.showToast('Đã đăng xuất! Bạn có thể chọn tài khoản khác để trải nghiệm.', 'info');
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('login-password')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') login();
        });
        document.getElementById('login-email')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') login();
        });
    });

    return { 
        showLogin, showRegistrationPolicy, login, logout, quickLogin,
        promptMandatoryPasswordChange, submitMandatoryPasswordChange 
    };
})();
