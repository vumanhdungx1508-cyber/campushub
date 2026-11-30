/**
 * CampusHub Events & Calendar Module
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Events = (() => {
    let currentMonth = new Date().getMonth();
    let currentYear = new Date().getFullYear();

    function render() {
        const user = CampusHub.Data.getCurrentUser();
        const canCreate = user.role === 'club_leader' || user.role === 'admin';

        const html = `
            <!-- Header -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 class="text-2xl font-bold text-gray-900">📅 Bảng tin Sự kiện & Lịch hoạt động</h1>
                    <p class="text-gray-500 text-sm mt-1">Tổng hợp lịch các sự kiện và hoạt động trong trường</p>
                </div>
                ${canCreate ? `
                <button onclick="CampusHub.Events.showCreateForm()" 
                    class="px-5 py-2.5 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all transform hover:scale-[1.02] shadow-lg shadow-primary-500/25 text-sm flex items-center gap-2">
                    ➕ Tạo sự kiện mới
                </button>` : ''}
            </div>

            <div class="grid lg:grid-cols-3 gap-6">
                <!-- Calendar -->
                <div class="lg:col-span-2">
                    <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                        <!-- Calendar Header -->
                        <div class="p-5 border-b border-gray-100 flex items-center justify-between">
                            <button onclick="CampusHub.Events.prevMonth()" class="p-2 hover:bg-gray-100 rounded-xl transition">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
                            </button>
                            <h2 class="text-lg font-bold text-gray-900">${getMonthName(currentMonth)} ${currentYear}</h2>
                            <button onclick="CampusHub.Events.nextMonth()" class="p-2 hover:bg-gray-100 rounded-xl transition">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
                            </button>
                        </div>

                        <!-- Calendar Grid -->
                        <div class="p-4">
                            <!-- Day Headers -->
                            <div class="grid grid-cols-7 gap-px mb-1">
                                ${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => `
                                    <div class="text-center text-xs font-semibold text-gray-500 py-2">${d}</div>
                                `).join('')}
                            </div>
                            <!-- Calendar Cells -->
                            <div class="calendar-grid">
                                ${renderCalendarCells()}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Upcoming Events List -->
                <div class="space-y-4">
                    <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                        <div class="p-5 border-b border-gray-100">
                            <h2 class="text-lg font-bold text-gray-900">📌 Sự kiện sắp tới</h2>
                        </div>
                        <div class="p-4 space-y-3 max-h-[500px] overflow-y-auto">
                            ${renderUpcomingEvents()}
                        </div>
                    </div>

                    <!-- Legend -->
                    <div class="bg-white rounded-2xl border border-gray-100 p-4">
                        <h3 class="text-sm font-bold text-gray-700 mb-3">Chú thích</h3>
                        <div class="space-y-2">
                            <div class="flex items-center gap-2 text-xs">
                                <span class="w-3 h-3 rounded bg-emerald-200"></span> Thể thao
                            </div>
                            <div class="flex items-center gap-2 text-xs">
                                <span class="w-3 h-3 rounded bg-blue-200"></span> Học thuật
                            </div>
                            <div class="flex items-center gap-2 text-xs">
                                <span class="w-3 h-3 rounded bg-purple-200"></span> Văn hóa
                            </div>
                            <div class="flex items-center gap-2 text-xs">
                                <span class="w-3 h-3 rounded bg-rose-200"></span> Tình nguyện
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('main-content').innerHTML = html;
    }

    function getMonthName(m) {
        return ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
                'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'][m];
    }

    function renderCalendarCells() {
        const firstDay = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();
        const events = CampusHub.Data.getEvents(currentMonth, currentYear);
        
        const today = new Date();
        const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;
        const todayDate = today.getDate();

        let cells = '';

        // Previous month days
        for (let i = firstDay - 1; i >= 0; i--) {
            cells += `<div class="calendar-cell other-month"><span class="day-number">${daysInPrevMonth - i}</span></div>`;
        }

        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const isToday = isCurrentMonth && day === todayDate;
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayEvents = events.filter(e => e.date === dateStr);

            cells += `
                <div class="calendar-cell ${isToday ? 'today' : ''}">
                    <span class="day-number ${isToday ? '' : ''}">${isToday ? `<span class="inline-flex items-center justify-center w-6 h-6 bg-primary-600 text-white rounded-full text-xs font-bold">${day}</span>` : day}</span>
                    ${dayEvents.map(e => {
                        const color = CampusHub.Utils.getEventColor(e.category);
                        return `<div class="calendar-event-dot ${color.bg} ${color.text}" onclick="event.stopPropagation(); CampusHub.Events.showDetail('${e.id}')" title="${e.title}">${e.title}</div>`;
                    }).join('')}
                </div>
            `;
        }

        // Next month days (fill remaining)
        const totalCells = firstDay + daysInMonth;
        const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
        for (let i = 1; i <= remaining; i++) {
            cells += `<div class="calendar-cell other-month"><span class="day-number">${i}</span></div>`;
        }

        return cells;
    }

    function renderUpcomingEvents() {
        const events = CampusHub.Data.getEvents().filter(e => new Date(e.date) >= new Date());
        
        if (events.length === 0) {
            return '<p class="text-center text-sm text-gray-400 py-4">Không có sự kiện sắp tới</p>';
        }

        return events.map(e => {
            const days = CampusHub.Utils.daysUntil(e.date);
            const isRegistered = CampusHub.Data.isRegisteredForEvent(e.id);
            const color = CampusHub.Utils.getEventColor(e.category);

            return `
                <div class="p-4 rounded-xl border ${isRegistered ? 'border-primary-200 bg-primary-50/30' : 'border-gray-100'} hover:shadow-md transition cursor-pointer" onclick="CampusHub.Events.showDetail('${e.id}')">
                    <div class="flex items-start gap-3">
                        <div class="text-center flex-shrink-0 w-12">
                            <div class="text-xs font-bold text-primary-600 uppercase">${new Date(e.date).toLocaleDateString('vi-VN', {month:'short'})}</div>
                            <div class="text-2xl font-bold text-gray-900">${new Date(e.date).getDate()}</div>
                            <div class="text-[10px] text-gray-400">${['CN','T2','T3','T4','T5','T6','T7'][new Date(e.date).getDay()]}</div>
                        </div>
                        <div class="flex-1 min-w-0">
                            <h4 class="text-sm font-semibold text-gray-800 leading-tight">${e.title}</h4>
                            <p class="text-xs text-gray-500 mt-1">📍 ${e.location}</p>
                            <p class="text-xs text-gray-500">🕐 ${e.time} - ${e.endTime}</p>
                            <div class="flex items-center gap-2 mt-2">
                                <span class="text-xs ${color.bg} ${color.text} px-2 py-0.5 rounded-full font-medium">${CampusHub.Utils.getCategoryLabel(e.category)}</span>
                                <span class="text-xs text-gray-400">👥 ${e.registeredUsers.length}</span>
                                ${days <= 3 && days >= 0 ? `<span class="text-xs font-bold text-orange-500">🔥 ${days === 0 ? 'Hôm nay!' : 'Còn ' + days + ' ngày'}</span>` : ''}
                            </div>
                            ${isRegistered ? '<span class="inline-block mt-1 text-[10px] font-bold text-primary-600 bg-primary-100 px-2 py-0.5 rounded-full">✅ Đã đăng ký</span>' : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function showDetail(id) {
        const e = CampusHub.Data.getEventById(id);
        if (!e) return;
        const isRegistered = CampusHub.Data.isRegisteredForEvent(id);
        const isPast = new Date(e.date) < new Date();
        const color = CampusHub.Utils.getEventColor(e.category);

        const html = `
            <div class="space-y-5">
                <!-- Event Banner -->
                ${e.image ? `
                <div class="rounded-2xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer" onclick="CampusHub.Utils.openImageLightbox('${e.image}', '${e.title}')">
                    <img src="${e.image}" alt="${e.title}" class="w-full max-h-60 object-cover post-img-zoom">
                    <div class="absolute bottom-2 right-2 px-3 py-1 bg-black/60 text-white rounded-lg text-xs backdrop-blur">
                        🔍 Phóng to ảnh sự kiện
                    </div>
                </div>
                ` : `
                <div class="bg-gradient-to-r from-primary-50 to-purple-50 rounded-xl p-6 text-center">
                    <div class="text-4xl mb-2">${e.category === 'sports' ? '🏆' : e.category === 'academic' ? '📚' : e.category === 'volunteer' ? '💚' : '🎉'}</div>
                    <span class="${color.bg} ${color.text} px-3 py-1 rounded-full text-xs font-bold">${CampusHub.Utils.getCategoryLabel(e.category)}</span>
                </div>
                `}

                <!-- Details -->
                <div class="grid grid-cols-2 gap-4">
                    <div class="bg-gray-50 rounded-xl p-4">
                        <p class="text-xs text-gray-500 mb-1">📅 Ngày</p>
                        <p class="font-semibold text-gray-800">${CampusHub.Utils.formatDate(e.date)}</p>
                    </div>
                    <div class="bg-gray-50 rounded-xl p-4">
                        <p class="text-xs text-gray-500 mb-1">🕐 Thời gian</p>
                        <p class="font-semibold text-gray-800">${e.time} - ${e.endTime}</p>
                    </div>
                    <div class="bg-gray-50 rounded-xl p-4">
                        <p class="text-xs text-gray-500 mb-1">📍 Địa điểm</p>
                        <p class="font-semibold text-gray-800">${e.location}</p>
                    </div>
                    <div class="bg-gray-50 rounded-xl p-4">
                        <p class="text-xs text-gray-500 mb-1">🏫 Tổ chức</p>
                        <p class="font-semibold text-gray-800">${e.organizer}</p>
                    </div>
                </div>

                <div>
                    <h4 class="font-semibold text-gray-800 mb-2">Chi tiết</h4>
                    <p class="text-sm text-gray-600 leading-relaxed">${CampusHub.Utils.nl2br(e.description)}</p>
                </div>

                <div class="flex items-center gap-2 text-sm text-gray-500">
                    <span>👥 ${e.registeredUsers.length} người đã đăng ký</span>
                </div>

                <!-- Register Button -->
                ${!isPast ? `
                <button onclick="CampusHub.Events.toggleRegister('${e.id}')" id="event-reg-btn"
                    class="w-full py-3 ${isRegistered 
                        ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' 
                        : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-500/25'} 
                    rounded-xl font-semibold text-sm transition-all transform hover:scale-[1.02]">
                    ${isRegistered ? '❌ Hủy đăng ký' : '✅ Đăng ký tham gia 1-Click'}
                </button>
                ` : '<p class="text-center text-sm text-gray-400 bg-gray-50 rounded-xl py-3">Sự kiện đã kết thúc</p>'}
            </div>
        `;

        CampusHub.Utils.openModal(e.title, html);
    }

    function toggleRegister(id) {
        const registered = CampusHub.Data.toggleEventRegistration(id);
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast(
            registered ? '✅ Đã đăng ký sự kiện! Bạn sẽ nhận thông báo nhắc nhở.' : '❌ Đã hủy đăng ký sự kiện.',
            registered ? 'success' : 'info'
        );
        if (registered) {
            CampusHub.Data.addNotification({
                message: `Bạn đã đăng ký tham gia sự kiện "${CampusHub.Data.getEventById(id).title}"`,
                type: 'event',
                link: id
            });
        }
        render();
    }

    function prevMonth() {
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        render();
    }

    function nextMonth() {
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        render();
    }

    function showCreateForm() {
        const html = `
            <form onsubmit="event.preventDefault(); CampusHub.Events.create();" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Tên sự kiện *</label>
                    <input type="text" id="new-e-title" required placeholder="VD: Hội thao Mùa Đông 2026"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>
                <div class="grid grid-cols-3 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Ngày *</label>
                        <input type="date" id="new-e-date" required
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Bắt đầu *</label>
                        <input type="time" id="new-e-time" required
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Kết thúc</label>
                        <input type="time" id="new-e-endtime"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Địa điểm *</label>
                        <input type="text" id="new-e-location" required placeholder="VD: Hội trường lớn"
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Thể loại *</label>
                        <select id="new-e-category" required
                            class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                            <option value="sports">⚽ Thể thao</option>
                            <option value="academic">📚 Học thuật</option>
                            <option value="culture">🎭 Văn hóa</option>
                            <option value="volunteer">💚 Tình nguyện</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Đơn vị tổ chức *</label>
                    <input type="text" id="new-e-organizer" required placeholder="VD: BCH Đoàn trường"
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Mô tả chi tiết *</label>
                    <textarea id="new-e-desc" rows="3" required placeholder="Mô tả sự kiện..."
                        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"></textarea>
                </div>
                <button type="submit" 
                    class="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-all text-sm shadow-lg shadow-primary-500/25">
                    📅 Tạo sự kiện
                </button>
            </form>
        `;
        CampusHub.Utils.openModal('Tạo sự kiện mới', html);
    }

    function create() {
        const title = document.getElementById('new-e-title').value.trim();
        const date = document.getElementById('new-e-date').value;
        const time = document.getElementById('new-e-time').value;
        const endTime = document.getElementById('new-e-endtime').value || time;
        const location = document.getElementById('new-e-location').value.trim();
        const category = document.getElementById('new-e-category').value;
        const organizer = document.getElementById('new-e-organizer').value.trim();
        const description = document.getElementById('new-e-desc').value.trim();

        if (!title || !date || !time || !location || !description) {
            CampusHub.Utils.showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'warning');
            return;
        }

        CampusHub.Data.createEvent({ title, date, time, endTime, location, category, organizer, description });
        CampusHub.Utils.closeModal();
        CampusHub.Utils.showToast('Đã tạo sự kiện mới!', 'success');
        render();
    }

    return { render, showDetail, toggleRegister, prevMonth, nextMonth, showCreateForm, create };
})();
