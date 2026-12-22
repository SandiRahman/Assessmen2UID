// fx.js - Fitur tambahan tampilan & interaksi (dimuat otomatis oleh nav.js)
(function () {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const style = document.createElement('style');
    style.textContent = `
        #sidebar{transition:width .2s,transform .2s}
        @media(min-width:768px){
            body.nav-mini #sidebar{width:5rem}
            body.nav-mini .md\\:pl-64{padding-left:5rem}
            body.nav-mini .nav-text{display:none}
            body.nav-mini #theme-toggle-btn{padding-left:0;padding-right:0}
        }
        .ripple{position:fixed;width:12px;height:12px;margin:-6px;border-radius:50%;background:#818cf8;pointer-events:none;z-index:70;animation:ripple .5s ease-out forwards}
        @keyframes ripple{from{opacity:.7}to{transform:scale(6);opacity:0}}`;
    document.head.appendChild(style);

    // 1. Ciutkan / lebarkan sidebar (pilihan disimpan)
    const mini = document.getElementById('mini-btn');
    function setMini(on) {
        document.body.classList.toggle('nav-mini', on);
        mini.textContent = on ? '»' : '«';
        mini.setAttribute('aria-label', on ? 'Lebarkan sidebar' : 'Ciutkan sidebar');
        localStorage.setItem('fokusin_nav_mini', on ? '1' : '0');
    }
    setMini(localStorage.getItem('fokusin_nav_mini') === '1');
    mini.addEventListener('click', () => setMini(!document.body.classList.contains('nav-mini')));

    // 2. Sapaan dan jam berjalan
    function clock() {
        const now = new Date(), h = now.getHours();
        const hi = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
        document.getElementById('clock').textContent =
            `${hi} · ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
    }
    clock();
    setInterval(clock, 10000);

    // 3. Efek riak saat tombol diklik
    document.addEventListener('click', e => {
        if (calm || !e.clientX || !e.target.closest('button, a')) return;
        const dot = document.createElement('span');
        dot.className = 'ripple';
        dot.style.left = e.clientX + 'px';
        dot.style.top = e.clientY + 'px';
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 500);
    });

    // 4. Pintasan: Alt+1..9 pindah halaman, Spasi mulai/jeda timer
    document.addEventListener('keydown', e => {
        const n = e.code.startsWith('Digit') ? Number(e.code.slice(5)) : 0;
        const link = document.querySelectorAll('#sidebar nav a')[n - 1];
        if (e.altKey && link) { e.preventDefault(); location.href = link.href; }
        if (e.code === 'Space' && e.target === document.body && typeof toggleTimer === 'function') {
            e.preventDefault();
            toggleTimer();
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        // 5. Tombol kembali ke atas
        const up = document.createElement('button');
        up.type = 'button';
        up.textContent = '↑';
        up.setAttribute('aria-label', 'Kembali ke atas');
        up.className = 'hidden fixed bottom-5 right-5 z-30 w-11 h-11 rounded-full bg-indigo-600 text-white text-xl shadow-lg';
        up.onclick = () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
        document.body.appendChild(up);
        addEventListener('scroll', () => up.classList.toggle('hidden', scrollY < 300));

        // 6. Bar progres timer (khusus Home)
        const display = document.getElementById('timer-display');
        if (!display) return;
        display.insertAdjacentHTML('afterend',
            '<div class="max-w-xs mx-auto h-2 mb-6 rounded-full bg-white/20 overflow-hidden"><div id="timer-progress" class="h-2 bg-emerald-400 transition-all duration-500" style="width:0"></div></div>');
        setInterval(() => {
            const total = timer.minutes * 60;
            document.getElementById('timer-progress').style.width = `${(total - timer.remaining) / total * 100}%`;
        }, 500);
    });
})();
