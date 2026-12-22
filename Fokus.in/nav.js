// Deteksi jika halaman dibuka di dalam shell terpadu (app.html) agar tidak ada sidebar ganda
const IS_IN_SHELL = (window.self !== window.top);
// Jika halaman dibuka langsung di luar app.html, otomatis alihkan ke app.html?page=...
// agar pemutar musik Spotify di bar bawah tetap lanjut & TIDAK PERNAH mengulang dari awal!
(function () {
    if (!IS_IN_SHELL) {
        const s = document.currentScript;
        const page = s && s.dataset ? s.dataset.active : '';
        if (page) {
            window.location.replace('app.html?page=' + encodeURIComponent(page));
            return;
        }
    }
})();

// nav.js - Sidebar navigasi kiri (dipakai semua halaman dashboard)
// Cara pakai: <script src="nav.js" data-active="home"></script> tepat setelah <body>.
(function () {
    const script = document.currentScript;
    const active = script.dataset.active;
    const items = [
        { id: 'home', href: 'Home.html', icon: '🏠', label: 'Home' },
        { id: 'tasks', href: 'tasks.html', icon: '✅', label: 'Task Manager' },
        { id: 'studynotes', href: 'studynotes.html', icon: '📚', label: 'Study Notes' },
        { id: 'studygroup', href: 'studygroup.html', icon: '🤝', label: 'Belajar Bareng' },
        { id: 'notulen', href: 'notulen.html', icon: '📝', label: 'Notulen' },
        { id: 'analytics', href: 'analytics.html', icon: '📊', label: 'Statistik' },
        { id: 'streak', href: 'streak.html', icon: '🔥', label: 'Streak' },
        { id: 'break', href: 'break.html', icon: '🌿', label: 'Mindful Break' },
        { id: 'reflection', href: 'reflection.html', icon: '🪞', label: 'Refleksi' },
        { id: 'reminder', href: 'reminder.html', icon: '⏰', label: 'Pengingat' },
        { id: 'profile', href: 'Profile.html', icon: '👤', label: 'Profile' }
    ];

    const links = items.map(i => {
        const on = i.id === active;
        const cls = on
            ? 'bg-indigo-600 text-white shadow'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';
        return `<a href="${i.href}" ${on ? 'aria-current="page"' : ''} title="${i.label}" class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${cls}">
            <span class="text-base" aria-hidden="true">${i.icon}</span><span class="nav-text">${i.label}</span></a>`;
    }).join('');

    const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    const userBlock = user
        ? `<a href="Profile.html" class="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
              <span class="w-9 h-9 shrink-0 rounded-full bg-indigo-600 text-white flex items-center justify-center text-sm font-bold">${escapeHtml(user.name.charAt(0).toUpperCase())}</span>
              <span class="nav-text min-w-0"><span class="block text-sm font-semibold truncate">${escapeHtml(user.name)}</span><span class="block text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(user.email)}</span></span>
           </a>`
        : `<a href="login.html" class="block text-center px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold">Masuk</a>`;

    const html = `
    <div id="mobile-bar" class="md:hidden fixed top-0 inset-x-0 z-40 h-14 px-4 flex items-center gap-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <button id="menu-btn" type="button" aria-label="Buka menu navigasi" aria-controls="sidebar" aria-expanded="false" class="w-10 h-10 -ml-2 flex items-center justify-center rounded-lg text-xl hover:bg-slate-100 dark:hover:bg-slate-800">☰</button>
        <a href="index.html" class="text-lg font-bold text-indigo-600 dark:text-indigo-400">fokus.in</a>
    </div>
    <div id="sidebar-overlay" class="fixed inset-0 z-40 bg-black/50 hidden md:hidden"></div>
    <aside id="sidebar" aria-label="Navigasi utama" class="fixed inset-y-0 left-0 z-50 w-64 -translate-x-full md:translate-x-0 transition-transform duration-200 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <div class="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
            <a href="index.html" class="nav-text text-xl font-bold text-indigo-600 dark:text-indigo-400">fokus.in</a>
            <button id="mini-btn" type="button" class="hidden md:block w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">«</button>
            <button id="close-btn" type="button" aria-label="Tutup menu" class="md:hidden w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        </div>
        <p id="clock" class="nav-text px-5 pt-3 text-xs text-slate-500 dark:text-slate-400"></p>
        <nav class="flex-1 overflow-y-auto p-3 space-y-1">${links}</nav>
        <div class="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            ${userBlock}
            <button id="theme-toggle-btn" type="button" onclick="toggleGlobalTheme()" class="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700">☀️ Light</button>
        </div>
    </aside>`;
    if (!IS_IN_SHELL) {
        script.insertAdjacentHTML('beforebegin', html);
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        const menuBtn = document.getElementById('menu-btn');
        const closeBtn = document.getElementById('close-btn');
        function setOpen(open) {
            if (!sidebar || !overlay || !menuBtn) return;
            sidebar.classList.toggle('-translate-x-full', !open);
            overlay.classList.toggle('hidden', !open);
            menuBtn.setAttribute('aria-expanded', String(open));
            document.body.classList.toggle('overflow-hidden', open);
        }
        if (menuBtn) menuBtn.addEventListener('click', () => setOpen(true));
        if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
        if (overlay) overlay.addEventListener('click', () => setOpen(false));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    }

    document.write('<script src="fx.js"><\/script><script src="panel.js"><\/script>');

    // Smart Reminder: aktif selama salah satu halaman fokus.in terbuka
    function checkReminder() {
        const now = new Date();
        const list = (typeof readJSON === 'function') ? readJSON('fokusin_reminders', []) : [];
        let changed = false;
        list.forEach(r => {
            // Tetap berbunyi walau terlambat (tab latar belakang diperlambat browser)
            const late = now - new Date(`${r.date}T${r.time}`);
            if (!r.fired && late >= 0 && late < 10 * 60000) {
                r.fired = true;
                changed = true;
                const msg = '⏰ ' + (r.title || 'Waktunya belajar! Yuk mulai sesi fokus.');
                if (typeof startAlarm === 'function') startAlarm(msg);
                if ('Notification' in window && Notification.permission === 'granted') {
                    new Notification('fokus.in', { body: r.title || 'Waktunya belajar!' });
                }
            }
        });
        if (changed) {
            localStorage.setItem('fokusin_reminders', JSON.stringify(list));
            notifyDataChanged('fokusin_reminders');
        }
    }
    setInterval(checkReminder, 5000);
    document.addEventListener('DOMContentLoaded', checkReminder);
})();


