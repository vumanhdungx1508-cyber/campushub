/**
 * CampusHub Main App Controller
 * Handles routing, initialization, and global state
 */

window.CampusHub = window.CampusHub || {};

CampusHub.App = (() => {
    let currentPage = 'dashboard';

    function init() {
        // Show auth page initially
        document.getElementById('auth-page').classList.remove('hidden');
        document.getElementById('main-app').classList.add('hidden');

        // Setup navigation
        document.querySelectorAll('#nav-menu .nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                if (page) navigate(page);
            });
        });

        // Setup global search
        document.getElementById('global-search')?.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            if (currentPage === 'recruitment') {
                CampusHub.Recruitment.onSearch(query);
            } else if (currentPage === 'forum') {
                CampusHub.Forum.onSearch(query);
            }
        });
        document.getElementById('global-search')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const query = e.target.value.trim();
                if (currentPage !== 'recruitment' && currentPage !== 'forum') {
                    navigate('recruitment');
                    setTimeout(() => {
                        CampusHub.Recruitment.onSearch(query);
                        const searchInput = document.getElementById('recruit-search');
                        if (searchInput) searchInput.value = query;
                    }, 50);
                }
            }
        });

        // Close notifications on outside click
        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('notif-dropdown');
            const btn = document.getElementById('notif-btn');
            if (dropdown && !dropdown.classList.contains('hidden') && !dropdown.contains(e.target) && !btn.contains(e.target)) {
                dropdown.classList.add('hidden');
            }
        });

        // Handle Escape key for modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                CampusHub.Utils.closeModal();
            }
        });
    }

    function onLoginSuccess() {
        const user = CampusHub.Data.getCurrentUser();
        
        // Switch from auth to main app
        document.getElementById('auth-page').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');

        // Update user UI
        updateUserUI();

        // Show/hide admin nav
        const adminNav = document.getElementById('nav-admin');
        if (adminNav) {
            if (user.role === 'admin') {
                adminNav.classList.remove('hidden');
                adminNav.classList.add('flex');
            } else {
                adminNav.classList.add('hidden');
            }
        }

        // Update notifications
        updateNotifications();

        // Navigate to dashboard
        navigate('dashboard');
    }

    function updateUserUI() {
        const user = CampusHub.Data.getCurrentUser();
        if (!user) return;

        const initials = CampusHub.Utils.getInitials(user.name);
        
        // Sidebar
        document.getElementById('sidebar-avatar').textContent = initials;
        document.getElementById('sidebar-name').textContent = user.name;
        document.getElementById('sidebar-role').textContent = CampusHub.Utils.getRoleLabel(user.role);

        // Topbar
        document.getElementById('topbar-avatar').textContent = initials;
        document.getElementById('topbar-name').textContent = user.name;
    }

    function navigate(page) {
        currentPage = page;

        // Update nav active state
        document.querySelectorAll('#nav-menu .nav-link').forEach(link => {
            const linkPage = link.getAttribute('data-page');
            link.classList.toggle('active', linkPage === page);
        });

        // Close sidebar on mobile
        closeSidebar();

        // Animate content transition
        const mainContent = document.getElementById('main-content');
        mainContent.style.animation = 'none';
        mainContent.offsetHeight; // Force reflow
        mainContent.style.animation = 'fadeIn 0.3s ease';

        // Render the page
        switch (page) {
            case 'dashboard':
                CampusHub.Dashboard.render();
                break;
            case 'recruitment':
                CampusHub.Recruitment.render();
                break;
            case 'events':
                CampusHub.Events.render();
                break;
            case 'forum':
                CampusHub.Forum.render();
                break;
            case 'portfolio':
                CampusHub.Portfolio.render();
                break;
            case 'admin':
                CampusHub.Admin.render();
                break;
            default:
                CampusHub.Dashboard.render();
        }
    }

    function toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        
        if (sidebar.classList.contains('-translate-x-full')) {
            sidebar.classList.remove('-translate-x-full');
            overlay.classList.remove('hidden');
        } else {
            closeSidebar();
        }
    }

    function closeSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        
        if (window.innerWidth < 1024) {
            sidebar.classList.add('-translate-x-full');
            overlay.classList.add('hidden');
        }
    }

    function toggleNotifications() {
        const dropdown = document.getElementById('notif-dropdown');
        dropdown.classList.toggle('hidden');
        if (!dropdown.classList.contains('hidden')) {
            updateNotifications();
        }
    }

    function updateNotifications() {
        const notifications = CampusHub.Data.getNotifications();
        const unread = CampusHub.Data.getUnreadCount();
        const badge = document.getElementById('notif-badge');
        const list = document.getElementById('notif-list');

        // Update badge
        if (unread > 0) {
            badge.classList.remove('hidden');
            badge.classList.add('flex');
            badge.textContent = unread;
        } else {
            badge.classList.add('hidden');
            badge.classList.remove('flex');
        }

        // Update list
        if (notifications.length === 0) {
            list.innerHTML = '<p class="text-center text-sm text-gray-400 py-6">Không có thông báo</p>';
        } else {
            list.innerHTML = notifications.map(n => {
                const icons = { recruitment: '📋', event: '📅', forum: '💬' };
                return `
                    <div class="px-4 py-3 hover:bg-gray-50 transition cursor-pointer border-b border-gray-50 ${n.read ? 'opacity-60' : ''}">
                        <div class="flex items-start gap-3">
                            <span class="text-lg">${icons[n.type] || '🔔'}</span>
                            <div class="flex-1 min-w-0">
                                <p class="text-sm text-gray-700 ${n.read ? '' : 'font-medium'}">${n.message}</p>
                                <p class="text-xs text-gray-400 mt-1">${CampusHub.Utils.formatRelativeTime(n.createdAt)}</p>
                            </div>
                            ${!n.read ? '<span class="w-2 h-2 rounded-full bg-primary-500 mt-2 flex-shrink-0"></span>' : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    function clearNotifications() {
        CampusHub.Data.markAllRead();
        updateNotifications();
        CampusHub.Utils.showToast('Đã đánh dấu tất cả đã đọc', 'info');
    }

    // Initialize on DOM ready
    document.addEventListener('DOMContentLoaded', init);

    return { 
        init, onLoginSuccess, navigate, updateUserUI,
        toggleSidebar, closeSidebar,
        toggleNotifications, updateNotifications, clearNotifications
    };
})();
