/**
 * CampusHub Dashboard Module
 * Displays stats, top announcements, latest recruitments with flyers, and hot discussions with photos
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Dashboard = (() => {
    function render() {
        const user = CampusHub.Data.getCurrentUser();
        const stats = CampusHub.Data.getStats();
        const announcements = CampusHub.Data.getAnnouncements();
        const recruitments = CampusHub.Data.getRecruitments({ status: 'open', approved: true }).slice(0, 3);
        const events = CampusHub.Data.getEvents().filter(e => new Date(e.date) >= new Date()).slice(0, 4);
        const forumPosts = CampusHub.Data.getForumPosts().slice(0, 3);

        const html = `
            <!-- Welcome Banner -->
            <div class="bg-gradient-to-r from-primary-600 via-primary-700 to-primary-800 rounded-2xl p-6 lg:p-8 text-white mb-6 relative overflow-hidden shadow-lg shadow-primary-500/15">
                <div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 pointer-events-none"></div>
                <div class="absolute bottom-0 left-1/2 w-48 h-48 bg-white/5 rounded-full -mb-24 pointer-events-none"></div>
                <div class="relative z-10">
                    <h1 class="text-2xl lg:text-3xl font-extrabold mb-2 tracking-tight">Xin chào, ${user.name}! 👋</h1>
                    <p class="text-primary-100 text-sm lg:text-base">Chào mừng bạn đến với CampusHub - Nền tảng kết nối hoạt động và diễn đàn trường học.</p>
                    <div class="flex flex-wrap gap-3 mt-4">
                        <button onclick="CampusHub.App.navigate('forum')" class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-semibold transition backdrop-blur flex items-center gap-1.5">
                            📢 Xem thông điệp trường
                        </button>
                        <button onclick="CampusHub.App.navigate('recruitment')" class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-semibold transition backdrop-blur flex items-center gap-1.5">
                            📋 Sàn tuyển dụng CLB
                        </button>
                        <button onclick="CampusHub.App.navigate('events')" class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-semibold transition backdrop-blur flex items-center gap-1.5">
                            📅 Lịch hoạt động
                        </button>
                    </div>
                </div>
            </div>

            <!-- Big Announcement Hero (Thông điệp lớn toàn trường) -->
            ${announcements.length > 0 ? `
            <div class="mb-6">
                ${(() => {
                    const topAnn = announcements[0];
                    const isUrgent = topAnn.type === 'urgent';
                    const isCelebration = topAnn.type === 'celebration';
                    const bgClass = isUrgent ? 'announcement-urgent' : isCelebration ? 'announcement-celebration' : 'announcement-card';
                    return `
                    <div class="${bgClass} p-6 rounded-2xl text-white relative overflow-hidden shadow-xl">
                        <div class="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                            <div class="flex-1">
                                <div class="flex items-center gap-2 mb-2">
                                    <span class="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur border border-white/20 announcement-badge-glow">
                                        ${topAnn.badgeText || '📢 THÔNG ĐIỆP TOÀN TRƯỜNG'}
                                    </span>
                                    <span class="text-xs text-white/70">${CampusHub.Utils.formatRelativeTime(topAnn.createdAt)}</span>
                                </div>
                                <h2 class="text-xl font-bold mb-1 leading-snug">${topAnn.title}</h2>
                                <p class="text-sm text-white/90 line-clamp-2 mb-3 leading-relaxed">${topAnn.content}</p>
                                <div class="flex items-center gap-4 text-xs text-white/80">
                                    <span>🏛️ ${topAnn.author}</span>
                                    <button onclick="CampusHub.App.navigate('forum')" class="text-amber-300 font-bold hover:underline">
                                        Xem diễn đàn & thảo luận →
                                    </button>
                                </div>
                            </div>
                            ${topAnn.image ? `
                            <div class="w-full md:w-48 h-32 rounded-xl overflow-hidden shadow-lg border border-white/20 flex-shrink-0 cursor-pointer" onclick="CampusHub.Utils.openImageLightbox('${topAnn.image}', '${topAnn.title}')">
                                <img src="${topAnn.image}" alt="${topAnn.title}" class="w-full h-full object-cover post-img-zoom">
                            </div>
                            ` : ''}
                        </div>
                    </div>
                    `;
                })()}
            </div>
            ` : ''}

            <!-- Stats Cards -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100 shadow-sm">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl stat-gradient-blue flex items-center justify-center text-white text-lg">📋</div>
                        <span class="text-2xl font-bold text-gray-900">${stats.openRecruitments}</span>
                    </div>
                    <p class="text-sm text-gray-500 font-medium">Tin tuyển dụng đang mở</p>
                </div>
                <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100 shadow-sm">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl stat-gradient-green flex items-center justify-center text-white text-lg">📅</div>
                        <span class="text-2xl font-bold text-gray-900">${stats.upcomingEvents}</span>
                    </div>
                    <p class="text-sm text-gray-500 font-medium">Sự kiện sắp diễn ra</p>
                </div>
                <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100 shadow-sm">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl stat-gradient-orange flex items-center justify-center text-white text-lg">🏫</div>
                        <span class="text-2xl font-bold text-gray-900">${stats.totalClubs}</span>
                    </div>
                    <p class="text-sm text-gray-500 font-medium">CLB & Dự án ngoại khóa</p>
                </div>
                <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100 shadow-sm">
                    <div class="flex items-center justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl stat-gradient-purple flex items-center justify-center text-white text-lg">💬</div>
                        <span class="text-2xl font-bold text-gray-900">${stats.totalForumPosts}</span>
                    </div>
                    <p class="text-sm text-gray-500 font-medium">Chủ đề thảo luận</p>
                </div>
            </div>

            <div class="grid lg:grid-cols-3 gap-6">
                <!-- Left Column: Recruitments & Forum -->
                <div class="lg:col-span-2 space-y-6">
                    <!-- Latest Recruitments -->
                    <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                        <div class="p-5 border-b border-gray-100 flex justify-between items-center">
                            <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <span>📋</span> Tuyển dụng mới nhất
                            </h2>
                            <button onclick="CampusHub.App.navigate('recruitment')" class="text-sm text-primary-600 hover:underline font-semibold">Xem tất cả sàn tuyển →</button>
                        </div>
                        <div class="divide-y divide-gray-50">
                            ${recruitments.map(r => {
                                const dl = CampusHub.Utils.deadlineInfo(r.deadline);
                                return `
                                <div class="p-5 hover:bg-gray-50 transition cursor-pointer" onclick="CampusHub.Recruitment.showDetail('${r.id}')">
                                    <div class="flex items-start gap-4">
                                        ${r.image ? `
                                        <div class="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100 border border-gray-200">
                                            <img src="${r.image}" alt="${r.title}" class="w-full h-full object-cover">
                                        </div>
                                        ` : `
                                        <div class="w-16 h-16 rounded-xl bg-primary-50 flex items-center justify-center text-2xl flex-shrink-0">
                                            ${r.category === 'art' ? '🎨' : r.category === 'sports' ? '⚽' : r.category === 'academic' ? '📚' : '💚'}
                                        </div>
                                        `}
                                        <div class="flex-1 min-w-0">
                                            <div class="flex items-center gap-2 mb-1">
                                                <span class="text-xs text-gray-500 font-medium">${r.clubName}</span>
                                                ${CampusHub.Utils.getCategoryBadge(r.category)}
                                            </div>
                                            <h3 class="font-bold text-gray-900 text-sm truncate">${r.title}</h3>
                                            <div class="flex items-center gap-3 mt-2">
                                                ${CampusHub.Utils.statusBadge(r.status)}
                                                <span class="text-xs ${dl.color} font-medium">${dl.urgent ? '🔥 ' : ''}${dl.text}</span>
                                                <span class="text-xs text-gray-400">👥 ${r.positions.reduce((s, p) => s + p.count, 0)} người</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <!-- Latest Forum Posts -->
                    <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                        <div class="p-5 border-b border-gray-100 flex justify-between items-center">
                            <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <span>💬</span> Thảo luận & Thông điệp học đường
                            </h2>
                            <button onclick="CampusHub.App.navigate('forum')" class="text-sm text-primary-600 hover:underline font-semibold">Xem diễn đàn →</button>
                        </div>
                        <div class="divide-y divide-gray-50">
                            ${forumPosts.map(f => {
                                const author = f.isAnonymous ? null : CampusHub.Data.getUserById(f.authorId);
                                return `
                                <div class="p-5 hover:bg-gray-50 transition cursor-pointer" onclick="CampusHub.Forum.showDetail('${f.id}')">
                                    <div class="flex items-start gap-3">
                                        ${f.isAnonymous 
                                            ? '<div class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm flex-shrink-0">🎭</div>'
                                            : CampusHub.Utils.avatarHTML(author?.name || '?', 'w-10 h-10', 'text-xs')
                                        }
                                        <div class="flex-1 min-w-0">
                                            <div class="flex items-center gap-2 mb-0.5">
                                                <span class="text-xs font-semibold text-gray-700">${f.isAnonymous ? 'Ẩn danh' : (author?.name || 'Người dùng')}</span>
                                                ${f.isAnnouncement ? '<span class="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">📢 Thông điệp lớn</span>' : ''}
                                                ${f.image ? '<span class="text-xs text-gray-400" title="Có hình ảnh đính kèm">📷</span>' : ''}
                                            </div>
                                            <h3 class="font-bold text-gray-900 text-sm hover:text-primary-600 transition truncate">${f.title}</h3>
                                            <div class="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                                                <span>❤️ ${f.likes.length} thích</span>
                                                <span>💬 ${f.comments.length} bình luận</span>
                                                <span>${CampusHub.Utils.formatRelativeTime(f.createdAt)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <!-- Right Column: Events & Quick Actions -->
                <div class="space-y-6">
                    <!-- Upcoming Events -->
                    <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                        <div class="p-5 border-b border-gray-100 flex justify-between items-center">
                            <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <span>📅</span> Sắp diễn ra
                            </h2>
                            <button onclick="CampusHub.App.navigate('events')" class="text-sm text-primary-600 hover:underline font-semibold">Xem lịch →</button>
                        </div>
                        <div class="p-4 space-y-3">
                            ${events.map(e => {
                                const days = CampusHub.Utils.daysUntil(e.date);
                                return `
                                <div class="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition cursor-pointer" onclick="CampusHub.Events.showDetail('${e.id}')">
                                    <div class="text-center flex-shrink-0 w-12 bg-gray-50 p-2 rounded-xl border border-gray-100">
                                        <div class="text-xs font-bold text-primary-600 uppercase">${new Date(e.date).toLocaleDateString('vi-VN', {month:'short'})}</div>
                                        <div class="text-xl font-extrabold text-gray-900">${new Date(e.date).getDate()}</div>
                                    </div>
                                    <div class="flex-1 min-w-0">
                                        <h4 class="text-sm font-semibold text-gray-800 truncate">${e.title}</h4>
                                        <p class="text-xs text-gray-500 mt-0.5">📍 ${e.location}</p>
                                        <p class="text-xs text-gray-500">🕐 ${e.time}${e.endTime ? ' - ' + e.endTime : ''}</p>
                                        ${days >= 0 && days <= 3 ? `<span class="inline-block mt-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">🔥 ${days === 0 ? 'Hôm nay!' : 'Còn ' + days + ' ngày'}</span>` : ''}
                                    </div>
                                </div>
                                `;
                            }).join('')}
                            ${events.length === 0 ? '<p class="text-center text-sm text-gray-400 py-4">Không có sự kiện sắp tới</p>' : ''}
                        </div>
                    </div>

                    <!-- My Registered Events -->
                    <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                        <div class="p-5 border-b border-gray-100">
                            <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <span>⭐</span> Sự kiện đã đăng ký
                            </h2>
                        </div>
                        <div class="p-4">
                            ${(() => {
                                const myEvents = CampusHub.Data.getRegisteredEvents().filter(e => new Date(e.date) >= new Date());
                                if (myEvents.length === 0) return '<p class="text-center text-sm text-gray-400 py-4">Bạn chưa đăng ký sự kiện nào</p>';
                                return myEvents.map(e => `
                                    <div class="flex items-center gap-2 py-2 border-b border-gray-50 last:border-0 cursor-pointer hover:text-primary-600" onclick="CampusHub.Events.showDetail('${e.id}')">
                                        <span class="text-green-500">✅</span>
                                        <span class="text-sm text-gray-700 font-medium truncate">${e.title}</span>
                                        <span class="text-xs text-gray-400 ml-auto whitespace-nowrap">${CampusHub.Utils.formatDate(e.date)}</span>
                                    </div>
                                `).join('');
                            })()}
                        </div>
                    </div>

                    <!-- Quick Actions -->
                    ${user.role !== 'student' ? `
                    <div class="bg-gradient-to-br from-primary-50 to-purple-50 rounded-2xl p-5 border border-primary-100 shadow-sm">
                        <h3 class="font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <span>⚡</span> Thao tác nhanh cho Ban điều hành
                        </h3>
                        <div class="space-y-2">
                            <button onclick="CampusHub.Forum.showCreateForm(true)" class="w-full text-left px-4 py-2.5 bg-white rounded-xl text-sm font-semibold text-amber-700 hover:bg-amber-50 transition border border-amber-200 flex items-center gap-2">
                                📢 Phát thông điệp lớn toàn trường
                            </button>
                            <button onclick="CampusHub.Recruitment.showCreateForm()" class="w-full text-left px-4 py-2.5 bg-white rounded-xl text-sm font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition border border-gray-100">
                                ➕ Đăng tin tuyển dụng CLB
                            </button>
                            <button onclick="CampusHub.Events.showCreateForm()" class="w-full text-left px-4 py-2.5 bg-white rounded-xl text-sm font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition border border-gray-100">
                                ➕ Tạo sự kiện mới
                            </button>
                        </div>
                    </div>
                    ` : ''}
                </div>
            </div>
        `;

        document.getElementById('main-content').innerHTML = html;
    }

    return { render };
})();