// === Persistent Floating Spotify Mini-Player (di semua halaman) ===
window.syncMiniSpotify = function(playlistId) {
    const miniIframe = document.getElementById('mini-spotify-iframe');
    if (miniIframe) {
        miniIframe.src = `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Jangan tampilkan mini player melayang di halaman Home (karena sudah ada player besar) atau Login/Index
    const navScript = document.querySelector('script[src="nav.js"]');
    const activePage = navScript ? navScript.dataset.active : '';
    if (IS_IN_SHELL || !activePage || activePage === 'home') return;

    const activeId = localStorage.getItem('fokusin_active_playlist') || '3C7riAhjnwljwBNe8MSGrI';
    const isCollapsed = localStorage.getItem('fokusin_mini_player_collapsed') === '1';

    const widget = document.createElement('div');
    widget.id = 'mini-spotify-widget';
    widget.className = 'fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2';
    widget.innerHTML = `
        <div id="mini-spotify-body" class="${isCollapsed ? 'hidden' : ''} w-72 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden p-2">
            <div class="flex items-center justify-between px-2 pb-1.5">
                <a href="app.html" class="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline">🎧 Musik Fokus</a>
                <button type="button" onclick="toggleMiniSpotify()" class="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">Sembunyikan ▾</button>
            </div>
            <iframe
                id="mini-spotify-iframe"
                style="border-radius:10px"
                src="https://open.spotify.com/embed/playlist/${activeId}?utm_source=generator&theme=0"
                width="100%"
                height="80"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                title="Mini Spotify Player">
            </iframe>
        </div>
        <button type="button" id="mini-spotify-toggle" onclick="toggleMiniSpotify()" class="${isCollapsed ? '' : 'hidden'} px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg flex items-center gap-1.5 transition">
            🎧 Musik Fokus
        </button>
    `;
    document.body.appendChild(widget);

    window.toggleMiniSpotify = function() {
        const body = document.getElementById('mini-spotify-body');
        const btn = document.getElementById('mini-spotify-toggle');
        if (!body || !btn) return;
        const willHide = !body.classList.contains('hidden');
        body.classList.toggle('hidden', willHide);
        btn.classList.toggle('hidden', !willHide);
        localStorage.setItem('fokusin_mini_player_collapsed', willHide ? '1' : '0');
    };
});

document.addEventListener('DOMContentLoaded', () => {
    if (IS_IN_SHELL) {
        document.querySelectorAll('.md\\:pl-64').forEach(el => {
            el.classList.remove('md:pl-64', 'pt-14', 'md:pt-0');
        });
    }
});
