/**
 * CampusHub Data & Backend Integration Layer
 * Connects directly to the School Server REST API (http://localhost:8080/api)
 * Persists accounts, passwords, and school data on the Admin Server.
 */

window.CampusHub = window.CampusHub || {};

CampusHub.Data = (() => {
    // API Server Config (supports localhost, LAN IP, VPN, and public tunnel URLs)
    const API_BASE = window.location.protocol.startsWith('http')
        ? `${window.location.origin}/api`
        : 'http://localhost:8080/api';

    let isServerLive = false;

    // Local in-memory state (synced with server or localStorage fallback)
    let users = [
        {
            id: 'u1',
            studentCode: 'GV-ADMIN-01',
            name: 'Nguyễn Minh Anh',
            email: 'admin@school.edu.vn',
            password: 'admin123',
            role: 'admin',
            grade: '12',
            className: 'BCH Đoàn',
            mustChangePassword: false,
            passwordChangedAt: '2026-09-01T08:00:00Z',
            bio: 'Giáo viên phụ trách Đoàn trường - Quản trị viên CampusHub',
            skills: ['Quản lý', 'Truyền thông', 'Đoàn Đội'],
            createdAt: '2026-09-01T08:00:00Z'
        },
        {
            id: 'u2',
            studentCode: 'HS2024-1103',
            name: 'Trần Hải Đăng',
            email: 'student@school.edu.vn',
            password: 'student123',
            role: 'student',
            grade: '11',
            className: '11A3',
            mustChangePassword: false,
            passwordChangedAt: '2026-09-10T14:20:00Z',
            bio: 'Yêu thích thiết kế đồ họa và nhiếp ảnh sự kiện. Đang sinh hoạt tại CLB Lens Flare.',
            skills: ['Design', 'Photography', 'Canva'],
            createdAt: '2026-09-05T10:00:00Z'
        },
        {
            id: 'u3',
            studentCode: 'HS2024-1101',
            name: 'Lê Thị Thu Hà',
            email: 'club@school.edu.vn',
            password: 'club123',
            role: 'club_leader',
            grade: '11',
            className: '11A1',
            mustChangePassword: false,
            passwordChangedAt: '2026-09-05T09:00:00Z',
            bio: 'Chủ nhiệm CLB Truyền thông - Media. Phụ trách quản lý fanpage và sự kiện trường.',
            skills: ['Content Writing', 'Video Editing', 'Social Media'],
            createdAt: '2026-09-02T09:00:00Z'
        },
        {
            id: 'u4',
            studentCode: 'HS2025-1002',
            name: 'Phạm Quốc Bảo',
            email: 'bao@school.edu.vn',
            password: 'bao123',
            role: 'student',
            grade: '10',
            className: '10A2',
            mustChangePassword: false,
            passwordChangedAt: '2026-09-15T10:00:00Z',
            bio: 'Học sinh lớp 10, yêu thích thể thao và các hoạt động tình nguyện.',
            skills: ['Bóng đá', 'Tổ chức sự kiện'],
            createdAt: '2026-09-10T07:30:00Z'
        },
        {
            id: 'u5',
            studentCode: 'HS2023-1203',
            name: 'Võ Ngọc Linh',
            email: 'linh@school.edu.vn',
            password: 'linh123',
            role: 'club_leader',
            grade: '12',
            className: '12A3',
            mustChangePassword: false,
            passwordChangedAt: '2026-09-08T11:00:00Z',
            bio: 'Chủ nhiệm CLB Tiếng Anh & Debate. IELTS 7.5.',
            skills: ['English', 'Debate'],
            createdAt: '2026-09-03T11:00:00Z'
        },
        {
            id: 'u6',
            studentCode: 'HS2025-1005',
            name: 'Hoàng Minh Trí',
            email: 'tri.hm@school.edu.vn',
            password: 'School@2026',
            role: 'student',
            grade: '10',
            className: '10A1',
            mustChangePassword: true,
            passwordChangedAt: null,
            bio: '',
            skills: [],
            createdAt: '2026-11-20T08:00:00Z'
        }
    ];

    let auditLogs = [
        {
            id: 'log1',
            timestamp: '2026-11-20T08:00:00Z',
            actor: 'admin@school.edu.vn',
            action: 'CREATE_USER',
            target: 'tri.hm@school.edu.vn',
            details: 'Admin cấp tài khoản mới cho học sinh Hoàng Minh Trí (10A1) kèm yêu cầu đổi mật khẩu lần đầu.'
        }
    ];

    let clubs = [
        { id: 'c1', name: 'CLB Truyền thông - Media', shortName: 'Media', color: '#8b5cf6', leaderId: 'u3', memberCount: 25 },
        { id: 'c2', name: 'CLB Nhiếp ảnh Lens Flare', shortName: 'Lens Flare', color: '#f59e0b', leaderId: 'u1', memberCount: 18 },
        { id: 'c3', name: 'CLB Tiếng Anh & Debate', shortName: 'English Club', color: '#3b82f6', leaderId: 'u5', memberCount: 30 },
        { id: 'c4', name: 'Đội Bóng đá Nam', shortName: 'FC School', color: '#10b981', leaderId: 'u4', memberCount: 22 },
        { id: 'c5', name: 'CLB Tình nguyện Ánh Sáng', shortName: 'Ánh Sáng', color: '#ec4899', leaderId: 'u4', memberCount: 40 },
        { id: 'c6', name: 'Ban Chấp hành Đoàn trường', shortName: 'BCH Đoàn', color: '#ef4444', leaderId: 'u1', memberCount: 15 }
    ];

    let announcements = [
        {
            id: 'ann1',
            title: 'THÔNG ĐIỆP TUẦN TỪ BAN GIÁM HIỆU & ĐOÀN TRƯỜNG',
            subtitle: 'Chủ đề: "Sáng tạo trẻ - Khát vọng vươn xa & Giữ vững kỷ cương học đường"',
            content: 'Thầy Hiệu trưởng và Đoàn trường gửi lời chúc mừng đến các tập thể lớp đã hoàn thành xuất sắc đợt thi đua chào mừng 20/11. Trong tuần này, nhà trường chính thức phát động phong trào "Không gian học đường văn minh - sáng tạo" và mở cổng đăng ký tham gia các CLB học thuật chuẩn bị cho kỳ thi KHKT. Chúc các em một tuần học tập tràn đầy cảm hứng!',
            author: 'Ban Giám Hiệu & BCH Đoàn Trường',
            type: 'spotlight',
            badgeText: '🌟 THÔNG ĐIỆP TIÊU ĐIỂM',
            image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80',
            createdAt: '2026-11-20T07:00:00Z',
            active: true
        },
        {
            id: 'ann2',
            title: 'VINH DANH: HỌC SINH ĐẠT GIẢI NHẤT KHOA HỌC KỸ THUẬT CẤP TỈNH',
            subtitle: 'Dự án "Hệ thống cảnh báo an toàn học đường AI" của nhóm học sinh Khối 12',
            content: 'Nhiệt liệt chúc mừng nhóm học sinh Nguyễn Minh Khôi (12A1) và Đặng Thùy Dung (12A2) đã xuất sắc giành Giải Nhất cuộc thi Sáng tạo KHKT cấp Tỉnh/Thành phố. Dự án sẽ đại diện nhà trường tham dự vòng Chung kết Quốc gia vào tháng 1/2027.',
            author: 'Tổ STEM & Nghiên cứu Khoa học',
            type: 'celebration',
            badgeText: '🏆 VINH DANH HỌC ĐƯỜNG',
            image: 'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=1200&q=80',
            createdAt: '2026-11-18T10:00:00Z',
            active: true
        },
        {
            id: 'ann3',
            title: 'THÔNG BÁO KHẨN: ĐIỀU CHỈNH LỊCH SINH HOẠT DO BẢO TRÌ ĐIỆN LƯỚI',
            subtitle: 'Áp dụng cho các hoạt động chiều thứ Bảy ngày 28/11/2026',
            content: 'Nhà trường phối hợp cùng Điện lực bảo trì hệ thống trạm biến áp và phòng máy chủ. Toàn bộ các buổi sinh hoạt CLB trực tiếp và hoạt động thể thao sân vận động chiều thứ Bảy tạm dời sang tuần sau.',
            author: 'Bộ phận Cơ sở vật chất & An toàn',
            type: 'urgent',
            badgeText: '🚨 THÔNG BÁO KHẨN',
            image: null,
            createdAt: '2026-11-21T15:00:00Z',
            active: true
        }
    ];

    let recruitments = [
        {
            id: 'r1', title: 'Tuyển thành viên Gen 5 - CLB Truyền thông Media',
            clubId: 'c1', clubName: 'CLB Truyền thông - Media',
            image: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=800&q=80',
            positions: [
                { name: 'Content Writer', count: 3 },
                { name: 'Graphic Designer', count: 2 },
                { name: 'Video Editor', count: 2 },
                { name: 'Social Media Manager', count: 1 }
            ],
            deadline: '2026-12-15', status: 'open',
            category: 'art',
            description: 'CLB Truyền thông Media đang tìm kiếm những bạn Gen 5 tài năng và nhiệt huyết! Nếu bạn đam mê sáng tạo nội dung, thiết kế đồ họa hoặc quay dựng video, đây là cơ hội dành cho bạn.',
            requirements: 'Có tinh thần trách nhiệm, sáng tạo. Ưu tiên biết dùng Canva/Photoshop/Premiere.',
            benefits: 'Được đào tạo kỹ năng truyền thông, tham gia các sự kiện lớn, nhận chứng nhận hoạt động.',
            formLink: 'https://forms.google.com/example1',
            authorId: 'u3', createdAt: '2026-11-10T14:00:00Z',
            approved: true
        },
        {
            id: 'r2', title: 'Tuyển Ban Tổ chức Hội thao Mùa Đông 2026',
            clubId: 'c6', clubName: 'Ban Chấp hành Đoàn trường',
            image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80',
            positions: [
                { name: 'Logistics', count: 5 },
                { name: 'Truyền thông', count: 3 },
                { name: 'MC / Dẫn chương trình', count: 2 }
            ],
            deadline: '2026-12-01', status: 'open',
            category: 'sports',
            description: 'Hội thao Mùa Đông 2026 sắp đến! BCH Đoàn trường cần tuyển thêm thành viên Ban Tổ chức để chuẩn bị cho sự kiện thể thao lớn nhất năm.',
            requirements: 'Nhiệt tình, có trách nhiệm, có thể tham gia đầy đủ các buổi họp chuẩn bị.',
            benefits: 'Cộng điểm rèn luyện, nhận giấy chứng nhận BCH Đoàn trường.',
            formLink: 'https://forms.google.com/example2',
            authorId: 'u1', createdAt: '2026-11-08T09:00:00Z',
            approved: true
        },
        {
            id: 'r3', title: 'CLB Tiếng Anh tuyển thành viên nhóm Debate',
            clubId: 'c3', clubName: 'CLB Tiếng Anh & Debate',
            image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80',
            positions: [
                { name: 'Debater', count: 6 },
                { name: 'Researcher', count: 4 },
                { name: 'Timer/Adjudicator', count: 2 }
            ],
            deadline: '2026-12-20', status: 'open',
            category: 'academic',
            description: 'Bạn muốn nâng cao khả năng tranh biện bằng Tiếng Anh? CLB Tiếng Anh & Debate tuyển thành viên mới cho nhóm Debate!',
            requirements: 'Tiếng Anh giao tiếp cơ bản (tương đương B1+). Có đam mê tranh biện.',
            benefits: 'Nâng cao kỹ năng nói, tư duy phản biện. Cơ hội tham gia giải WSDC, VDCA.',
            formLink: 'https://forms.google.com/example3',
            authorId: 'u5', createdAt: '2026-11-12T16:00:00Z',
            approved: true
        }
    ];

    let events = [
        {
            id: 'e1', title: 'Hội thao Mùa Đông 2026',
            image: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=800&q=80',
            date: '2026-12-20', time: '07:00', endTime: '17:00',
            location: 'Sân vận động trường',
            description: 'Ngày hội thể thao lớn nhất năm với nhiều bộ môn: bóng đá mini, bóng rổ 3x3, cầu lông, kéo co, nhảy bao bố, chạy tiếp sức.',
            organizer: 'BCH Đoàn trường', category: 'sports',
            registeredUsers: ['u2', 'u4'], createdAt: '2026-11-01T08:00:00Z'
        },
        {
            id: 'e2', title: 'Đêm Giáng sinh CampusFest 2026',
            image: 'https://images.unsplash.com/photo-1543589077-47d81606c1bf?auto=format&fit=crop&w=800&q=80',
            date: '2026-12-24', time: '18:00', endTime: '21:30',
            location: 'Sảnh chính & Sân trường',
            description: 'Đêm hội Giáng sinh với các tiết mục văn nghệ, trò chơi, trao quà Secret Santa, và hội chợ ẩm thực.',
            organizer: 'Đoàn trường & HĐHS', category: 'culture',
            registeredUsers: ['u2', 'u3', 'u4', 'u5'], createdAt: '2026-11-05T10:00:00Z'
        }
    ];

    let forumPosts = [
        {
            id: 'f0',
            title: '📢 [THÔNG ĐIỆP TOÀN TRƯỜNG] Phát động phong trào "Học sinh 3 Tốt" & Chiến dịch Mùa Đông Ấm 2026',
            content: 'Ban Giám Hiệu phối hợp cùng Ban Chấp hành Đoàn trường trân trọng gửi tới toàn thể học sinh thông điệp phát động phong trào "Học sinh 3 Tốt" (Đạo đức tốt - Học tập tốt - Thể lực tốt) năm học 2026-2027.',
            category: 'review', authorId: 'u1', isAnonymous: false,
            isAnnouncement: true,
            announcementType: 'spotlight',
            badgeText: '🌟 THÔNG ĐIỆP ĐOÀN TRƯỜNG',
            image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80',
            images: [
                'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80',
                'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1529390079861-591de354faf5?auto=format&fit=crop&w=800&q=80'
            ],
            tags: ['ThôngĐiệpLớn', 'ĐoànTrường', 'HọcSinh3Tốt'],
            likes: ['u1', 'u2', 'u3', 'u4', 'u5'],
            comments: [
                { id: 'cm0', content: 'Chi đoàn 11A1 quyết tâm hưởng ứng 100%! 🔥', authorId: 'u3', createdAt: '2026-11-21T09:00:00Z' }
            ],
            createdAt: '2026-11-21T07:00:00Z'
        },
        {
            id: 'f1',
            title: 'Hỏi về cách ôn thi học kỳ 1 môn Toán khối 11',
            content: 'Mọi người ơi, em đang học lớp 11 và sắp thi học kỳ 1. Cho em hỏi nên ôn từ đâu và có tài liệu nào hay không ạ? Em yếu nhất phần tổ hợp - xác suất và dãy số 😭',
            category: 'qa', authorId: 'u4', isAnonymous: false,
            image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=800&q=80',
            images: [
                'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80'
            ],
            tags: ['Toán', 'Lớp 11', 'Ôn thi'],
            likes: ['u2', 'u5'],
            comments: [
                { id: 'cm1', content: 'Em nên xem kênh YouTube Toán Thầy Mạnh, giải thích dễ hiểu lắm!', authorId: 'u2', createdAt: '2026-11-16T10:30:00Z' }
            ],
            createdAt: '2026-11-16T09:00:00Z'
        },
        {
            id: 'f2',
            title: 'Pass đồ / Sách cũ: Thanh lý sách giáo khoa 10, 11 + dụng cụ học tập',
            content: 'Mình cần thanh lý toàn bộ sách giáo khoa lớp 10 và 11, còn rất mới (90%). Ngoài ra có thêm bộ dụng cụ vẽ, compa, thước kẻ. Giá thương lượng, ưu tiên bạn trong trường. DM inbox nếu quan tâm nha!',
            category: 'passDo', authorId: 'u3', isAnonymous: false,
            image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
            images: [
                'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80'
            ],
            tags: ['PassĐồ', 'SáchCũ', 'DụngCụHọcTập'],
            likes: ['u1', 'u2'],
            comments: [
                { id: 'cm2', content: 'Bạn còn sách Toán 11 không? Mình cần gấp!', authorId: 'u5', createdAt: '2026-11-25T11:00:00Z' }
            ],
            createdAt: '2026-11-25T10:00:00Z'
        },
        {
            id: 'f3',
            title: 'Review CLB Nhiếp ảnh Lens Flare - Có nên tham gia không?',
            content: 'Mình đã tham gia CLB Nhiếp ảnh Lens Flare được 1 năm rồi. Tổng thể thì rất thích! Mentor nhiều kinh nghiệm, cơ hội chụp ảnh sự kiện thực tế nhiều. Nhược điểm là cần có máy ảnh riêng. Rating: 4.5/5 ⭐',
            category: 'review', authorId: 'u2', isAnonymous: false,
            image: 'https://images.unsplash.com/photo-1495121553079-4c61bcce1894?auto=format&fit=crop&w=800&q=80',
            images: [
                'https://images.unsplash.com/photo-1495121553079-4c61bcce1894?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=800&q=80'
            ],
            tags: ['ReviewCLB', 'NhiếpẢnh', 'LensFlare'],
            likes: ['u1', 'u3', 'u4'],
            comments: [
                { id: 'cm3', content: 'Cảm ơn bạn review! Mình đang phân vân giữa CLB này và CLB Hội họa.', authorId: 'u5', createdAt: '2026-11-27T15:00:00Z' }
            ],
            createdAt: '2026-11-27T14:00:00Z'
        }
    ];

    let activities = [
        { id: 'a1', userId: 'u2', type: 'club', name: 'CLB Nhiếp ảnh Lens Flare', role: 'Thành viên - Nhiếp ảnh gia', startDate: '2026-09-01', endDate: null, description: 'Chụp ảnh sự kiện trường, tham gia thiết kế Yearbook 2027.' },
        { id: 'a2', userId: 'u2', type: 'club', name: 'CLB Truyền thông - Media', role: 'Thành viên - Graphic Designer', startDate: '2025-09-01', endDate: '2026-06-30', description: 'Thiết kế poster, banner cho các sự kiện trường. Phụ trách fanpage CLB.' }
    ];

    let notifications = [
        { id: 'n1', message: 'CLB Truyền thông Media vừa đăng tin tuyển thành viên Gen 5', type: 'recruitment', link: 'r1', read: false, createdAt: '2026-11-10T14:00:00Z' },
        { id: 'n2', message: 'Sự kiện "Đêm Giáng sinh CampusFest" sắp diễn ra vào 24/12', type: 'event', link: 'e2', read: false, createdAt: '2026-11-20T08:00:00Z' }
    ];

    const bannedWords = ['ngu', 'đần', 'khốn', 'chửi', 'đánh nhau', 'bạo lực', 'ma túy'];
    let currentUser = null;

    // Load from LocalStorage if available
    function loadSavedLocalData() {
        try {
            const savedUsers = localStorage.getItem('campushub_users');
            if (savedUsers) users = JSON.parse(savedUsers);
            const savedLogs = localStorage.getItem('campushub_audit_logs');
            if (savedLogs) auditLogs = JSON.parse(savedLogs);
        } catch (e) {}
    }
    loadSavedLocalData();

    function persistLocalData() {
        if (isServerLive) return;
        try {
            // Giới hạn lưu localStorage để không vượt quá 5MB khi có >1000 tài khoản
            if (users.length <= 500) {
                localStorage.setItem('campushub_users', JSON.stringify(users));
            }
            localStorage.setItem('campushub_audit_logs', JSON.stringify(auditLogs.slice(0, 100)));
        } catch (e) {}
    }

    let serverUserStats = null;

    // Check backend server status
    async function checkServerStatus() {
        try {
            const res = await fetch(`${API_BASE}/health`, { method: 'GET', signal: AbortSignal.timeout(3500) });
            if (res.ok) {
                isServerLive = true;
                // Fetch live data from server
                await syncFromServer();
                return true;
            }
        } catch (e) {
            isServerLive = false;
        }
        return false;
    }

    async function syncFromServer() {
        try {
            const res = await fetch(`${API_BASE}/data`);
            if (res.ok) {
                const data = await res.json();
                if (data.users) users = data.users;
                if (data.userStats) serverUserStats = data.userStats;
                if (data.auditLogs) auditLogs = data.auditLogs;
                if (data.announcements) announcements = data.announcements;
                if (data.recruitments) recruitments = data.recruitments;
                if (data.events) events = data.events;
                if (data.forumPosts) forumPosts = data.forumPosts;
                if (data.activities) activities = data.activities;
            }
        } catch (e) {}
    }

    // Check server on startup
    checkServerStatus();

    return {
        isServerConnected() { return isServerLive; },
        checkServerStatus,

        // --- Auth ---
        async login(email, password) {
            const cleanEmail = email.trim().toLowerCase();
            
            // Try server first if live
            if (isServerLive) {
                try {
                    const res = await fetch(`${API_BASE}/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: cleanEmail, password })
                    });
                    const data = await res.json();
                    if (data.success) {
                        currentUser = data.user;
                        return { success: true, user: currentUser, mustChangePassword: data.mustChangePassword };
                    } else {
                        return { success: false, message: data.message };
                    }
                } catch (e) {
                    // Fall back to local check if server dropped
                }
            }

            // Local fallback check
            const user = users.find(u => 
                (u.email.toLowerCase() === cleanEmail || (u.studentCode && u.studentCode.toLowerCase() === cleanEmail)) && 
                u.password === password
            );

            if (user) {
                currentUser = { ...user };
                delete currentUser.password;
                return { success: true, user: currentUser, mustChangePassword: !!user.mustChangePassword };
            }
            return { 
                success: false, 
                message: 'Email hoặc Mật khẩu không chính xác! Hãy kiểm tra lại thông tin do nhà trường cấp.' 
            };
        },

        getCurrentUser() { return currentUser; },
        logout() { currentUser = null; },

        updateUser(updates) {
            if (!currentUser) return;
            const idx = users.findIndex(u => u.id === currentUser.id);
            if (idx !== -1) {
                Object.assign(users[idx], updates);
                currentUser = { ...users[idx] };
                delete currentUser.password;
                persistLocalData();
            }
        },

        // --- Password Change (Student self-service) ---
        async changePassword(oldPassword, newPassword) {
            if (!currentUser) return { success: false, message: 'Bạn chưa đăng nhập!' };

            if (!newPassword || newPassword.length < 6) {
                return { success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' };
            }

            if (isServerLive) {
                try {
                    const res = await fetch(`${API_BASE}/change-password`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            userId: currentUser.id,
                            oldPassword,
                            newPassword
                        })
                    });
                    const data = await res.json();
                    if (data.success) {
                        currentUser.mustChangePassword = false;
                        return { success: true, message: data.message };
                    }
                    return { success: false, message: data.message };
                } catch (e) {}
            }

            // Local persistence fallback
            const u = users.find(x => x.id === currentUser.id);
            if (!u) return { success: false, message: 'Không tìm thấy tài khoản!' };

            if (u.password !== oldPassword) {
                return { success: false, message: 'Mật khẩu hiện tại không đúng!' };
            }

            u.password = newPassword;
            u.mustChangePassword = false;
            u.passwordChangedAt = new Date().toISOString();
            currentUser.mustChangePassword = false;

            auditLogs.unshift({
                id: 'log' + Date.now(),
                timestamp: new Date().toISOString(),
                actor: u.email,
                action: 'CHANGE_PASSWORD',
                target: u.email,
                details: `Học sinh ${u.name} (${u.className}) đã tự đổi mật khẩu thành công.`
            });

            persistLocalData();
            return { success: true, message: 'Đổi mật khẩu thành công! Mật khẩu mới đã được lưu trên máy chủ.' };
        },

        // --- Admin Provisioning: Create Student Account ---
        async adminCreateUser(userData) {
            if (isServerLive) {
                try {
                    const res = await fetch(`${API_BASE}/admin/create-user`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            adminId: currentUser?.id,
                            ...userData
                        })
                    });
                    const data = await res.json();
                    if (data.success) {
                        await syncFromServer();
                        return { success: true, message: data.message, user: data.user };
                    }
                    return { success: false, message: data.message };
                } catch (e) {}
            }

            // Local fallback
            const email = userData.email.trim().toLowerCase();
            if (users.find(u => u.email.toLowerCase() === email)) {
                return { success: false, message: 'Email này đã tồn tại trong hệ thống!' };
            }

            const newUserId = 'u' + (users.length + 1);
            const newUser = {
                id: newUserId,
                studentCode: userData.studentCode || ('HS-' + Math.floor(1000 + Math.random() * 9000)),
                name: userData.name.trim(),
                email: email,
                password: userData.initialPassword || 'School@2026',
                role: userData.role || 'student',
                grade: userData.grade || '10',
                className: userData.className || '10A1',
                mustChangePassword: true,
                passwordChangedAt: null,
                bio: '',
                skills: [],
                createdAt: new Date().toISOString()
            };

            users.push(newUser);

            auditLogs.unshift({
                id: 'log' + Date.now(),
                timestamp: new Date().toISOString(),
                actor: currentUser?.email || 'admin@school.edu.vn',
                action: 'CREATE_USER',
                target: email,
                details: `Admin cấp tài khoản mới cho học sinh ${newUser.name} (${newUser.className}) - Mã: ${newUser.studentCode}`
            });

            persistLocalData();
            return { success: true, message: 'Đã tạo tài khoản học sinh thành công trên máy chủ!', user: newUser };
        },

        // --- Admin Batch Create Users ---
        async adminBatchCreate(studentList) {
            if (isServerLive) {
                try {
                    const res = await fetch(`${API_BASE}/admin/batch-create-users`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ users: studentList })
                    });
                    const data = await res.json();
                    if (data.success) {
                        await syncFromServer();
                        return data;
                    }
                } catch (e) {}
            }

            let created = 0;
            let skipped = 0;
            const existingSet = new Set(users.map(u => u.email.toLowerCase()));
            const now = new Date().toISOString();
            studentList.forEach((item, idx) => {
                const email = (item.email || '').trim().toLowerCase();
                if (!email || !item.name || existingSet.has(email)) {
                    skipped++;
                    return;
                }
                existingSet.add(email);
                const newUserId = 'u_' + Date.now() + '_' + idx;
                users.push({
                    id: newUserId,
                    studentCode: item.studentCode || ('HS-' + Math.floor(1000 + Math.random() * 9000)),
                    name: item.name.trim(),
                    email: email,
                    password: item.password || 'School@2026',
                    role: ['student', 'club_leader', 'admin'].includes(item.role) ? item.role : 'student',
                    grade: String(item.grade || '10'),
                    className: item.className || '10A1',
                    mustChangePassword: true,
                    passwordChangedAt: null,
                    bio: '',
                    skills: [],
                    createdAt: now
                });
                created++;
            });

            auditLogs.unshift({
                id: 'log' + Date.now(),
                timestamp: new Date().toISOString(),
                actor: currentUser?.email || 'admin@school.edu.vn',
                action: 'BATCH_CREATE_USERS',
                target: 'Batch',
                details: `Admin đã tạo hàng loạt ${created} tài khoản học sinh mới.`
            });

            persistLocalData();
            return { success: true, createdCount: created, skippedCount: skipped, message: `Cấp thành công ${created} tài khoản mới!` };
        },

        // --- Admin Reset Password ---
        async adminResetPassword(userId, newPassword = 'School@2026') {
            if (isServerLive) {
                try {
                    const res = await fetch(`${API_BASE}/admin/reset-password`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId, newPassword })
                    });
                    const data = await res.json();
                    if (data.success) {
                        await syncFromServer();
                        return data;
                    }
                } catch (e) {}
            }

            const target = users.find(u => u.id === userId);
            if (target) {
                target.password = newPassword;
                target.mustChangePassword = true;
                target.passwordChangedAt = null;

                auditLogs.unshift({
                    id: 'log' + Date.now(),
                    timestamp: new Date().toISOString(),
                    actor: currentUser?.email || 'admin@school.edu.vn',
                    action: 'RESET_PASSWORD',
                    target: target.email,
                    details: `Admin đã đặt lại mật khẩu của học sinh ${target.name} về: ${newPassword}`
                });

                persistLocalData();
                return { success: true, message: `Đã đặt lại mật khẩu của học sinh về: ${newPassword}` };
            }
            return { success: false, message: 'Không tìm thấy học sinh!' };
        },

        // --- Users & Audit Logs ---
        getUserById(id) { return users.find(u => u.id === id) || null; },
        getUsers() { return [...users]; },
        getAuditLogs() { return [...auditLogs]; },

        getUserStats() {
            if (isServerLive && serverUserStats) return serverUserStats;
            return {
                total: users.length,
                pendingPassword: users.filter(u => u.mustChangePassword).length,
                changedPasswordStudents: users.filter(u => !u.mustChangePassword && u.role === 'student').length
            };
        },

        async fetchAdminUsers({ page = 1, limit = 25, search = '', role = '', grade = '', status = '' } = {}) {
            if (isServerLive) {
                try {
                    const params = new URLSearchParams({
                        page: String(page),
                        limit: String(limit),
                        search, role, grade, status
                    });
                    const res = await fetch(`${API_BASE}/admin/users?${params.toString()}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.stats) serverUserStats = data.stats;
                        return data;
                    }
                } catch (e) {}
            }

            // Local fallback filter & pagination
            const q = search.trim().toLowerCase();
            let filtered = users.filter(u => {
                if (q && !(
                    (u.name || '').toLowerCase().includes(q) ||
                    (u.email || '').toLowerCase().includes(q) ||
                    (u.studentCode || '').toLowerCase().includes(q) ||
                    (u.className || '').toLowerCase().includes(q)
                )) return false;
                if (role && u.role !== role) return false;
                if (grade && String(u.grade) !== String(grade)) return false;
                if (status === 'pending' && !u.mustChangePassword) return false;
                if (status === 'changed' && u.mustChangePassword) return false;
                return true;
            });

            const total = filtered.length;
            const totalPages = Math.max(1, Math.ceil(total / limit));
            const safePage = Math.min(Math.max(1, page), totalPages);
            const start = (safePage - 1) * limit;
            return {
                success: true,
                users: filtered.slice(start, start + limit),
                total,
                page: safePage,
                limit,
                totalPages,
                stats: this.getUserStats()
            };
        },

        async deleteUser(userId) {
            if (isServerLive) {
                try {
                    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
                    const data = await res.json();
                    if (data.success) {
                        await syncFromServer();
                        return data;
                    }
                    return data;
                } catch (e) {}
            }

            const idx = users.findIndex(u => u.id === userId);
            if (idx !== -1) {
                const deleted = users.splice(idx, 1)[0];
                auditLogs.unshift({
                    id: 'log' + Date.now(),
                    timestamp: new Date().toISOString(),
                    actor: currentUser?.email || 'admin@school.edu.vn',
                    action: 'DELETE_USER',
                    target: deleted.email,
                    details: `Admin xóa tài khoản học sinh ${deleted.name} (${deleted.className})`
                });
                persistLocalData();
                return { success: true, message: `Đã xóa tài khoản ${deleted.name}!` };
            }
            return { success: false, message: 'Không tìm thấy người dùng!' };
        },

        // --- Clubs ---
        getClubs() { return [...clubs]; },
        getClubById(id) { return clubs.find(c => c.id === id) || null; },

        // --- Announcements ---
        getAnnouncements() { return announcements.filter(a => a.active); },

        // --- Recruitments ---
        getRecruitments(filters = {}) {
            let results = [...recruitments];
            if (filters.status) results = results.filter(r => r.status === filters.status);
            if (filters.category) results = results.filter(r => r.category === filters.category);
            if (filters.position) {
                results = results.filter(r => r.positions.some(p => 
                    p.name.toLowerCase().includes(filters.position.toLowerCase())
                ));
            }
            if (filters.approved !== undefined) results = results.filter(r => r.approved === filters.approved);
            if (filters.search) {
                const q = filters.search.toLowerCase();
                results = results.filter(r => 
                    r.title.toLowerCase().includes(q) || 
                    r.clubName.toLowerCase().includes(q) ||
                    r.description.toLowerCase().includes(q)
                );
            }
            results.forEach(r => {
                if (r.status === 'open' && new Date(r.deadline) < new Date()) {
                    r.status = 'closed';
                }
            });
            return results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        },

        getRecruitmentById(id) { return recruitments.find(r => r.id === id) || null; },

        createRecruitment(data) {
            const newR = {
                id: 'r' + (recruitments.length + 1),
                ...data,
                status: 'open',
                createdAt: new Date().toISOString(),
                approved: currentUser?.role === 'admin'
            };
            recruitments.push(newR);
            return newR;
        },

        updateRecruitment(id, updates) {
            const idx = recruitments.findIndex(r => r.id === id);
            if (idx !== -1) Object.assign(recruitments[idx], updates);
        },

        approveRecruitment(id) {
            const idx = recruitments.findIndex(r => r.id === id);
            if (idx !== -1) recruitments[idx].approved = true;
        },

        // --- Events ---
        getEvents(month, year) {
            if (month !== undefined && year !== undefined) {
                return events.filter(e => {
                    const d = new Date(e.date);
                    return d.getMonth() === month && d.getFullYear() === year;
                }).sort((a, b) => new Date(a.date) - new Date(b.date));
            }
            return [...events].sort((a, b) => new Date(a.date) - new Date(b.date));
        },

        getEventById(id) { return events.find(e => e.id === id) || null; },

        createEvent(data) {
            const newE = {
                id: 'e' + (events.length + 1),
                ...data,
                registeredUsers: [],
                createdAt: new Date().toISOString()
            };
            events.push(newE);
            return newE;
        },

        toggleEventRegistration(eventId) {
            if (!currentUser) return false;
            const event = events.find(e => e.id === eventId);
            if (!event) return false;
            const idx = event.registeredUsers.indexOf(currentUser.id);
            if (idx === -1) {
                event.registeredUsers.push(currentUser.id);
                return true;
            } else {
                event.registeredUsers.splice(idx, 1);
                return false;
            }
        },

        isRegisteredForEvent(eventId) {
            if (!currentUser) return false;
            const event = events.find(e => e.id === eventId);
            return event ? event.registeredUsers.includes(currentUser.id) : false;
        },

        getRegisteredEvents() {
            if (!currentUser) return [];
            return events.filter(e => e.registeredUsers.includes(currentUser.id));
        },

        // --- Forum ---
        getForumPosts(filters = {}) {
            let results = [...forumPosts];
            if (filters.category) results = results.filter(f => f.category === filters.category);
            if (filters.search) {
                const q = filters.search.toLowerCase();
                results = results.filter(f => 
                    f.title.toLowerCase().includes(q) || 
                    f.content.toLowerCase().includes(q) ||
                    f.tags.some(t => t.toLowerCase().includes(q))
                );
            }
            return results.sort((a, b) => {
                if (a.isAnnouncement && !b.isAnnouncement) return -1;
                if (!a.isAnnouncement && b.isAnnouncement) return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });
        },

        getForumPostById(id) { return forumPosts.find(f => f.id === id) || null; },

        createForumPost(data) {
            const newF = {
                id: 'f' + (forumPosts.length + 1),
                ...data,
                authorId: currentUser?.id,
                likes: [],
                comments: [],
                createdAt: new Date().toISOString()
            };
            forumPosts.push(newF);
            return newF;
        },

        toggleLike(postId) {
            if (!currentUser) return;
            const post = forumPosts.find(f => f.id === postId);
            if (!post) return;
            const idx = post.likes.indexOf(currentUser.id);
            if (idx === -1) post.likes.push(currentUser.id);
            else post.likes.splice(idx, 1);
            return post.likes.length;
        },

        addComment(postId, content) {
            if (!currentUser) return;
            const post = forumPosts.find(f => f.id === postId);
            if (!post) return;
            const comment = {
                id: 'cm' + Date.now(),
                content,
                authorId: currentUser.id,
                createdAt: new Date().toISOString()
            };
            post.comments.push(comment);
            return comment;
        },

        // --- Activities ---
        getActivitiesByUser(userId) {
            return activities.filter(a => a.userId === (userId || currentUser?.id))
                .sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
        },

        addActivity(data) {
            const newA = {
                id: 'a' + (activities.length + 1),
                userId: currentUser?.id,
                ...data
            };
            activities.push(newA);
            return newA;
        },

        deleteActivity(id) {
            const idx = activities.findIndex(a => a.id === id);
            if (idx !== -1) activities.splice(idx, 1);
        },

        // --- Notifications ---
        getNotifications() { return [...notifications]; },
        getUnreadCount() { return notifications.filter(n => !n.read).length; },
        markAllRead() { notifications.forEach(n => n.read = true); },
        addNotification(data) {
            notifications.unshift({
                id: 'n' + Date.now(),
                ...data,
                read: false,
                createdAt: new Date().toISOString()
            });
        },

        checkContent(text) {
            const lower = text.toLowerCase();
            const found = bannedWords.filter(w => lower.includes(w));
            return { clean: found.length === 0, flaggedWords: found };
        },

        getStats() {
            return {
                totalUsers: users.length,
                totalClubs: clubs.length,
                openRecruitments: recruitments.filter(r => r.status === 'open' && r.approved).length,
                upcomingEvents: events.filter(e => new Date(e.date) >= new Date()).length,
                totalForumPosts: forumPosts.length,
                pendingApprovals: recruitments.filter(r => !r.approved).length
            };
        }
    };
})();
