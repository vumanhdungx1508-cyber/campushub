/**
 * CampusHub Utility Functions
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Utils = (() => {
    // Format date to Vietnamese locale
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function formatDateTime(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('vi-VN', { 
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    }

    function formatRelativeTime(dateStr) {
        const now = new Date();
        const d = new Date(dateStr);
        const diff = now - d;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (hours < 24) return `${hours} giờ trước`;
        if (days < 7) return `${days} ngày trước`;
        return formatDate(dateStr);
    }

    function daysUntil(dateStr) {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const target = new Date(dateStr);
        target.setHours(0, 0, 0, 0);
        return Math.ceil((target - now) / 86400000);
    }

    // Get user initials for avatar
    function getInitials(name) {
        if (!name) return '?';
        const parts = name.split(' ');
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name[0].toUpperCase();
    }

    // Generate avatar HTML
    function avatarHTML(name, size = 'w-10 h-10', textSize = 'text-sm') {
        const colors = [
            'bg-primary-100 text-primary-700',
            'bg-emerald-100 text-emerald-700',
            'bg-amber-100 text-amber-700',
            'bg-rose-100 text-rose-700',
            'bg-sky-100 text-sky-700',
            'bg-purple-100 text-purple-700'
        ];
        const hash = name ? name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) : 0;
        const color = colors[hash % colors.length];
        return `<div class="${size} rounded-full ${color} flex items-center justify-center font-bold ${textSize} flex-shrink-0">${getInitials(name)}</div>`;
    }

    // Category labels & colors
    const categoryMap = {
        art: { label: 'Nghệ thuật', emoji: '🎨', badge: 'badge-art' },
        sports: { label: 'Thể thao', emoji: '⚽', badge: 'badge-sports' },
        academic: { label: 'Học thuật', emoji: '📚', badge: 'badge-academic' },
        volunteer: { label: 'Tình nguyện', emoji: '💚', badge: 'badge-volunteer' },
        culture: { label: 'Văn hóa', emoji: '🎭', badge: 'badge-art' }
    };

    function getCategoryLabel(cat) {
        return categoryMap[cat]?.label || cat;
    }

    function getCategoryBadge(cat) {
        const info = categoryMap[cat];
        if (!info) return `<span class="badge bg-gray-100 text-gray-700">${cat}</span>`;
        return `<span class="badge ${info.badge}">${info.emoji} ${info.label}</span>`;
    }

    // Role labels
    function getRoleLabel(role) {
        const roles = {
            student: 'Học sinh',
            club_leader: 'Chủ nhiệm CLB',
            admin: 'Quản trị viên'
        };
        return roles[role] || role;
    }

    // Event category colors for calendar
    const eventColors = {
        sports: { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300' },
        academic: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' },
        culture: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300' },
        volunteer: { bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-300' },
        art: { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300' }
    };

    function getEventColor(cat) {
        return eventColors[cat] || { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-300' };
    }

    // Toast notifications
    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
        const bgColors = { 
            success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
            error: 'bg-red-50 border-red-200 text-red-800',
            warning: 'bg-amber-50 border-amber-200 text-amber-800',
            info: 'bg-blue-50 border-blue-200 text-blue-800'
        };

        const toast = document.createElement('div');
        toast.className = `toast-enter flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${bgColors[type]} min-w-[300px]`;
        toast.innerHTML = `
            <span>${icons[type]}</span>
            <span class="text-sm font-medium flex-1">${message}</span>
            <button onclick="this.parentElement.classList.replace('toast-enter','toast-exit');setTimeout(()=>this.parentElement.remove(),300)" class="opacity-50 hover:opacity-100">✕</button>
        `;
        container.appendChild(toast);
        setTimeout(() => {
            if (toast.parentElement) {
                toast.classList.replace('toast-enter', 'toast-exit');
                setTimeout(() => toast.remove(), 300);
            }
        }, 4000);
    }

    // Modal
    function openModal(title, contentHTML) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-content').innerHTML = contentHTML;
        document.getElementById('modal-overlay').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        document.getElementById('modal-overlay').classList.add('hidden');
        document.body.style.overflow = '';
        currentLightboxImages = [];
        currentLightboxIndex = 0;
    }

    // Close modal on overlay click
    document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
        if (e.target.id === 'modal-overlay') closeModal();
    });

    // Truncate text
    function truncate(str, maxLen = 100) {
        if (!str || str.length <= maxLen) return str || '';
        return str.substring(0, maxLen) + '...';
    }

    // Escape HTML
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Convert newlines to <br>
    function nl2br(str) {
        return escapeHTML(str).replace(/\n/g, '<br>');
    }

    // Status badge
    function statusBadge(status) {
        if (status === 'open') return '<span class="badge badge-open">🟢 Đang tuyển</span>';
        if (status === 'closed') return '<span class="badge badge-closed">🔴 Đã đóng</span>';
        return '<span class="badge badge-pending">🟡 Chờ duyệt</span>';
    }

    // Deadline urgency
    function deadlineInfo(deadline) {
        const days = daysUntil(deadline);
        if (days < 0) return { text: 'Đã hết hạn', color: 'text-red-500', urgent: true };
        if (days === 0) return { text: 'Hết hạn hôm nay!', color: 'text-red-500', urgent: true };
        if (days <= 3) return { text: `Còn ${days} ngày`, color: 'text-orange-500', urgent: true };
        if (days <= 7) return { text: `Còn ${days} ngày`, color: 'text-amber-500', urgent: false };
        return { text: `Còn ${days} ngày`, color: 'text-gray-500', urgent: false };
    }

    // Multi-Image Lightbox Gallery State
    let currentLightboxImages = [];
    let currentLightboxIndex = 0;
    let currentLightboxTitle = '';

    function openImageLightbox(imagesInput, title = '', initialIndex = 0) {
        if (typeof imagesInput === 'string') {
            currentLightboxImages = [imagesInput];
        } else if (Array.isArray(imagesInput)) {
            currentLightboxImages = imagesInput.filter(Boolean);
        } else {
            currentLightboxImages = [];
        }

        if (currentLightboxImages.length === 0) return;

        currentLightboxIndex = Math.max(0, Math.min(initialIndex, currentLightboxImages.length - 1));
        currentLightboxTitle = title || 'Xem ảnh chi tiết';

        renderLightbox();
    }

    function renderLightbox() {
        const total = currentLightboxImages.length;
        const currentSrc = currentLightboxImages[currentLightboxIndex];
        const hasMultiple = total > 1;

        const modalHtml = `
            <div class="space-y-3" id="lightbox-wrapper">
                <!-- Main Viewer Container -->
                <div class="relative rounded-2xl overflow-hidden bg-black/95 flex items-center justify-center min-h-[320px] max-h-[72vh] select-none">
                    <img id="lightbox-main-img" src="${currentSrc}" alt="${currentLightboxTitle}" 
                        class="max-h-[72vh] w-auto max-w-full object-contain transition-all duration-200">

                    ${hasMultiple ? `
                    <!-- Navigation Arrows -->
                    <button type="button" onclick="CampusHub.Utils.prevLightboxImage()" 
                        class="lightbox-btn absolute left-3 top-1/2 -translate-y-1/2 shadow-xl hover:scale-110 active:scale-95" title="Ảnh trước (Phím mũi tên Trái)">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7"/></svg>
                    </button>
                    <button type="button" onclick="CampusHub.Utils.nextLightboxImage()" 
                        class="lightbox-btn absolute right-3 top-1/2 -translate-y-1/2 shadow-xl hover:scale-110 active:scale-95" title="Ảnh tiếp theo (Phím mũi tên Phải)">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
                    </button>

                    <!-- Index Counter Badge -->
                    <div class="absolute top-3 left-3 px-3 py-1 bg-black/60 backdrop-blur rounded-full text-xs font-bold text-white border border-white/20">
                        📷 ${currentLightboxIndex + 1} / ${total}
                    </div>
                    ` : ''}

                    <!-- Actions Top Right -->
                    <div class="absolute top-3 right-3 flex items-center gap-1.5">
                        <a href="${currentSrc}" target="_blank" download="campushub-photo.jpg" 
                            class="px-3 py-1 bg-black/60 hover:bg-black/80 backdrop-blur rounded-full text-xs font-semibold text-white/90 border border-white/20 transition flex items-center gap-1">
                            <span>🔗</span> Mở gốc
                        </a>
                    </div>
                </div>

                <!-- Title & Controls Bar -->
                <div class="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1">
                    <p class="text-xs sm:text-sm text-gray-700 font-semibold truncate max-w-md">${currentLightboxTitle}</p>
                    ${hasMultiple ? `<span class="text-xs text-gray-400">Dùng phím mũi tên ⬅️ ➡️ để chuyển ảnh</span>` : ''}
                </div>

                ${hasMultiple ? `
                <!-- Thumbnail Strip -->
                <div class="flex items-center gap-2 overflow-x-auto py-1 px-1 max-w-full">
                    ${currentLightboxImages.map((img, idx) => `
                        <div class="lightbox-thumb ${idx === currentLightboxIndex ? 'active' : ''}" 
                            onclick="CampusHub.Utils.goToLightboxImage(${idx})">
                            <img src="${img}" class="w-full h-full object-cover">
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>
        `;

        openModal(currentLightboxTitle, modalHtml);
    }

    function prevLightboxImage() {
        if (currentLightboxImages.length <= 1) return;
        currentLightboxIndex = (currentLightboxIndex - 1 + currentLightboxImages.length) % currentLightboxImages.length;
        renderLightbox();
    }

    function nextLightboxImage() {
        if (currentLightboxImages.length <= 1) return;
        currentLightboxIndex = (currentLightboxIndex + 1) % currentLightboxImages.length;
        renderLightbox();
    }

    function goToLightboxImage(index) {
        if (index >= 0 && index < currentLightboxImages.length) {
            currentLightboxIndex = index;
            renderLightbox();
        }
    }

    // Keyboard listener for lightbox
    document.addEventListener('keydown', (e) => {
        const overlay = document.getElementById('modal-overlay');
        if (!overlay || overlay.classList.contains('hidden')) return;
        if (currentLightboxImages && currentLightboxImages.length > 1) {
            if (e.key === 'ArrowLeft') {
                prevLightboxImage();
            } else if (e.key === 'ArrowRight') {
                nextLightboxImage();
            }
        }
    });

    // Helper to read file as Data URL
    function fileToDataURL(file) {
        return new Promise((resolve, reject) => {
            if (!file) return resolve(null);
            if (!file.type.startsWith('image/')) {
                return reject(new Error('Tệp không phải là định dạng hình ảnh hợp lệ!'));
            }
            if (file.size > 8 * 1024 * 1024) {
                return reject(new Error('Kích thước ảnh tối đa là 8MB!'));
            }
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('Lỗi khi đọc file ảnh!'));
            reader.readAsDataURL(file);
        });
    }

    return {
        formatDate, formatDateTime, formatRelativeTime, daysUntil,
        getInitials, avatarHTML,
        getCategoryLabel, getCategoryBadge, getEventColor,
        getRoleLabel, statusBadge, deadlineInfo,
        showToast, openModal, closeModal,
        truncate, escapeHTML, nl2br,
        openImageLightbox, prevLightboxImage, nextLightboxImage, goToLightboxImage,
        fileToDataURL,
        categoryMap
    };
})();
