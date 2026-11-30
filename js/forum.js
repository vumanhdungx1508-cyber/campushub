/**
 * CampusHub Forum Module
 * Hỗ trợ:
 *  - Đính kèm nhiều ảnh (tối đa 10 ảnh/bài) bằng cách kéo-thả, chọn file hoặc dán URL
 *  - Gallery grid thích ứng (1/2/3/4/4+) với overlay đếm ảnh thừa
 *  - Lightbox đa ảnh với mũi tên điều hướng, thumbnail strip và phím bàn phím
 *  - Thông điệp lớn toàn trường (Hero Banner) với hỗ trợ nhiều ảnh
 *  - Chế độ ẩn danh có kiểm soát
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Forum = (() => {
    let currentCategory = null;
    let searchQuery = '';

    // Multi-image upload state (array of dataURL or http URL strings)
    let uploadedImages = [];
    const MAX_IMAGES = 10;

    // ─────────────────────────────────────────────────────────
    // HELPERS — Gallery rendering
    // ─────────────────────────────────────────────────────────

    /**
     * Renders a responsive image gallery for a post's images array.
     * @param {string[]} images  - array of URLs
     * @param {string}   title   - post title for lightbox caption
     * @param {string}   wrapCls - extra wrapper classes
     */
    function renderImageGallery(images, title = '', wrapCls = '') {
        if (!images || images.length === 0) return '';

        const count = images.length;
        const MAX_SHOW = 4;  // show at most 4 cells; last cell shows overflow badge

        // Decide grid layout class
        let gridClass = 'gallery-grid-1';
        if (count === 2) gridClass = 'gallery-grid-2';
        else if (count === 3) gridClass = 'gallery-grid-3';
        else if (count >= 4) gridClass = 'gallery-grid-4';

        // Build cell list – cap at MAX_SHOW visible
        const visible = images.slice(0, MAX_SHOW);
        const remaining = count - MAX_SHOW;
        const imgsAttr = JSON.stringify(images).replace(/"/g, '&quot;');
        const titleAttr = String(title || '').replace(/"/g, '&quot;');

        const cells = visible.map((img, idx) => {
            const isLast = idx === MAX_SHOW - 1 && remaining > 0;

            if (count === 3 && idx === 0) {
                // First cell spans full height in 3-image layout
                return `
                    <div class="gallery-item row-span-2" data-imgs="${imgsAttr}" data-title="${titleAttr}"
                        onclick="CampusHub.Utils.openImageLightbox(JSON.parse(this.dataset.imgs), this.dataset.title, ${idx})">
                        <img src="${img}" alt="${titleAttr}" loading="lazy">
                    </div>`;
            }

            if (isLast) {
                return `
                    <div class="gallery-item" data-imgs="${imgsAttr}" data-title="${titleAttr}"
                        onclick="CampusHub.Utils.openImageLightbox(JSON.parse(this.dataset.imgs), this.dataset.title, ${idx})">
                        <img src="${img}" alt="${titleAttr}" loading="lazy">
                        <div class="gallery-overlay-more">
                            <span class="text-3xl font-black">+${remaining}</span>
                            <span class="text-xs font-semibold mt-1 opacity-80">ảnh nữa</span>
                        </div>
                    </div>`;
            }

            return `
                <div class="gallery-item" data-imgs="${imgsAttr}" data-title="${titleAttr}"
                    onclick="CampusHub.Utils.openImageLightbox(JSON.parse(this.dataset.imgs), this.dataset.title, ${idx})">
                    <img src="${img}" alt="${titleAttr}" loading="lazy">
                </div>`;
        }).join('');

        return `
            <div class="gallery-grid ${gridClass} border border-gray-100 rounded-xl overflow-hidden shadow-sm ${wrapCls}">
                ${cells}
            </div>
            <p class="text-xs text-gray-400 mt-1 flex items-center gap-1">
                📷 ${count} ảnh đính kèm &nbsp;•&nbsp; Bấm vào ảnh để phóng to &amp; điều hướng
            </p>`;
    }

    // ─────────────────────────────────────────────────────────
    // RENDER — Main page
    // ─────────────────────────────────────────────────────────

    function render() {
        const user = CampusHub.Data.getCurrentUser();
        const canPostAnnouncement = user && (user.role === 'admin' || user.role === 'club_leader');
        const announcements = CampusHub.Data.getAnnouncements();

        const html = `
            <!-- Header -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <span>💬</span> Diễn đàn Thảo luận &amp; Thông điệp Học sinh
                    </h1>
                    <p class="text-gray-500 text-sm mt-1">Chia sẻ hình ảnh (nhiều ảnh/bài), đặt câu hỏi và cập nhật thông điệp từ trường</p>
                </div>
                <div class="flex items-center gap-2">
                    ${canPostAnnouncement ? `
                    <button onclick="CampusHub.Forum.showCreateForm(true)"
                        class="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-xl font-semibold hover:from-amber-600 hover:to-orange-700 transition shadow-lg shadow-orange-500/20 text-sm flex items-center gap-1.5">
                        📢 Đăng thông điệp lớn
                    </button>
                    ` : ''}
                    <button onclick="CampusHub.Forum.showCreateForm(false)"
                        class="px-5 py-2.5 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all transform hover:scale-[1.02] shadow-lg shadow-primary-500/25 text-sm flex items-center gap-1.5">
                        ✍️ Viết bài mới
                    </button>
                </div>
            </div>

            <!-- Big Announcements Section -->
            ${announcements.length > 0 ? renderAnnouncementsBanner(announcements) : ''}

            <!-- Search & Filters -->
            <div class="bg-white rounded-2xl border border-gray-100 p-5 mb-6 shadow-sm">
                <div class="relative mb-4">
                    <svg class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    <input type="text" id="forum-search" placeholder="Tìm kiếm bài viết, hình ảnh, thẻ tag..."
                        class="w-full pl-10 pr-4 py-2.5 bg-gray-50 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary-500 outline-none transition"
                        oninput="CampusHub.Forum.onSearch(this.value)" value="${searchQuery}">
                </div>
                <!-- Category Tabs -->
                <div class="flex flex-wrap gap-2">
                    <button onclick="CampusHub.Forum.filterCategory(null)" class="forum-tab ${!currentCategory ? 'active' : ''}">📌 Tất cả bài viết</button>
                    <button onclick="CampusHub.Forum.filterCategory('qa')" class="forum-tab ${currentCategory === 'qa' ? 'active' : ''}">❓ Hỏi đáp học tập</button>
                    <button onclick="CampusHub.Forum.filterCategory('passDo')" class="forum-tab ${currentCategory === 'passDo' ? 'active' : ''}">📦 Pass đồ / Lost &amp; Found</button>
                    <button onclick="CampusHub.Forum.filterCategory('review')" class="forum-tab ${currentCategory === 'review' ? 'active' : ''}">⭐ Góc Review</button>
                </div>
            </div>

            <!-- Posts List -->
            <div id="forum-list" class="space-y-5">
                ${renderPosts()}
            </div>
        `;

        document.getElementById('main-content').innerHTML = html;
    }

    // ─────────────────────────────────────────────────────────
    // RENDER — Announcements Banner
    // ─────────────────────────────────────────────────────────

    function renderAnnouncementsBanner(announcements) {
        return `
            <div class="mb-8">
                <div class="flex items-center justify-between mb-3 px-1">
                    <h2 class="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                        <span class="w-2.5 h-2.5 rounded-full bg-red-500 pulse-dot"></span>
                        📢 Thông điệp &amp; Thông báo quan trọng từ Nhà trường
                    </h2>
                    <span class="text-xs text-gray-400">${announcements.length} thông điệp đang ghim</span>
                </div>
                <div class="grid gap-4 ${announcements.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'}">
                    ${announcements.map(ann => {
                        const isUrgent = ann.type === 'urgent';
                        const isCelebration = ann.type === 'celebration';
                        const bgClass = isUrgent ? 'announcement-urgent' : isCelebration ? 'announcement-celebration' : 'announcement-card';

                        // Support both single image and images array
                        const imgs = ann.images || (ann.image ? [ann.image] : []);

                        return `
                            <div class="${bgClass} p-6 rounded-2xl text-white relative overflow-hidden group">
                                <div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 pointer-events-none"></div>
                                <div class="relative z-10">
                                    <div class="flex items-center justify-between gap-3 mb-3">
                                        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur border border-white/20 announcement-badge-glow">
                                            ${ann.badgeText || (isUrgent ? '🚨 KHẨN CẤP' : '🌟 THÔNG ĐIỆP')}
                                        </span>
                                        <span class="text-xs text-white/70">${CampusHub.Utils.formatRelativeTime(ann.createdAt)}</span>
                                    </div>
                                    <h3 class="text-lg font-bold leading-tight mb-1 text-white">${ann.title}</h3>
                                    ${ann.subtitle ? `<p class="text-xs font-medium text-white/80 mb-3">${ann.subtitle}</p>` : ''}
                                    <p class="text-sm text-white/90 leading-relaxed mb-4">${ann.content}</p>

                                    ${imgs.length > 0 ? `
                                    <div class="rounded-xl overflow-hidden mb-4 border border-white/20 shadow-lg cursor-pointer"
                                        data-imgs="${JSON.stringify(imgs).replace(/"/g,'&quot;')}" data-title="${ann.title.replace(/"/g,'&quot;')}"
                                        onclick="CampusHub.Utils.openImageLightbox(JSON.parse(this.dataset.imgs), this.dataset.title, 0)">
                                        <img src="${imgs[0]}" alt="${ann.title.replace(/"/g,'&quot;')}" class="w-full h-44 object-cover post-img-zoom">
                                        <div class="bg-black/40 px-3 py-1.5 text-[11px] text-white/80 flex items-center justify-between">
                                            <span>🔍 Bấm vào để xem ${imgs.length > 1 ? imgs.length + ' ảnh' : 'ảnh kích thước lớn'}</span>
                                            <span>📷 ${imgs.length} ảnh đính kèm</span>
                                        </div>
                                    </div>` : ''}

                                    <div class="flex items-center justify-between pt-3 border-t border-white/10 text-xs text-white/75">
                                        <span>🏛️ ${ann.author}</span>
                                        <button onclick="CampusHub.Forum.showAnnouncementDetail(${JSON.stringify(ann).replace(/"/g, '&quot;')})" class="text-white font-semibold hover:underline">Chi tiết →</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    function showAnnouncementDetail(ann) {
        const imgs = ann.images || (ann.image ? [ann.image] : []);
        const html = `
            <div class="p-4 space-y-4">
                <div class="text-sm leading-relaxed text-gray-700">${CampusHub.Utils.nl2br(ann.content)}</div>
                ${imgs.length > 0 ? renderImageGallery(imgs, ann.title) : ''}
                <div class="pt-3 border-t text-xs text-gray-500">Đăng bởi ${ann.author}</div>
            </div>`;
        CampusHub.Utils.openModal(ann.title, html);
    }

    // ─────────────────────────────────────────────────────────
    // RENDER — Posts List
    // ─────────────────────────────────────────────────────────

    function getCategoryInfo(cat) {
        const info = {
            qa: { label: 'Hỏi đáp học tập', emoji: '❓', bg: 'bg-blue-50', text: 'text-blue-700' },
            passDo: { label: 'Pass đồ / Lost & Found', emoji: '📦', bg: 'bg-amber-50', text: 'text-amber-700' },
            review: { label: 'Góc Review', emoji: '⭐', bg: 'bg-purple-50', text: 'text-purple-700' }
        };
        return info[cat] || { label: cat, emoji: '📌', bg: 'bg-gray-50', text: 'text-gray-700' };
    }

    function renderPosts() {
        const filters = {};
        if (currentCategory) filters.category = currentCategory;
        if (searchQuery) filters.search = searchQuery;

        const posts = CampusHub.Data.getForumPosts(filters);
        const user = CampusHub.Data.getCurrentUser();

        if (posts.length === 0) {
            return `
                <div class="empty-state bg-white rounded-2xl border border-gray-100 p-12">
                    <span class="empty-icon">💬</span>
                    <p class="text-lg font-medium text-gray-600">Chưa có bài viết nào phù hợp</p>
                    <p class="text-sm text-gray-400 mt-1">Hãy đăng câu hỏi, hình ảnh cần pass hoặc thông điệp đầu tiên!</p>
                </div>
            `;
        }

        return posts.map(f => {
            const author = f.isAnonymous ? null : CampusHub.Data.getUserById(f.authorId);
            const catInfo = getCategoryInfo(f.category);
            const isLiked = user && f.likes.includes(user.id);

            // Normalise images: support both old `image` (string) and new `images` (array)
            const imgs = f.images || (f.image ? [f.image] : []);

            // ── Big Announcement post ──
            if (f.isAnnouncement) {
                return `
                    <div class="bg-gradient-to-br from-indigo-900 via-primary-900 to-primary-800 text-white rounded-2xl p-6 shadow-xl border border-primary-500/30 card-hover relative overflow-hidden stagger-item">
                        <div class="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
                        <div class="relative z-10">
                            <div class="flex items-center justify-between gap-3 mb-3">
                                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-gray-900 shadow-md">
                                    ${f.badgeText || '🌟 THÔNG ĐIỆP LỚN TOÀN TRƯỜNG'}
                                </span>
                                <span class="text-xs text-primary-200">Ghim • ${CampusHub.Utils.formatRelativeTime(f.createdAt)}</span>
                            </div>

                            <h3 class="text-xl font-extrabold mb-2 hover:text-amber-200 transition cursor-pointer" onclick="CampusHub.Forum.showDetail('${f.id}')">
                                ${f.title}
                            </h3>
                            <p class="text-sm text-primary-100 leading-relaxed mb-4 whitespace-pre-line line-clamp-3">${CampusHub.Utils.truncate(f.content, 220)}</p>

                            ${imgs.length > 0 ? `
                            <div class="rounded-xl overflow-hidden mb-4 border border-white/20 shadow-lg cursor-pointer bg-black/30"
                                data-imgs="${JSON.stringify(imgs).replace(/"/g,'&quot;')}" data-title="${f.title.replace(/"/g,'&quot;')}"
                                onclick="CampusHub.Utils.openImageLightbox(JSON.parse(this.dataset.imgs), this.dataset.title, 0)">
                                <img src="${imgs[0]}" alt="${f.title.replace(/"/g,'&quot;')}" class="w-full h-56 object-cover post-img-zoom">
                                <div class="bg-black/50 px-3 py-1.5 text-xs text-white/90 flex items-center justify-between">
                                    <span>🔍 Bấm để xem ${imgs.length > 1 ? imgs.length + ' ảnh' : 'ảnh phóng to'}</span>
                                    <span>🖼️ ${imgs.length} ảnh đính kèm</span>
                                </div>
                            </div>` : ''}

                            <div class="flex items-center justify-between pt-3 border-t border-white/10">
                                <div class="flex items-center gap-4 text-sm text-primary-200">
                                    <button onclick="CampusHub.Forum.toggleLike('${f.id}')" class="flex items-center gap-1 hover:text-white transition">
                                        <span id="like-icon-${f.id}">${isLiked ? '❤️' : '🤍'}</span>
                                        <span id="like-count-${f.id}">${f.likes.length}</span>
                                    </button>
                                    <button onclick="CampusHub.Forum.showDetail('${f.id}')" class="flex items-center gap-1 hover:text-white transition">
                                        💬 <span>${f.comments.length}</span> bình luận
                                    </button>
                                </div>
                                <button onclick="CampusHub.Forum.showDetail('${f.id}')" class="text-xs font-bold text-amber-300 hover:text-white transition">
                                    Đọc toàn bộ →
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }

            // ── Regular post ──
            return `
                <div class="bg-white rounded-2xl border border-gray-100 p-5 card-hover shadow-sm stagger-item">
                    <!-- Post Header -->
                    <div class="flex items-start gap-3 mb-3">
                        ${f.isAnonymous
                            ? '<div class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-lg flex-shrink-0">🎭</div>'
                            : CampusHub.Utils.avatarHTML(author?.name || '?', 'w-10 h-10', 'text-sm')
                        }
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-2">
                                <span class="font-semibold text-gray-800 text-sm">${f.isAnonymous ? 'Ẩn danh' : (author?.name || 'Người dùng')}</span>
                                ${f.isAnonymous ? '<span class="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Chế độ ẩn danh</span>' : ''}
                            </div>
                            <div class="flex items-center gap-2 mt-0.5">
                                <span class="text-xs ${catInfo.bg} ${catInfo.text} px-2 py-0.5 rounded-full font-medium">${catInfo.emoji} ${catInfo.label}</span>
                                <span class="text-xs text-gray-400">${CampusHub.Utils.formatRelativeTime(f.createdAt)}</span>
                                ${imgs.length > 0 ? `<span class="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-medium">📷 ${imgs.length} ảnh</span>` : ''}
                            </div>
                        </div>
                    </div>

                    <!-- Post Content -->
                    <div class="cursor-pointer mb-3" onclick="CampusHub.Forum.showDetail('${f.id}')">
                        <h3 class="font-bold text-gray-900 mb-1.5 hover:text-primary-600 transition">${f.title}</h3>
                        <p class="text-sm text-gray-600 leading-relaxed line-clamp-3">${CampusHub.Utils.truncate(f.content, 200)}</p>
                    </div>

                    <!-- Image Gallery (preview, up to 4 cells) -->
                    ${imgs.length > 0 ? renderImageGallery(imgs, f.title, 'mb-3') : ''}

                    <!-- Tags -->
                    ${f.tags && f.tags.length > 0 ? `
                    <div class="flex flex-wrap gap-1.5 mt-2">
                        ${f.tags.map(t => `<span class="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-lg">#${t}</span>`).join('')}
                    </div>` : ''}

                    <!-- Actions -->
                    <div class="flex items-center gap-4 mt-4 pt-3 border-t border-gray-50">
                        <button onclick="CampusHub.Forum.toggleLike('${f.id}')"
                            class="flex items-center gap-1.5 text-sm ${isLiked ? 'text-red-500' : 'text-gray-400'} hover:text-red-500 transition">
                            <span id="like-icon-${f.id}" class="${isLiked ? 'heart-pop' : ''}">${isLiked ? '❤️' : '🤍'}</span>
                            <span id="like-count-${f.id}">${f.likes.length}</span>
                        </button>
                        <button onclick="CampusHub.Forum.showDetail('${f.id}')"
                            class="flex items-center gap-1.5 text-sm text-gray-400 hover:text-primary-500 transition">
                            💬 <span>${f.comments.length}</span> bình luận
                        </button>
                        <button onclick="CampusHub.Forum.showDetail('${f.id}')"
                            class="ml-auto text-xs text-primary-600 font-semibold hover:underline">
                            Xem chi tiết →
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // ─────────────────────────────────────────────────────────
    // FILTER / SEARCH
    // ─────────────────────────────────────────────────────────

    function filterCategory(cat) {
        currentCategory = cat;
        render();
    }

    function onSearch(value) {
        searchQuery = value;
        document.getElementById('forum-list').innerHTML = renderPosts();
    }

    // ─────────────────────────────────────────────────────────
    // LIKE
    // ─────────────────────────────────────────────────────────

    function toggleLike(postId) {
        const count = CampusHub.Data.toggleLike(postId);
        const user = CampusHub.Data.getCurrentUser();
        const post = CampusHub.Data.getForumPostById(postId);
        const isLiked = post && user && post.likes.includes(user.id);

        const icon = document.getElementById(`like-icon-${postId}`);
        const countEl = document.getElementById(`like-count-${postId}`);
        if (icon) {
            icon.textContent = isLiked ? '❤️' : '🤍';
            icon.classList.add('heart-pop');
            setTimeout(() => icon.classList.remove('heart-pop'), 300);
        }
        if (countEl) countEl.textContent = count;
    }

    // ─────────────────────────────────────────────────────────
    // DETAIL MODAL
    // ─────────────────────────────────────────────────────────

    function showDetail(id) {
        const f = CampusHub.Data.getForumPostById(id);
        if (!f) return;

        const author = f.isAnonymous ? null : CampusHub.Data.getUserById(f.authorId);
        const catInfo = getCategoryInfo(f.category);
        const user = CampusHub.Data.getCurrentUser();
        const isLiked = user && f.likes.includes(user.id);

        const imgs = f.images || (f.image ? [f.image] : []);

        const html = `
            <div class="space-y-5">
                <!-- Author Info -->
                <div class="flex items-center gap-3">
                    ${f.isAnonymous
                        ? '<div class="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center text-xl">🎭</div>'
                        : CampusHub.Utils.avatarHTML(author?.name || '?', 'w-12 h-12', 'text-base')
                    }
                    <div>
                        <p class="font-semibold text-gray-800">${f.isAnonymous ? 'Ẩn danh' : (author?.name || 'Người dùng')}</p>
                        <div class="flex items-center gap-2 mt-0.5">
                            <span class="text-xs ${catInfo.bg} ${catInfo.text} px-2 py-0.5 rounded-full font-medium">${catInfo.emoji} ${catInfo.label}</span>
                            ${f.isAnnouncement ? '<span class="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">📢 Thông điệp lớn</span>' : ''}
                            <span class="text-xs text-gray-400">${CampusHub.Utils.formatDateTime(f.createdAt)}</span>
                        </div>
                    </div>
                </div>

                <!-- Full Content -->
                <div class="text-base text-gray-700 leading-relaxed whitespace-pre-line">${CampusHub.Utils.nl2br(f.content)}</div>

                <!-- Image Gallery (full detail, all images visible) -->
                ${imgs.length > 0 ? renderImageGallery(imgs, f.title) : ''}

                <!-- Tags -->
                ${f.tags && f.tags.length > 0 ? `
                <div class="flex flex-wrap gap-1.5">
                    ${f.tags.map(t => `<span class="text-xs bg-gray-100 text-gray-500 px-2.5 py-1 rounded-lg">#${t}</span>`).join('')}
                </div>` : ''}

                <!-- Like Bar -->
                <div class="flex items-center gap-4 py-3 border-y border-gray-100">
                    <button onclick="CampusHub.Forum.toggleLike('${f.id}'); this.querySelector('.like-txt').textContent = CampusHub.Data.getForumPostById('${f.id}').likes.length;"
                        class="flex items-center gap-2 text-sm ${isLiked ? 'text-red-500' : 'text-gray-500'} hover:text-red-500 transition font-medium">
                        ${isLiked ? '❤️' : '🤍'} <span class="like-txt">${f.likes.length}</span> thích
                    </button>
                    <span class="text-sm text-gray-500">💬 ${f.comments.length} bình luận</span>
                </div>

                <!-- Comments List -->
                <div class="space-y-3">
                    <h4 class="font-bold text-gray-800">Bình luận (${f.comments.length})</h4>
                    ${f.comments.map(c => {
                        const cAuthor = CampusHub.Data.getUserById(c.authorId);
                        return `
                        <div class="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl">
                            ${CampusHub.Utils.avatarHTML(cAuthor?.name || '?', 'w-8 h-8', 'text-xs')}
                            <div class="flex-1">
                                <div class="flex items-center gap-2">
                                    <span class="text-sm font-semibold text-gray-800">${cAuthor?.name || 'Người dùng'}</span>
                                    <span class="text-xs text-gray-400">${CampusHub.Utils.formatRelativeTime(c.createdAt)}</span>
                                </div>
                                <p class="text-sm text-gray-600 mt-1">${CampusHub.Utils.escapeHTML(c.content)}</p>
                            </div>
                        </div>
                        `;
                    }).join('')}
                    ${f.comments.length === 0 ? '<p class="text-sm text-gray-400 text-center py-4 bg-gray-50 rounded-xl">Chưa có bình luận nào. Hãy là người đầu tiên thảo luận!</p>' : ''}
                </div>

                <!-- Add Comment -->
                <div class="flex gap-2">
                    <input type="text" id="comment-input-${f.id}" placeholder="Viết câu trả lời hoặc thảo luận..."
                        class="flex-1 px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none"
                        onkeydown="if(event.key==='Enter') CampusHub.Forum.addComment('${f.id}')">
                    <button onclick="CampusHub.Forum.addComment('${f.id}')"
                        class="px-5 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition">
                        Gửi
                    </button>
                </div>
            </div>
        `;

        CampusHub.Utils.openModal(f.title, html);
    }

    // ─────────────────────────────────────────────────────────
    // COMMENT
    // ─────────────────────────────────────────────────────────

    function addComment(postId) {
        const input = document.getElementById(`comment-input-${postId}`);
        const content = input?.value.trim();
        if (!content) {
            CampusHub.Utils.showToast('Vui lòng nhập nội dung bình luận!', 'warning');
            return;
        }

        const check = CampusHub.Data.checkContent(content);
        if (!check.clean) {
            CampusHub.Utils.showToast(`Bình luận chứa từ ngữ không phù hợp: ${check.flaggedWords.join(', ')}`, 'error');
            return;
        }

        CampusHub.Data.addComment(postId, content);
        CampusHub.Utils.showToast('Đã gửi bình luận!', 'success');
        showDetail(postId);
    }

    // ─────────────────────────────────────────────────────────
    // CREATE FORM
    // ─────────────────────────────────────────────────────────

    function showCreateForm(isAnnouncementPreset = false) {
        uploadedImages = [];   // reset upload state
        const user = CampusHub.Data.getCurrentUser();
        const canPostAnnouncement = user && (user.role === 'admin' || user.role === 'club_leader');

        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Forum.create();" class="space-y-4">

                ${isAnnouncementPreset || canPostAnnouncement ? `
                <div class="p-4 rounded-xl border ${isAnnouncementPreset ? 'bg-amber-50 border-amber-200' : 'bg-gray-50 border-gray-200'}">
                    <div class="flex items-center gap-2 mb-2">
                        <input type="checkbox" id="new-f-announcement" ${isAnnouncementPreset ? 'checked' : ''} class="w-4 h-4 text-amber-600 rounded">
                        <label for="new-f-announcement" class="text-sm font-bold text-gray-800 cursor-pointer">
                            📢 Đăng dưới dạng Thông điệp lớn (Hero Banner ghim đầu trang)
                        </label>
                    </div>
                    <div class="grid grid-cols-2 gap-3 mt-2">
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">Loại thông điệp</label>
                            <select id="new-f-ann-type" class="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs bg-white">
                                <option value="spotlight">🌟 Thông điệp tiêu điểm</option>
                                <option value="urgent">🚨 Thông báo khẩn cấp</option>
                                <option value="celebration">🏆 Vinh danh / Thành tích</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">Nhãn hiển thị</label>
                            <input type="text" id="new-f-ann-badge" placeholder="VD: THÔNG ĐIỆP ĐOÀN TRƯỜNG"
                                class="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs bg-white">
                        </div>
                    </div>
                </div>
                ` : ''}

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Tiêu đề bài viết *</label>
                    <input type="text" id="new-f-title" required placeholder="Nhập tiêu đề rõ ràng, súc tích..."
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Chuyên mục *</label>
                    <select id="new-f-category" required
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                        <option value="qa">❓ Hỏi đáp học tập</option>
                        <option value="passDo">📦 Pass đồ / Lost &amp; Found</option>
                        <option value="review">⭐ Góc Review</option>
                    </select>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Nội dung chi tiết *</label>
                    <textarea id="new-f-content" rows="5" required placeholder="Chia sẻ câu hỏi, thông điệp hoặc mô tả món đồ cần pass/tìm kiếm..."
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                </div>

                <!-- ── MULTI-IMAGE UPLOAD SECTION ── -->
                <div class="space-y-3">
                    <div class="flex items-center justify-between">
                        <label class="block text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                            <span>🖼️</span> Đính kèm hình ảnh
                            <span class="text-xs font-normal text-gray-400">(tối đa ${MAX_IMAGES} ảnh, mỗi ảnh ≤ 8MB)</span>
                        </label>
                        <span id="img-count-badge" class="text-xs font-bold text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full hidden">0 / ${MAX_IMAGES} ảnh</span>
                    </div>

                    <!-- Drop zone -->
                    <div class="image-upload-dropzone" id="forum-dropzone"
                        onclick="document.getElementById('new-f-image-files').click()"
                        ondragover="event.preventDefault(); this.classList.add('border-primary-500','bg-indigo-50')"
                        ondragleave="this.classList.remove('border-primary-500','bg-indigo-50')"
                        ondrop="event.preventDefault(); this.classList.remove('border-primary-500','bg-indigo-50'); CampusHub.Forum.onFileDrop(event)">
                        <input type="file" id="new-f-image-files" accept="image/*" multiple class="hidden"
                            onchange="CampusHub.Forum.onImagesFileChange(event)">
                        <div class="text-3xl mb-2">📸</div>
                        <p class="text-sm font-semibold text-gray-700">Bấm hoặc kéo-thả ảnh vào đây</p>
                        <p class="text-xs text-gray-400 mt-1">JPG, PNG, WEBP, GIF • Chọn nhiều ảnh cùng lúc (Ctrl/Cmd+Click)</p>
                    </div>

                    <!-- URL input -->
                    <div class="flex gap-2">
                        <input type="url" id="new-f-image-url" placeholder="Hoặc dán link ảnh (https://...)"
                            class="flex-1 px-4 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-primary-500 outline-none">
                        <button type="button" onclick="CampusHub.Forum.addImageByUrl()"
                            class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition">
                            Thêm
                        </button>
                    </div>

                    <!-- Preview grid -->
                    <div id="new-f-preview-grid" class="hidden grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2"></div>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Thẻ tag (phân cách bằng dấu phẩy)</label>
                    <input type="text" id="new-f-tags" placeholder="VD: Toán, Lớp 11, PassDo, SachCu"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>

                <div class="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                    <input type="checkbox" id="new-f-anon" class="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500">
                    <div>
                        <label for="new-f-anon" class="text-sm font-medium text-gray-700 cursor-pointer">🎭 Đăng ẩn danh</label>
                        <p class="text-xs text-gray-400">Tên bạn sẽ được ẩn với học sinh khác, nhưng hệ thống vẫn lưu định danh để đảm bảo an toàn học đường.</p>
                    </div>
                </div>

                <button type="submit"
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all text-sm shadow-lg shadow-primary-500/25">
                    🚀 Đăng bài viết
                </button>
            </form>
        `;

        CampusHub.Utils.openModal(
            isAnnouncementPreset ? '📢 Đăng Thông điệp lớn toàn trường' : '✍️ Viết bài thảo luận mới',
            html
        );
    }

    // ─────────────────────────────────────────────────────────
    // IMAGE UPLOAD HANDLERS
    // ─────────────────────────────────────────────────────────

    async function onImagesFileChange(event) {
        const files = Array.from(event.target.files || []);
        await processFiles(files);
        // Reset input so same files can be re-selected if removed
        event.target.value = '';
    }

    async function onFileDrop(event) {
        const files = Array.from(event.dataTransfer.files || []).filter(f => f.type.startsWith('image/'));
        await processFiles(files);
    }

    async function processFiles(files) {
        const remaining = MAX_IMAGES - uploadedImages.length;
        if (remaining <= 0) {
            CampusHub.Utils.showToast(`Đã đạt giới hạn tối đa ${MAX_IMAGES} ảnh!`, 'warning');
            return;
        }

        const toProcess = files.slice(0, remaining);
        const skipped = files.length - toProcess.length;

        for (const file of toProcess) {
            try {
                const dataUrl = await CampusHub.Utils.fileToDataURL(file);
                uploadedImages.push(dataUrl);
            } catch (err) {
                CampusHub.Utils.showToast(`${file.name}: ${err.message}`, 'error');
            }
        }

        if (skipped > 0) {
            CampusHub.Utils.showToast(`${skipped} ảnh bị bỏ qua vì đã đạt giới hạn ${MAX_IMAGES} ảnh.`, 'warning');
        }

        refreshPreviewGrid();
        CampusHub.Utils.showToast(`Đã thêm ${toProcess.length} ảnh thành công!`, 'success');
    }

    function addImageByUrl() {
        const input = document.getElementById('new-f-image-url');
        const url = input?.value.trim();
        if (!url) return;

        if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('data:image/')) {
            CampusHub.Utils.showToast('Link ảnh phải bắt đầu bằng http:// hoặc https://', 'warning');
            return;
        }

        if (uploadedImages.length >= MAX_IMAGES) {
            CampusHub.Utils.showToast(`Đã đạt giới hạn tối đa ${MAX_IMAGES} ảnh!`, 'warning');
            return;
        }

        // Check duplicate
        if (uploadedImages.includes(url)) {
            CampusHub.Utils.showToast('Ảnh này đã được thêm rồi!', 'warning');
            return;
        }

        uploadedImages.push(url);
        if (input) input.value = '';
        refreshPreviewGrid();
        CampusHub.Utils.showToast('Đã thêm ảnh từ URL!', 'success');
    }

    function removeUploadedImage(index) {
        uploadedImages.splice(index, 1);
        refreshPreviewGrid();
    }

    function refreshPreviewGrid() {
        const grid = document.getElementById('new-f-preview-grid');
        const badge = document.getElementById('img-count-badge');
        if (!grid) return;

        if (uploadedImages.length === 0) {
            grid.classList.add('hidden');
            if (badge) badge.classList.add('hidden');
            return;
        }

        grid.classList.remove('hidden');
        if (badge) {
            badge.classList.remove('hidden');
            badge.textContent = `${uploadedImages.length} / ${MAX_IMAGES} ảnh`;
            badge.className = `text-xs font-bold px-2.5 py-1 rounded-full ${uploadedImages.length >= MAX_IMAGES ? 'text-red-600 bg-red-50' : 'text-primary-600 bg-primary-50'}`;
        }

        grid.innerHTML = uploadedImages.map((src, idx) => `
            <div class="relative group rounded-xl overflow-hidden aspect-square bg-gray-100 border border-gray-200 shadow-sm">
                <img src="${src}" class="w-full h-full object-cover cursor-pointer hover:opacity-90 transition"
                    onclick="CampusHub.Forum.openPreviewLightbox(${idx})">
                <button type="button"
                    onclick="CampusHub.Forum.removeUploadedImage(${idx})"
                    class="absolute top-1 right-1 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-bold shadow-md opacity-0 group-hover:opacity-100 transition flex items-center justify-center"
                    title="Xóa ảnh này">✕</button>
                <div class="absolute bottom-1 left-1 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded font-semibold">${idx + 1}</div>
            </div>
        `).join('');
    }

    // ─────────────────────────────────────────────────────────
    // CREATE POST
    // ─────────────────────────────────────────────────────────

    function create() {
        const title = document.getElementById('new-f-title').value.trim();
        const category = document.getElementById('new-f-category').value;
        const content = document.getElementById('new-f-content').value.trim();
        const tagsRaw = document.getElementById('new-f-tags').value.trim();
        const isAnonymous = document.getElementById('new-f-anon')?.checked || false;

        const annCheckbox = document.getElementById('new-f-announcement');
        const isAnnouncement = annCheckbox ? annCheckbox.checked : false;
        const announcementType = document.getElementById('new-f-ann-type')?.value || 'spotlight';
        const badgeText = document.getElementById('new-f-ann-badge')?.value.trim() || '';

        if (!title || !content) {
            CampusHub.Utils.showToast('Vui lòng điền đầy đủ tiêu đề và nội dung!', 'warning');
            return;
        }

        const check = CampusHub.Data.checkContent(title + ' ' + content);
        if (!check.clean) {
            CampusHub.Utils.showToast(`Nội dung chứa từ ngữ không phù hợp: ${check.flaggedWords.join(', ')}. Vui lòng chỉnh sửa.`, 'error');
            return;
        }

        const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : [];

        // Store images as array; keep legacy `image` for compatibility
        const images = [...uploadedImages];

        CampusHub.Data.createForumPost({
            title, category, content, tags, isAnonymous,
            images,
            image: images[0] || null,   // legacy fallback
            isAnnouncement, announcementType, badgeText
        });

        if (isAnnouncement) {
            CampusHub.Data.addNotification({
                message: `📢 Thông điệp trường mới: "${title}"`,
                type: 'forum',
                link: 'forum'
            });
        }

        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast(
            isAnnouncement ? 'Đã phát thông điệp lớn toàn trường!' : `Đã đăng bài thành công!${images.length > 0 ? ' (' + images.length + ' ảnh)' : ''}`,
            'success'
        );
        uploadedImages = [];
        render();
    }

    // ─────────────────────────────────────────────────────────
    // PUBLIC API
    // ─────────────────────────────────────────────────────────

    function openPreviewLightbox(idx) {
        if (uploadedImages.length > 0) {
            CampusHub.Utils.openImageLightbox([...uploadedImages], 'Xem trước ảnh tải lên', idx);
        }
    }

    return {
        render, showDetail, showCreateForm, create,
        filterCategory, onSearch,
        toggleLike, addComment,
        onImagesFileChange, onFileDrop, addImageByUrl,
        removeUploadedImage, openPreviewLightbox,
        showAnnouncementDetail
    };
})();
