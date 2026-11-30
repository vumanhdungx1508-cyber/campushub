/**
 * CampusHub Recruitment Module
 * Supports rich recruitment flyers, poster uploads, intelligent filters, and status toggles
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Recruitment = (() => {
    let currentFilter = { category: null, position: null, search: '' };
    let currentPosterDataUrl = null;
    let posterImages = [];           // multi-image array (max 5)
    const MAX_POSTER_IMAGES = 5;

    function render() {
        const user = CampusHub.Data.getCurrentUser();
        const canPost = user && (user.role === 'club_leader' || user.role === 'admin');
        
        const html = `
            <!-- Header -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <span>📋</span> Sàn Tuyển dụng Ngoại khóa & CLB
                    </h1>
                    <p class="text-gray-500 text-sm mt-1">Tìm kiếm cơ hội tham gia các CLB, dự án ngoại khóa và tra cứu poster tuyển dụng</p>
                </div>
                ${canPost ? `
                <button onclick="CampusHub.Recruitment.showCreateForm()" 
                    class="px-5 py-2.5 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all transform hover:scale-[1.02] shadow-lg shadow-primary-500/25 text-sm flex items-center gap-2">
                    ➕ Đăng tin tuyển dụng (Kèm Poster)
                </button>` : ''}
            </div>

            <!-- Search & Filters -->
            <div class="bg-white rounded-2xl border border-gray-100 p-5 mb-6 shadow-sm">
                <div class="flex flex-col sm:flex-row gap-4 mb-4">
                    <div class="relative flex-1">
                        <svg class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                        <input type="text" id="recruit-search" placeholder="Tìm kiếm theo tên CLB, tiêu đề hoặc mô tả tuyển dụng..." 
                            class="w-full pl-10 pr-4 py-2.5 bg-gray-50 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary-500 outline-none transition"
                            oninput="CampusHub.Recruitment.onSearch(this.value)" value="${currentFilter.search}">
                    </div>
                </div>
                <!-- Category Filters -->
                <div class="flex flex-wrap gap-2">
                    <span class="text-xs text-gray-500 self-center mr-1 font-medium">Lĩnh vực:</span>
                    <button onclick="CampusHub.Recruitment.filterCategory(null)" class="filter-tag ${!currentFilter.category ? 'active' : ''}">Tất cả</button>
                    <button onclick="CampusHub.Recruitment.filterCategory('art')" class="filter-tag ${currentFilter.category === 'art' ? 'active' : ''}">🎨 Nghệ thuật</button>
                    <button onclick="CampusHub.Recruitment.filterCategory('sports')" class="filter-tag ${currentFilter.category === 'sports' ? 'active' : ''}">⚽ Thể thao</button>
                    <button onclick="CampusHub.Recruitment.filterCategory('academic')" class="filter-tag ${currentFilter.category === 'academic' ? 'active' : ''}">📚 Học thuật</button>
                    <button onclick="CampusHub.Recruitment.filterCategory('volunteer')" class="filter-tag ${currentFilter.category === 'volunteer' ? 'active' : ''}">💚 Tình nguyện</button>
                </div>
                <!-- Position Filters -->
                <div class="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-100">
                    <span class="text-xs text-gray-500 self-center mr-1 font-medium">Vị trí:</span>
                    <button onclick="CampusHub.Recruitment.filterPosition(null)" class="filter-tag text-xs ${!currentFilter.position ? 'active' : ''}">Tất cả vị trí</button>
                    <button onclick="CampusHub.Recruitment.filterPosition('Design')" class="filter-tag text-xs ${currentFilter.position === 'Design' ? 'active' : ''}">🎨 Design</button>
                    <button onclick="CampusHub.Recruitment.filterPosition('Content')" class="filter-tag text-xs ${currentFilter.position === 'Content' ? 'active' : ''}">✍️ Content</button>
                    <button onclick="CampusHub.Recruitment.filterPosition('Truyền thông')" class="filter-tag text-xs ${currentFilter.position === 'Truyền thông' ? 'active' : ''}">📢 Truyền thông</button>
                    <button onclick="CampusHub.Recruitment.filterPosition('Logistics')" class="filter-tag text-xs ${currentFilter.position === 'Logistics' ? 'active' : ''}">📦 Logistics</button>
                    <button onclick="CampusHub.Recruitment.filterPosition('Debater')" class="filter-tag text-xs ${currentFilter.position === 'Debater' ? 'active' : ''}">🗣️ Debater</button>
                </div>
            </div>

            <!-- Recruitment Cards -->
            <div id="recruitment-list" class="grid gap-5 lg:grid-cols-2">
                ${renderCards()}
            </div>
        `;

        document.getElementById('main-content').innerHTML = html;
    }

    function renderCards() {
        const filters = { 
            status: 'open', 
            approved: true,
            category: currentFilter.category,
            position: currentFilter.position,
            search: currentFilter.search
        };
        // Remove null/undefined filters
        Object.keys(filters).forEach(k => { if (filters[k] === null || filters[k] === undefined || filters[k] === '') delete filters[k]; });
        
        const items = CampusHub.Data.getRecruitments(filters);
        
        if (items.length === 0) {
            return `
                <div class="col-span-full empty-state bg-white rounded-2xl border border-gray-100 p-12">
                    <span class="empty-icon">🔍</span>
                    <p class="text-lg font-medium text-gray-600">Không tìm thấy bài tuyển dụng nào</p>
                    <p class="text-sm text-gray-400 mt-1">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                </div>
            `;
        }

        return items.map((r, i) => {
            const dl = CampusHub.Utils.deadlineInfo(r.deadline);
            const totalPositions = r.positions.reduce((sum, p) => sum + p.count, 0);
            const imgs = r.images && r.images.length ? r.images : (r.image ? [r.image] : []);
            const hasBanner = imgs.length > 0;
            return `
                <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden card-hover cursor-pointer stagger-item shadow-sm flex flex-col justify-between" onclick="CampusHub.Recruitment.showDetail('${r.id}')">
                    <div>
                        <!-- Poster Banner (multi-image) -->
                        ${hasBanner ? `
                        <div class="h-40 w-full overflow-hidden relative bg-gray-100">
                            <img src="${imgs[0]}" alt="${r.title}" class="w-full h-full object-cover post-img-zoom">
                            ${imgs.length > 1 ? `<div class="absolute top-2 right-2 px-2 py-0.5 bg-black/60 text-white rounded-full text-xs backdrop-blur">📷 ${imgs.length} ảnh</div>` : ''}
                            <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                            <div class="absolute bottom-3 left-4 right-4 flex justify-between items-center text-white">
                                <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-black/40 backdrop-blur">${r.clubName}</span>
                                ${CampusHub.Utils.statusBadge(r.status)}
                            </div>
                        </div>
                        ` : ''}

                        <div class="p-5">
                            ${!hasBanner ? `
                            <div class="flex items-start justify-between mb-3">
                                <div class="flex items-center gap-3">
                                    <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-100 to-purple-100 flex items-center justify-center text-xl flex-shrink-0">
                                        ${r.category === 'art' ? '🎨' : r.category === 'sports' ? '⚽' : r.category === 'academic' ? '📚' : '💚'}
                                    </div>
                                    <div>
                                        <p class="text-xs text-gray-500 font-medium">${r.clubName}</p>
                                        ${CampusHub.Utils.getCategoryBadge(r.category)}
                                    </div>
                                </div>
                                ${CampusHub.Utils.statusBadge(r.status)}
                            </div>
                            ` : `
                            <div class="mb-2">
                                ${CampusHub.Utils.getCategoryBadge(r.category)}
                            </div>
                            `}

                            <h3 class="font-bold text-gray-900 text-base mb-2 line-clamp-2 hover:text-primary-600 transition">${r.title}</h3>
                            <p class="text-sm text-gray-500 mb-3 line-clamp-2 leading-relaxed">${CampusHub.Utils.truncate(r.description, 130)}</p>
                            
                            <!-- Positions Badges -->
                            <div class="flex flex-wrap gap-1.5 mb-3">
                                ${r.positions.slice(0, 3).map(p => `
                                    <span class="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-lg font-medium">${p.name} <span class="text-primary-600 font-bold">(${p.count})</span></span>
                                `).join('')}
                                ${r.positions.length > 3 ? `<span class="text-xs text-gray-400 self-center">+${r.positions.length - 3} vị trí khác</span>` : ''}
                            </div>
                        </div>
                    </div>

                    <!-- Footer -->
                    <div class="px-5 py-3.5 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                        <div class="flex items-center gap-3 text-xs text-gray-500">
                            <span>👥 Chỉ tiêu: <b>${totalPositions} người</b></span>
                            <span class="${dl.color} font-medium">${dl.urgent ? '🔥 ' : ''}${dl.text}</span>
                        </div>
                        <span class="text-xs text-gray-400">${CampusHub.Utils.formatRelativeTime(r.createdAt)}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    function filterCategory(cat) {
        currentFilter.category = cat;
        render();
    }

    function filterPosition(pos) {
        currentFilter.position = pos;
        render();
    }

    function onSearch(value) {
        currentFilter.search = value;
        document.getElementById('recruitment-list').innerHTML = renderCards();
    }

    function renderRecruitGallery(r) {
        const imgs = r.images && r.images.length ? r.images : (r.image ? [r.image] : []);
        if (!imgs.length) return '';
        if (imgs.length === 1) {
            const esc = imgs[0].replace(/'/g, "\\'");
            return `<div class="rounded-2xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer"
                onclick="CampusHub.Utils.openImageLightbox('${esc}','${r.title.replace(/'/g,"\\'")}')">
                <img src="${imgs[0]}" alt="${r.title}" class="w-full max-h-72 object-cover post-img-zoom">
                <div class="absolute bottom-2 right-2 px-3 py-1 bg-black/60 text-white rounded-lg text-xs backdrop-blur">🔍 Phóng to poster</div>
            </div>`;
        }
        // Multi-image gallery
        const imgsJson = JSON.stringify(imgs).replace(/"/g,'&quot;');
        const titleAttr = String(r.title || '').replace(/"/g,'&quot;');
        const gridClass = imgs.length === 2 ? 'gallery-grid-2' : imgs.length === 3 ? 'gallery-grid-3' : 'gallery-grid-4';
        const cells = imgs.slice(0, 4).map((img, idx) => {
            const isLast = idx === 3 && imgs.length > 4;
            const rowSpan = imgs.length === 3 && idx === 0 ? ' row-span-2' : '';
            return `<div class="gallery-item${rowSpan}" data-imgs="${imgsJson}" data-title="${titleAttr}" onclick="CampusHub.Utils.openImageLightbox(JSON.parse(this.dataset.imgs), this.dataset.title, ${idx})" style="cursor:pointer">
                <img src="${img}" alt="Ảnh ${idx+1}" class="w-full h-full object-cover">
                ${isLast ? `<div class="gallery-overlay-more">+${imgs.length - 4} ảnh nữa</div>` : ''}
            </div>`;
        }).join('');
        return `<div class="gallery-grid ${gridClass} rounded-2xl overflow-hidden border border-gray-200 shadow-md">${cells}</div>`;
    }

    function showDetail(id) {
        const r = CampusHub.Data.getRecruitmentById(id);
        if (!r) return;
        const author = CampusHub.Data.getUserById(r.authorId);
        const dl = CampusHub.Utils.deadlineInfo(r.deadline);
        const user = CampusHub.Data.getCurrentUser();
        const canEdit = user && (user.id === r.authorId || user.role === 'admin');

        const html = `
            <div class="space-y-5">
                <!-- Poster Banner (multi-image) -->
                ${renderRecruitGallery(r)}

                <!-- Club & Category -->
                <div class="flex items-center gap-3">
                    <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-100 to-purple-100 flex items-center justify-center text-2xl flex-shrink-0">
                        ${r.category === 'art' ? '🎨' : r.category === 'sports' ? '⚽' : r.category === 'academic' ? '📚' : '💚'}
                    </div>
                    <div>
                        <p class="font-bold text-gray-900 text-base">${r.clubName}</p>
                        <div class="flex items-center gap-2 mt-0.5">
                            ${CampusHub.Utils.getCategoryBadge(r.category)}
                            ${CampusHub.Utils.statusBadge(r.status)}
                        </div>
                    </div>
                </div>

                <!-- Description -->
                <div>
                    <h4 class="font-bold text-gray-800 mb-2">Mô tả công việc & dự án</h4>
                    <p class="text-sm text-gray-600 leading-relaxed">${CampusHub.Utils.nl2br(r.description)}</p>
                </div>

                <!-- Positions -->
                <div>
                    <h4 class="font-bold text-gray-800 mb-2">Chỉ tiêu vị trí tuyển dụng</h4>
                    <div class="grid grid-cols-2 gap-2.5">
                        ${r.positions.map(p => `
                            <div class="bg-gray-50 rounded-xl p-3 border border-gray-100 flex items-center justify-between">
                                <span class="text-sm font-semibold text-gray-700">${p.name}</span>
                                <span class="text-sm font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-lg">${p.count} người</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Requirements -->
                ${r.requirements ? `
                <div>
                    <h4 class="font-bold text-gray-800 mb-2">Yêu cầu ứng viên</h4>
                    <p class="text-sm text-gray-600 leading-relaxed">${CampusHub.Utils.nl2br(r.requirements)}</p>
                </div>` : ''}

                <!-- Benefits -->
                ${r.benefits ? `
                <div>
                    <h4 class="font-bold text-gray-800 mb-2">Quyền lợi thành viên</h4>
                    <p class="text-sm text-gray-600 leading-relaxed">${CampusHub.Utils.nl2br(r.benefits)}</p>
                </div>` : ''}

                <!-- Info Cards -->
                <div class="bg-gray-50 rounded-2xl p-4 grid grid-cols-2 gap-3 text-sm border border-gray-100">
                    <div>
                        <span class="text-gray-500">📅 Hạn nộp đơn:</span>
                        <span class="font-semibold text-gray-800 ml-1">${CampusHub.Utils.formatDate(r.deadline)}</span>
                        <span class="${dl.color} text-xs ml-1 font-bold">(${dl.text})</span>
                    </div>
                    <div>
                        <span class="text-gray-500">👤 Người phụ trách:</span>
                        <span class="font-semibold text-gray-800 ml-1">${author?.name || 'N/A'}</span>
                    </div>
                    <div>
                        <span class="text-gray-500">🕐 Đăng lúc:</span>
                        <span class="font-semibold text-gray-800 ml-1">${CampusHub.Utils.formatDateTime(r.createdAt)}</span>
                    </div>
                    <div>
                        <span class="text-gray-500">👥 Tổng số lượng:</span>
                        <span class="font-semibold text-gray-800 ml-1">${r.positions.reduce((s, p) => s + p.count, 0)} người</span>
                    </div>
                </div>

                <!-- Actions -->
                <div class="flex gap-3 pt-2">
                    ${r.formLink && r.status === 'open' ? `
                    <a href="${r.formLink}" target="_blank" 
                        class="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold text-center hover:bg-primary-700 transition shadow-lg shadow-primary-500/25 text-sm flex items-center justify-center gap-2">
                        📝 Mở Form ứng tuyển Google Forms
                    </a>` : ''}
                    ${canEdit ? `
                    <button onclick="CampusHub.Recruitment.toggleStatus('${r.id}')" 
                        class="px-5 py-3 ${r.status === 'open' ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'} rounded-xl font-semibold text-sm transition">
                        ${r.status === 'open' ? '🔒 Đóng tuyển dụng' : '🔓 Mở lại bài tuyển'}
                    </button>` : ''}
                </div>
            </div>
        `;

        CampusHub.Utils.openModal(r.title, html);
    }

    function toggleStatus(id) {
        const r = CampusHub.Data.getRecruitmentById(id);
        if (!r) return;
        const newStatus = r.status === 'open' ? 'closed' : 'open';
        CampusHub.Data.updateRecruitment(id, { status: newStatus });
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast(
            newStatus === 'open' ? 'Đã mở lại tuyển dụng!' : 'Đã đóng tuyển dụng!',
            'success'
        );
        render();
    }

    function showCreateForm() {
        currentPosterDataUrl = null;
        posterImages = [];
        const clubs = CampusHub.Data.getClubs();
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Recruitment.create();" class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div class="col-span-2">
                        <label class="block text-sm font-medium text-gray-700 mb-1">Tiêu đề bài tuyển dụng *</label>
                        <input type="text" id="new-r-title" placeholder="VD: Tuyển thành viên Gen 5 - CLB Truyền thông Media" required
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">CLB / Ban tổ chức *</label>
                        <select id="new-r-club" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                            ${clubs.map(c => `<option value="${c.id}" data-name="${c.name}">${c.name}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Lĩnh vực *</label>
                        <select id="new-r-category" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                            <option value="art">🎨 Nghệ thuật</option>
                            <option value="sports">⚽ Thể thao</option>
                            <option value="academic">📚 Học thuật</option>
                            <option value="volunteer">💚 Tình nguyện</option>
                        </select>
                    </div>
                </div>

                <!-- POSTER UPLOAD SECTION (multi-image, max 5) -->
                <div class="space-y-2">
                    <label class="block text-sm font-medium text-gray-700 flex items-center gap-1.5">
                        <span>🖼️</span> Poster / Flyer tuyển dụng
                        <span id="poster-count-badge" class="ml-auto text-xs text-gray-400 font-normal">0 / ${MAX_POSTER_IMAGES} ảnh</span>
                    </label>
                    <div class="image-upload-dropzone" id="poster-dropzone"
                        onclick="document.getElementById('new-r-poster-file').click()"
                        ondragover="event.preventDefault(); this.classList.add('dragover')"
                        ondragleave="this.classList.remove('dragover')"
                        ondrop="event.preventDefault(); this.classList.remove('dragover'); CampusHub.Recruitment.onPosterDrop(event)">
                        <input type="file" id="new-r-poster-file" accept="image/*" class="hidden" multiple
                            onchange="CampusHub.Recruitment.onPosterFileChange(event)">
                        <div class="text-2xl mb-1">🎨</div>
                        <p class="text-sm font-medium text-gray-700">Kéo thả hoặc click để chọn ảnh poster</p>
                        <p class="text-xs text-gray-400 mt-0.5">Tối đa ${MAX_POSTER_IMAGES} ảnh, mỗi ảnh ≤ 8MB</p>
                    </div>
                    <div class="flex gap-2">
                        <input type="url" id="new-r-poster-url" placeholder="Hoặc dán link ảnh poster (https://...)"
                            class="flex-1 px-4 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-primary-500 outline-none">
                        <button type="button" onclick="CampusHub.Recruitment.addPosterByUrl()"
                            class="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-medium transition">Thêm</button>
                    </div>
                    <div id="poster-preview-grid" class="grid grid-cols-3 gap-2 mt-2"></div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Vị trí tuyển dụng * (Mỗi dòng: Tên vị trí - Số lượng)</label>
                    <textarea id="new-r-positions" rows="3" required placeholder="Content Writer - 3&#10;Graphic Designer - 2&#10;Video Editor - 1"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Mô tả công việc & dự án *</label>
                    <textarea id="new-r-desc" rows="4" required placeholder="Mô tả về hoạt động, định hướng và vai trò thành viên mới..."
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Yêu cầu ứng viên</label>
                        <textarea id="new-r-req" rows="2" placeholder="Yêu cầu về kỹ năng, thái độ..."
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Quyền lợi</label>
                        <textarea id="new-r-benefits" rows="2" placeholder="Chứng nhận, cộng điểm rèn luyện, kỹ năng..."
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Hạn nộp hồ sơ *</label>
                        <input type="date" id="new-r-deadline" required
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Link Google Form ứng tuyển</label>
                        <input type="url" id="new-r-form" placeholder="https://forms.google.com/..."
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                    </div>
                </div>

                <button type="submit" 
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all text-sm shadow-lg shadow-primary-500/25">
                    📋 Đăng bài tuyển dụng
                </button>
                <p class="text-xs text-gray-400 text-center">* Bài đăng từ CLB sẽ được Quản trị viên duyệt trước khi hiển thị rộng rãi</p>
            </form>
        `;
        CampusHub.Utils.openModal('Đăng tin tuyển dụng mới', html);
    }

    async function onPosterFileChange(event) {
        const files = Array.from(event.target.files || []);
        await processPosterFiles(files);
        event.target.value = '';
    }

    async function onPosterDrop(event) {
        const files = Array.from(event.dataTransfer?.files || []).filter(f => f.type.startsWith('image/'));
        await processPosterFiles(files);
    }

    async function processPosterFiles(files) {
        if (!files.length) return;
        const remaining = MAX_POSTER_IMAGES - posterImages.length;
        if (remaining <= 0) {
            CampusHub.Utils.showToast(`Chỉ được đăng tối đa ${MAX_POSTER_IMAGES} ảnh poster!`, 'warning');
            return;
        }
        const toProcess = files.slice(0, remaining);
        if (files.length > remaining) {
            CampusHub.Utils.showToast(`Đã chọn ${files.length} ảnh nhưng chỉ thêm ${remaining} ảnh để đạt tối đa ${MAX_POSTER_IMAGES} ảnh.`, 'info');
        }
        let added = 0;
        for (const file of toProcess) {
            try {
                const dataUrl = await CampusHub.Utils.fileToDataURL(file);
                posterImages.push(dataUrl);
                added++;
            } catch (err) {
                CampusHub.Utils.showToast(`${file.name}: ${err.message}`, 'error');
            }
        }
        if (added > 0) {
            refreshPosterPreviewGrid();
            CampusHub.Utils.showToast(`Đã thêm ${added} ảnh poster!`, 'success');
        }
    }

    function addPosterByUrl() {
        const input = document.getElementById('new-r-poster-url');
        const trimmed = (input?.value || '').trim();
        if (!trimmed) return;
        if (!(trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:image/'))) {
            CampusHub.Utils.showToast('Đường dẫn ảnh không hợp lệ (cần bắt đầu bằng http/https)!', 'warning');
            return;
        }
        if (posterImages.length >= MAX_POSTER_IMAGES) {
            CampusHub.Utils.showToast(`Chỉ được đăng tối đa ${MAX_POSTER_IMAGES} ảnh poster!`, 'warning');
            return;
        }
        posterImages.push(trimmed);
        input.value = '';
        refreshPosterPreviewGrid();
    }

    function removePosterImage(index) {
        posterImages.splice(index, 1);
        refreshPosterPreviewGrid();
    }

    function refreshPosterPreviewGrid() {
        const grid = document.getElementById('poster-preview-grid');
        const badge = document.getElementById('poster-count-badge');
        if (badge) badge.textContent = `${posterImages.length} / ${MAX_POSTER_IMAGES} ảnh`;
        if (!grid) return;
        grid.innerHTML = posterImages.map((src, idx) => `
            <div class="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50 aspect-video group">
                <img src="${src}" alt="Poster ${idx + 1}" class="w-full h-full object-cover">
                <button type="button" onclick="CampusHub.Recruitment.removePosterImage(${idx})"
                    class="absolute top-1.5 right-1.5 bg-red-600 text-white rounded-full w-6 h-6 text-xs flex items-center justify-center hover:bg-red-700 shadow transition" title="Xóa ảnh">
                    ✕
                </button>
                <span class="absolute bottom-1 left-1.5 px-1.5 py-0.5 bg-black/60 text-white text-[10px] rounded">#${idx + 1}</span>
            </div>
        `).join('');
    }

    function onPosterUrlChange(url) {
        const input = document.getElementById('new-r-poster-url');
        if (input && url) input.value = url;
        addPosterByUrl();
    }

    function clearPosterPreview() {
        posterImages = [];
        currentPosterDataUrl = null;
        const fileInput = document.getElementById('new-r-poster-file');
        const urlInput = document.getElementById('new-r-poster-url');
        if (fileInput) fileInput.value = '';
        if (urlInput) urlInput.value = '';
        refreshPosterPreviewGrid();
    }

    function create() {
        const title = document.getElementById('new-r-title').value.trim();
        const clubSelect = document.getElementById('new-r-club');
        const clubId = clubSelect.value;
        const clubName = clubSelect.options[clubSelect.selectedIndex].getAttribute('data-name');
        const category = document.getElementById('new-r-category').value;
        const positionsRaw = document.getElementById('new-r-positions').value.trim();
        const description = document.getElementById('new-r-desc').value.trim();
        const requirements = document.getElementById('new-r-req').value.trim();
        const benefits = document.getElementById('new-r-benefits').value.trim();
        const deadline = document.getElementById('new-r-deadline').value;
        const formLink = document.getElementById('new-r-form').value.trim();

        if (!title || !positionsRaw || !description || !deadline) {
            CampusHub.Utils.showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'warning');
            return;
        }

        // Check content moderation
        const contentCheck = CampusHub.Data.checkContent(title + ' ' + description);
        if (!contentCheck.clean) {
            CampusHub.Utils.showToast(`Nội dung chứa từ ngữ không phù hợp: ${contentCheck.flaggedWords.join(', ')}`, 'error');
            return;
        }

        // Parse positions
        const positions = positionsRaw.split('\n').filter(Boolean).map(line => {
            const parts = line.split('-').map(s => s.trim());
            return { name: parts[0] || line.trim(), count: parseInt(parts[1]) || 1 };
        });

        const images = [...posterImages];
        const image = images[0] || currentPosterDataUrl || null;
        const user = CampusHub.Data.getCurrentUser();

        CampusHub.Data.createRecruitment({
            title, clubId, clubName, category, positions,
            description, requirements, benefits, deadline, formLink,
            image, images, authorId: user.id
        });

        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast(
            user.role === 'admin' ? 'Đã đăng bài tuyển dụng thành công!' : 'Đã gửi bài! Vui lòng chờ Quản trị viên duyệt.',
            'success'
        );
        render();
    }

    return { 
        render, showDetail, showCreateForm, create, filterCategory, filterPosition, 
        onSearch, toggleStatus, onPosterFileChange, onPosterDrop, addPosterByUrl, removePosterImage,
        onPosterUrlChange, clearPosterPreview 
    };
})();
