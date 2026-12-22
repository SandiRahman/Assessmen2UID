// ===== Pomodoro Timer =====
// State disimpan di localStorage supaya timer tetap jalan saat pindah halaman,
// dan dihitung dari waktu selesai (bukan hitung mundur per detik) agar akurat
// meski tab berada di background.
const TIMER_KEY = 'fokusin_timer';
const BASE_TITLE = 'Home - fokus.in';
let timer = { minutes: 25, remaining: 25 * 60, running: false, endTime: null };
let timerInterval = null;

function saveTimer() { localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); }

function formatTime(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function renderTimer() {
    const text = formatTime(timer.remaining);
    document.getElementById('timer-display').textContent = text;
    document.getElementById('start-btn').textContent =
        timer.running ? 'Jeda' : (timer.remaining < timer.minutes * 60 ? 'Lanjut' : 'Mulai');
    const fDisplay = document.getElementById('focus-timer-display');
    if (fDisplay) fDisplay.textContent = text;
    const fBtn = document.getElementById('focus-toggle-btn');
    if (fBtn) fBtn.textContent = timer.running ? 'Jeda' : 'Lanjut';
    const fBadge = document.getElementById('focus-mode-badge');
    if (fBadge) fBadge.textContent = timer.minutes === 5 ? 'Waktu Istirahat' : 'Deep Work Mode';
    document.title = timer.running ? `${text} - fokus.in` : BASE_TITLE;

    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.min) === timer.minutes);
    });

    const hint = document.getElementById('timer-hint');
    if (timer.running) {
        hint.textContent = timer.minutes === 5
            ? '☕ Waktu istirahat. Jauhkan layar sejenak.'
            : '🔒 Deep Work Mode aktif. Tetap fokus, catat gangguan di panel kanan.';
    } else {
        hint.textContent = 'Pilih mode lalu tekan Mulai.';
    }
}

function tick() {
    if (!timer.running) return;
    const left = Math.max(0, Math.ceil((timer.endTime - Date.now()) / 1000));
    timer.remaining = left;
    if (left === 0) { finishTimer(); return; }
    renderTimer();
}

function startInterval() {
    clearInterval(timerInterval);
    timerInterval = setInterval(tick, 250);
}

function finishTimer() {
    clearInterval(timerInterval);
    const wasFocus = timer.minutes !== 5;
    timer.running = false;
    timer.endTime = null;
    timer.remaining = timer.minutes * 60;
    saveTimer();
    renderTimer();
    exitFocusMode();
    if (wasFocus) {
        logFocusSession(timer.minutes);
        renderTodayStats();
        showToast('🎉 Sesi fokus selesai! Saatnya istirahat atau refleksi.');
    } else {
        setEnergy(getEnergy() + 15);
        showToast('☕ Istirahat selesai. Siap fokus lagi?');
    }
    beep();
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('fokus.in', { body: wasFocus ? 'Sesi fokus selesai!' : 'Istirahat selesai!' });
    }
}

function setTimerMode(minutes) {
    clearInterval(timerInterval);
    timer = { minutes, remaining: minutes * 60, running: false, endTime: null };
    saveTimer();
    renderTimer();
}

function toggleTimer() {
    if (timer.running) {
        timer.remaining = Math.max(0, Math.ceil((timer.endTime - Date.now()) / 1000));
        timer.running = false;
        timer.endTime = null;
        clearInterval(timerInterval);
    } else {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
        timer.running = true;
        timer.endTime = Date.now() + timer.remaining * 1000;
        startInterval();
        enterFocusMode(true);
    }
    saveTimer();
    renderTimer();
}

function resetTimer() {
    // Reset ke durasi mode yang sedang dipilih (bukan selalu 25 menit)
    setTimerMode(timer.minutes);
}


// ===== Rekomendasi Fokus Hari Ini =====
// Fitur ini sengaja menggunakan data yang sudah ada di Fokus.in, sehingga
// rekomendasi terasa terintegrasi tanpa membutuhkan backend tambahan.
let currentRecommendation = { minutes: 25, kind: 'focus' };

function getNextReminder() {
    const list = readJSON('fokusin_reminders', []);
    const now = new Date();
    return list
        .map(r => ({ ...r, when: new Date(`${r.date}T${r.time || '23:59'}:00`) }))
        .filter(r => !Number.isNaN(r.when.getTime()) && r.when >= now)
        .sort((a, b) => a.when - b.when)[0] || null;
}

function formatReminderForRecommendation(reminder) {
    if (!reminder) return 'Tidak ada reminder dekat';
    const today = dateKey();
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = dateKey(tomorrowDate);
    const day = reminder.date === today ? 'Hari ini' : (reminder.date === tomorrow ? 'Besok' : new Date(`${reminder.date}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
    return `${day} • ${reminder.time || '--:--'}`;
}

function renderFocusRecommendation() {
    const titleEl = document.getElementById('rec-title');
    if (!titleEl) return;

    const energy = getEnergy();
    const priorityRankRec = { Tinggi: 1, Sedang: 2, Rendah: 3 };
    const tasks = readJSON('fokusin_tasks', [])
        .filter(t => !t.done)
        .sort((a, b) => (priorityRankRec[a.priority] || 9) - (priorityRankRec[b.priority] || 9) || (a.id || 0) - (b.id || 0));
    const task = tasks[0] || null;
    const nextReminder = getNextReminder();
    const sessions = readJSON('fokusin_sessions', []).filter(s => s.date === dateKey());
    const focusedMinutes = sessions.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);
    const distractions = readJSON('fokusin_distractions', []);

    let minutes = 25;
    let mode = 'Fokus 25 menit';
    let icon = '🎯';
    let after = 'Break 5m';
    let eyebrow = 'Prioritas berikutnya';
    let title = task ? task.title : 'Mulai satu langkah kecil';
    let reason = '';

    if (energy < 40) {
        minutes = 5;
        mode = 'Pulihkan energi 5 menit';
        icon = '🌿';
        after = task ? 'Fokus 25m' : 'Cek task';
        eyebrow = 'Energi perlu dipulihkan';
        title = 'Ambil mindful break sebelum lanjut';
        reason = task
            ? `Energi kamu sedang ${energy}%. Istirahat singkat dulu agar kamu lebih siap mengerjakan “${task.title}”.`
            : `Energi kamu sedang ${energy}%. Gunakan 5 menit untuk menjauh dari layar, minum, dan kembali dengan kondisi lebih stabil.`;
    } else if (energy >= 75 && task && task.priority === 'Tinggi') {
        minutes = 50;
        mode = 'Deep Focus 50 menit';
        icon = '⚡';
        after = 'Break 5–10m';
        reason = `Energi kamu tinggi (${energy}%) dan ini task prioritas tinggi. Kondisimu cocok untuk satu sesi deep work tanpa berpindah tugas.`;
    } else if (task) {
        minutes = 25;
        mode = 'Fokus 25 menit';
        icon = '🎯';
        after = 'Break 5m';
        reason = `Task ini berada di urutan teratas berdasarkan prioritas. Selesaikan satu bagian kecil dulu selama 25 menit agar progres tetap terasa ringan.`;
    } else {
        minutes = energy >= 70 ? 25 : 5;
        mode = minutes === 25 ? 'Fokus 25 menit' : 'Reset 5 menit';
        icon = minutes === 25 ? '✨' : '🌿';
        after = minutes === 25 ? 'Tambah task' : 'Tambah task';
        reason = tasks.length === 0
            ? 'Belum ada task aktif. Gunakan sesi singkat ini untuk menentukan satu pekerjaan penting, lalu tambahkan ke Task Manager.'
            : 'Semua task sudah selesai. Gunakan waktu ini untuk merapikan rencana berikutnya.';
    }

    if (distractions.length >= 3 && minutes !== 5) {
        reason += ' Distraksi cukup sering tercatat, jadi Mode Fokus penuh disarankan.';
    }

    currentRecommendation = { minutes, kind: minutes === 5 ? 'break' : 'focus', taskId: task ? task.id : null };

    document.getElementById('rec-eyebrow').textContent = eyebrow;
    titleEl.textContent = title;
    document.getElementById('rec-reason').textContent = reason;
    document.getElementById('rec-mode').textContent = mode;
    document.getElementById('rec-duration').textContent = `${minutes}m`;
    document.getElementById('rec-after').textContent = after;
    document.getElementById('rec-icon').textContent = icon;

    const prioEl = document.getElementById('rec-priority');
    if (task) {
        prioEl.textContent = `${task.priority === 'Tinggi' ? '🔴' : task.priority === 'Sedang' ? '🟡' : '🔵'} ${task.priority}`;
    } else {
        prioEl.textContent = '＋ Belum ada task aktif';
    }
    document.getElementById('rec-energy').textContent = `⚡ Energi ${energy}%`;
    document.getElementById('rec-reminder').textContent = `⏰ ${formatReminderForRecommendation(nextReminder)}`;
    document.getElementById('rec-progress').textContent = `✓ ${sessions.length} sesi • ${focusedMinutes} menit`;
}

function startRecommendedFocus() {
    const minutes = currentRecommendation.minutes || 25;
    setTimerMode(minutes);
    showToast(minutes === 5 ? '🌿 Rekomendasi break 5 menit dimulai.' : `🎯 Rekomendasi fokus ${minutes} menit dimulai.`);
    toggleTimer();
}

function loadTimer() {
    const saved = readJSON(TIMER_KEY, null);
    if (saved && [5, 25, 50].includes(saved.minutes)) timer = saved;
    if (timer.running) {
        if (Date.now() >= timer.endTime) {
            timer.remaining = 0;
            finishTimer();      // selesai saat user sedang di halaman lain
            return;
        }
        startInterval();
        tick();
    }
    renderTimer();
}

// ===== Tema Pomodoro =====
const POMODORO_THEMES = {
    Pemandangan: { img: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80', fallback: 'linear-gradient(135deg,#0f766e,#0e7490,#1e3a8a)' },
    Astronot:    { img: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80', fallback: 'linear-gradient(135deg,#090d16,#1e1b4b,#4c1d95)' },
    Laut:        { img: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1600&q=80', fallback: 'linear-gradient(135deg,#0c4a6e,#0284c7,#0f766e)' },
    Langit:      { img: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1600&q=80', fallback: 'linear-gradient(135deg,#0f172a,#312e81,#1e1b4b)' },
    Pepohonan:   { img: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=80', fallback: 'linear-gradient(135deg,#052e16,#14532d,#064e3b)' },
    Senja:       { img: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=1600&q=80', fallback: 'linear-gradient(135deg,#7c2d12,#be123c,#4c1d95)' }
};

function changePomodoroBg(name) {
    const theme = POMODORO_THEMES[name] || POMODORO_THEMES.Pemandangan;
    const bgStyle = `linear-gradient(rgba(15,23,42,0.45), rgba(15,23,42,0.72)), url('${theme.img}'), ${theme.fallback}`;
    const card = document.getElementById('pomodoro-card');
    if (card) card.style.backgroundImage = bgStyle;
    const overlay = document.getElementById('focus-overlay');
    if (overlay) overlay.style.backgroundImage = bgStyle;
    document.querySelectorAll('.focus-theme-btn').forEach(btn => {
        const active = btn.dataset.theme === name;
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-white', active);
        btn.classList.toggle('bg-white/30', active);
    });
    localStorage.setItem('fokusin_pomodoro_bg', name);
}

// ===== Mode Fokus Fullscreen =====
function enterFocusMode(goFullscreen) {
    const overlay = document.getElementById('focus-overlay');
    if (!overlay) return;
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
    document.body.classList.add('overflow-hidden');
    changePomodoroBg(localStorage.getItem('fokusin_pomodoro_bg') || 'Pemandangan');
    if (goFullscreen) {
        if (window.self !== window.top) {
            try { window.top.postMessage({ type: 'FOKUSIN_FULLSCREEN', active: true }, '*'); } catch (e) {}
        } else if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    }
}

function exitFocusMode() {
    const overlay = document.getElementById('focus-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
    document.body.classList.remove('overflow-hidden');
    if (window.self !== window.top) {
        try { window.top.postMessage({ type: 'FOKUSIN_FULLSCREEN', active: false }, '*'); } catch (e) {}
    } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
}

function addFocusDistraction() {
    const input = document.getElementById('focus-distraction-input');
    const text = input.value.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    distractions.unshift({ text, time: now });
    localStorage.setItem('fokusin_distractions', JSON.stringify(distractions));
    if (typeof notifyDataChanged === 'function') notifyDataChanged('fokusin_distractions');
    input.value = '';
    renderDistractions();
    if (typeof showToast === 'function') showToast('Distraksi dicatat. Kembali fokus!');
}

// ===== Statistik hari ini =====
function renderTodayStats() {
    const today = readJSON('fokusin_sessions', []).filter(s => s.date === dateKey());
    document.getElementById('today-sessions').textContent = today.length;
    document.getElementById('today-minutes').textContent = today.reduce((a, s) => a + s.minutes, 0);
}

// ===== Energy Diri (Logo Energi Ikonik) =====
function updateEnergyBar(val) {
    val = Number(val);
    const valueEl = document.getElementById('energy-value');
    const labelEl = document.getElementById('energy-label');
    const badgeEl = document.getElementById('energy-badge');
    const adviceEl = document.getElementById('energy-advice');
    const ringEl = document.getElementById('energy-ring');
    const boltEl = document.getElementById('energy-bolt');
    const gStart = document.getElementById('grad-start');
    const gEnd = document.getElementById('grad-end');

    if (valueEl) valueEl.textContent = `${val}%`;
    const circumference = 276.46;
    if (ringEl) ringEl.style.strokeDashoffset = circumference - (circumference * val / 100);

    let c1, c2, textCls, badgeCls, labelText, badgeText, adviceText;
    if (val >= 70) {
        c1 = '#10b981'; c2 = '#34d399';
        textCls = 'text-4xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums';
        badgeCls = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0';
        labelText = 'Energi Tinggi';
        badgeText = 'Siap Fokus';
        adviceText = 'Kondisi prima untuk tugas prioritas tinggi atau sesi Deep 50m.';
    } else if (val >= 40) {
        c1 = '#f59e0b'; c2 = '#fbbf24';
        textCls = 'text-4xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums';
        badgeCls = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0';
        labelText = 'Energi Sedang';
        badgeText = 'Cukup Stabil';
        adviceText = 'Cocok untuk sesi Fokus 25m dan tugas ringan.';
    } else {
        c1 = '#f43f5e'; c2 = '#fb7185';
        textCls = 'text-4xl font-extrabold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums';
        badgeCls = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 shrink-0';
        labelText = 'Energi Rendah';
        badgeText = 'Perlu Istirahat';
        adviceText = 'Ambil jeda 5 menit, minum air putih, atau coba Mindful Break.';
    }

    if (gStart) gStart.setAttribute('stop-color', c1);
    if (gEnd) gEnd.setAttribute('stop-color', c2);
    if (boltEl) boltEl.style.filter = `drop-shadow(0 0 ${Math.max(2, val / 14)}px ${c1})`;
    if (valueEl) valueEl.className = textCls;
    if (labelEl) labelEl.textContent = labelText;
    if (badgeEl) { badgeEl.className = badgeCls; badgeEl.textContent = badgeText; }
    if (adviceEl) adviceEl.textContent = adviceText;

    if (getEnergy() !== val) setEnergy(val);
}

// ===== Catatan Distraksi =====
let distractions = readJSON('fokusin_distractions', []);

function renderDistractions() {
    const list = document.getElementById('distraction-list');
    list.innerHTML = '';
    if (distractions.length === 0) {
        list.innerHTML = '<li class="text-xs text-slate-400 italic">Belum ada distraksi tercatat.</li>';
        return;
    }
    distractions.forEach((item, idx) => {
        const li = document.createElement('li');
        li.className = 'flex justify-between items-center gap-3 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-lg';
        li.innerHTML = `
            <div class="min-w-0">
                <p class="font-medium break-words">${escapeHtml(item.text)}</p>
                <span class="text-[11px] text-slate-400">${escapeHtml(item.time)}</span>
            </div>
            <button onclick="deleteDistraction(${idx})" class="text-xs text-rose-500 hover:underline shrink-0">Hapus</button>
        `;
        list.appendChild(li);
    });
}

function addDistraction() {
    const input = document.getElementById('distraction-input');
    const text = input.value.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    distractions.unshift({ text, time: now });
    localStorage.setItem('fokusin_distractions', JSON.stringify(distractions));
    if (typeof notifyDataChanged === 'function') notifyDataChanged('fokusin_distractions');
    input.value = '';
    renderDistractions();
}

function deleteDistraction(index) {
    distractions.splice(index, 1);
    localStorage.setItem('fokusin_distractions', JSON.stringify(distractions));
    if (typeof notifyDataChanged === 'function') notifyDataChanged('fokusin_distractions');
    renderDistractions();
}

document.addEventListener('DOMContentLoaded', () => {
    changePomodoroBg(localStorage.getItem('fokusin_pomodoro_bg') || 'Pemandangan');

    const savedEnergy = localStorage.getItem('fokusin_energy') || 70;
    document.getElementById('energy-range').value = savedEnergy;
    updateEnergyBar(savedEnergy);

    document.getElementById('distraction-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') addDistraction();
    });
    const fDist = document.getElementById('focus-distraction-input');
    if (fDist) fDist.addEventListener('keydown', e => {
        if (e.key === 'Enter') addFocusDistraction();
    });

    document.addEventListener('energy', () => {
        document.getElementById('energy-range').value = getEnergy();
        updateEnergyBar(getEnergy());
        renderFocusRecommendation();
    });

    renderDistractions();
    renderTodayStats();
    renderFocusRecommendation();
    loadTimer();
});

// === Spotify Playlists (Semua bisa diedit & dihapus, tersimpan di localStorage) ===
const INITIAL_DEFAULT_PLAYLISTS = [
    { id: '3C7riAhjnwljwBNe8MSGrI', name: '⭐ Playlist Kamu' },
    { id: '37i9dQZF1DWWQRwui0ExPn', name: '☕ Lofi Beats' },
    { id: '37i9dQZF1DWZeKCadgRdKQ', name: '🧠 Deep Focus' },
    { id: '37i9dQZF1DX8NTLI2TtZa6', name: '📚 Intense Studying' },
    { id: '37i9dQZF1DX4sWSpwq3LiO', name: '🎹 Peaceful Piano' }
];

function getPlaylists() {
    const saved = localStorage.getItem('fokusin_playlists');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
    }
    // Migrasi dari versi lama jika ada
    const oldCustom = (typeof readJSON === 'function') ? readJSON('fokusin_custom_playlists', []) : [];
    const merged = [...INITIAL_DEFAULT_PLAYLISTS, ...oldCustom.filter(c => !INITIAL_DEFAULT_PLAYLISTS.some(d => d.id === c.id))];
    localStorage.setItem('fokusin_playlists', JSON.stringify(merged));
    return merged;
}

function savePlaylists(list) {
    localStorage.setItem('fokusin_playlists', JSON.stringify(list));
}

function extractSpotifyPlaylistId(input) {
    const str = (input || '').trim();
    const match = str.match(/playlist\/([a-zA-Z0-9]+)/);
    if (match) return match[1];
    if (/^[a-zA-Z0-9]{15,30}$/.test(str)) return str;
    return null;
}

function renderSpotifyTabs() {
    const wrap = document.getElementById('spotify-playlist-tabs');
    if (!wrap) return;
    const all = getPlaylists();
    const activeId = localStorage.getItem('fokusin_active_playlist') || (all[0] ? all[0].id : '');

    if (all.length === 0) {
        wrap.innerHTML = `<p class="text-xs text-slate-400 italic">Semua playlist telah dihapus. Klik <strong>+ Tambah Playlist</strong> atau <strong>↺ Reset Default</strong>.</p>`;
        return;
    }

    wrap.innerHTML = all.map((p, idx) => {
        const isActive = p.id === activeId;
        const containerCls = isActive
            ? 'flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-2.5 py-1.5 text-xs font-semibold shadow-sm'
            : 'flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 px-2.5 py-1.5 text-xs font-semibold transition';
        return `
            <div class="${containerCls}">
                <button type="button" onclick="switchSpotifyPlaylist('${p.id}')" class="text-left">${escapeHtml(p.name)}</button>
                <button type="button" onclick="event.stopPropagation(); openEditPlaylistForm(${idx})" title="Edit playlist" class="ml-1 px-1 rounded opacity-75 hover:opacity-100 hover:bg-black/10 text-[11px]">✎</button>
                <button type="button" onclick="event.stopPropagation(); deletePlaylist(${idx})" title="Hapus playlist" class="px-1 rounded opacity-75 hover:opacity-100 hover:bg-rose-500 hover:text-white text-[10px]">✕</button>
            </div>`;
    }).join('');
}

function openAddPlaylistForm() {
    const form = document.getElementById('add-playlist-form');
    if (!form) return;
    document.getElementById('playlist-form-title').textContent = 'Tambah Playlist Baru';
    document.getElementById('playlist-save-btn').textContent = 'Simpan';
    document.getElementById('edit-playlist-index').value = '-1';
    document.getElementById('custom-playlist-name').value = '';
    document.getElementById('custom-playlist-url').value = '';
    form.classList.remove('hidden');
    document.getElementById('custom-playlist-name').focus();
}

function openEditPlaylistForm(idx) {
    const list = getPlaylists();
    const item = list[idx];
    if (!item) return;
    const form = document.getElementById('add-playlist-form');
    if (!form) return;
    document.getElementById('playlist-form-title').textContent = `Edit Playlist: ${item.name}`;
    document.getElementById('playlist-save-btn').textContent = 'Perbarui';
    document.getElementById('edit-playlist-index').value = String(idx);
    document.getElementById('custom-playlist-name').value = item.name;
    document.getElementById('custom-playlist-url').value = `https://open.spotify.com/playlist/${item.id}`;
    form.classList.remove('hidden');
    document.getElementById('custom-playlist-name').focus();
}

function closePlaylistForm() {
    const form = document.getElementById('add-playlist-form');
    if (form) form.classList.add('hidden');
}

function savePlaylistForm() {
    const nameInput = document.getElementById('custom-playlist-name');
    const urlInput = document.getElementById('custom-playlist-url');
    const idxInput = document.getElementById('edit-playlist-index');
    if (!nameInput || !urlInput || !idxInput) return;

    const name = nameInput.value.trim();
    const id = extractSpotifyPlaylistId(urlInput.value);
    const editIdx = Number(idxInput.value);

    if (!name || !id) {
        if (typeof showToast === 'function') showToast('Masukkan nama playlist dan link Spotify yang valid.');
        else alert('Masukkan nama playlist dan link Spotify yang valid.');
        return;
    }

    const list = getPlaylists();
    if (editIdx >= 0 && list[editIdx]) {
        const oldId = list[editIdx].id;
        list[editIdx] = { id, name };
        savePlaylists(list);
        if (localStorage.getItem('fokusin_active_playlist') === oldId) {
            localStorage.setItem('fokusin_active_playlist', id);
            switchSpotifyPlaylist(id);
        } else {
            renderSpotifyTabs();
        }
        if (typeof showToast === 'function') showToast('Playlist berhasil diperbarui!');
    } else {
        list.push({ id, name });
        savePlaylists(list);
        switchSpotifyPlaylist(id);
        if (typeof showToast === 'function') showToast('Playlist baru berhasil ditambahkan!');
    }
    closePlaylistForm();
}

function deletePlaylist(idx) {
    const list = getPlaylists();
    const item = list[idx];
    if (!item) return;
    if (!confirm(`Hapus playlist "${item.name}"?`)) return;
    list.splice(idx, 1);
    savePlaylists(list);
    const activeId = localStorage.getItem('fokusin_active_playlist');
    if (activeId === item.id) {
        const nextId = list[0] ? list[0].id : '';
        localStorage.setItem('fokusin_active_playlist', nextId);
        if (nextId) switchSpotifyPlaylist(nextId);
        else renderSpotifyTabs();
    } else {
        renderSpotifyTabs();
    }
    if (typeof showToast === 'function') showToast(`Playlist "${item.name}" dihapus.`);
}

function resetDefaultPlaylists() {
    if (!confirm('Kembalikan daftar playlist ke bawaan awal?')) return;
    savePlaylists([...INITIAL_DEFAULT_PLAYLISTS]);
    switchSpotifyPlaylist(INITIAL_DEFAULT_PLAYLISTS[0].id);
    if (typeof showToast === 'function') showToast('Playlist bawaan telah dikembalikan.');
}

function switchSpotifyPlaylist(playlistId) {
    if (!playlistId) return;
    localStorage.setItem('fokusin_active_playlist', playlistId);
    const iframe = document.getElementById('spotify-iframe');
    const extLink = document.getElementById('spotify-external-link');
    if (iframe && !iframe.src.includes(playlistId)) {
        iframe.src = `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`;
    }
    if (extLink) {
        extLink.href = `https://open.spotify.com/playlist/${playlistId}`;
    }
    renderSpotifyTabs();
    if (typeof window.syncMiniSpotify === 'function') {
        window.syncMiniSpotify(playlistId);
    }
    // Kirim sinyal ke parent shell (app.html) jika sedang berada di dalam iframe
    if (window.self !== window.top) {
        try { window.top.postMessage({ type: 'FOKUSIN_PLAYLIST_CHANGE', playlistId }, '*'); } catch (e) {}
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('spotify-playlist-tabs')) {
        const all = getPlaylists();
        const activeId = localStorage.getItem('fokusin_active_playlist') || (all[0] ? all[0].id : '');
        if (activeId) switchSpotifyPlaylist(activeId);
        else renderSpotifyTabs();
    }
    // Otomatis tampilkan analisis AI jika sudah ada catatan distraksi
    if (document.getElementById('ai-coach-box')) {
        const saved = (typeof readJSON === 'function') ? readJSON('fokusin_distractions', []) : [];
        if (saved.length > 0) analyzeDistractionsAI();
    }
});

// === Asisten Fokus Pintar (Saran berbasis pola distraksi yang dicatat) ===
function getSmartAdviceForDistraction(text, allDistractions) {
    const t = text.toLowerCase();
    const repeatCount = (allDistractions || []).filter(d => {
        const dt = (typeof d === 'string' ? d : (d.text || '')).toLowerCase();
        return dt.includes(t) || t.includes(dt);
    }).length;

    let res = null;
    if (/wa|whatsapp|chat|pesan|dm|line|tele/.test(t)) {
        res = {
            kategori: '📱 Gangguan Chat & Pesan',
            tips: `Untuk "${text}", aktifkan mode Jangan Ganggu (DND) selama sisa sesi timer. Balas pesan cukup saat istirahat 5 menit agar alur fokusmu tidak terputus.`,
            langkah: ['Bisukan notifikasi grup/chat', 'Letakkan HP menghadap ke bawah atau di luar jangkauan', 'Balas semua pesan sekaligus saat sesi selesai']
        };
    } else if (/ig|instagram|tiktok|reels|shorts|twitter|x |fb|facebook|medsos|sosmed|scroll/.test(t)) {
        res = {
            kategori: '📲 Jebakan Media Sosial',
            tips: `Keinginan membuka "${text}" biasanya muncul saat otak sedang mencari hiburan cepat. Tutup aplikasinya dan beri dirimu target kecil 10 menit lagi sebelum berhenti.`,
            langkah: ['Tutup tab atau log out sementara', 'Tarik napas 3 detik sebelum menyentuh HP', 'Berikan hadiah scroll 5 menit hanya setelah 1 sesi Pomodoro penuh']
        };
    } else if (/youtube|yt|netflix|drakor|anime|film|video|stream/.test(t)) {
        res = {
            kategori: '🎬 Gangguan Video & Streaming',
            tips: `Agar tidak terseret "${text}", pisahkan tab belajar dan tab hiburan. Gunakan Spotify musik fokus di atas jika butuh suara latar.`,
            langkah: ['Tutup tab video sekarang', 'Gunakan musik instrumental tanpa vokal', 'Simpan link video ke "Tonton Nanti" untuk dibuka usai belajar']
        };
    } else if (/game|roblox|ml|valorant|pubg|ff|main/.test(t)) {
        res = {
            kategori: '🎮 Gangguan Game',
            tips: `Jadikan "${text}" sebagai hadiah, bukan pelarian. Selesaikan minimal 1 blok fokus (25 menit) dulu supaya kamu bisa main tanpa rasa bersalah.`,
            langkah: ['Tutup launcher game sepenuhnya', 'Atur timer 25 menit untuk 1 tugas paling mudah', 'Nikmati waktu main setelah target harian tercapai']
        };
    } else if (/ngantuk|lelah|capek|pusing|bosan|jenuh|berat/.test(t)) {
        res = {
            kategori: '😴 Kondisi Fisik & Energi',
            tips: `Saat merasa "${text}", memaksakan diri malah menurunkan hasil belajar. Segarkan tubuh sebentar lalu lanjut dengan durasi lebih singkat.`,
            langkah: ['Minum 1 gelas air putih sekarang', 'Berdiri dan lakukan peregangan bahu/leher 1–2 menit', 'Turunkan timer sementara jika energi sedang rendah']
        };
    } else if (/lapar|haus|makan|jajan|minum|kopi/.test(t)) {
        res = {
            kategori: '🍽️ Kebutuhan Tubuh',
            tips: `Selesaikan dulu rasa "${text}" dengan cepat (2–5 menit) agar pikiranmu tidak terus terdistraksi, lalu siapkan air minum di meja belajarmu.`,
            langkah: ['Ambil camilan ringan atau air putih secukupnya', 'Kembali duduk segera setelah selesai', 'Jaga hidrasi selama sisa sesi fokus']
        };
    } else if (/pikir|kepikiran|overthinking|cemas|bingung|stres|acak|ngelamun|lupa|masalah/.test(t)) {
        res = {
            kategori: '🧠 Pikiran Melayang',
            tips: `Bagus kamu langsung mencatat "${text}"! Sekarang pikiran itu sudah aman "diparkir" di daftar distraksi. Kembalikan perhatianmu ke satu kalimat atau satu baris kode berikutnya.`,
            langkah: ['Tarik napas dalam 4 detik, hembuskan 4 detik', 'Fokus hanya pada 1 langkah terkecil saat ini', 'Evaluasi pikiran tersebut di halaman Refleksi nanti']
        };
    } else if (/bising|berisik|rame|teman|ngobrol|suara|tetangga/.test(t)) {
        res = {
            kategori: '🔊 Gangguan Lingkungan',
            tips: `Untuk meredam "${text}", pakai earphone dan aktifkan playlist Deep Focus atau Peaceful Piano agar lingkungan belajarmu terasa lebih tenang.`,
            langkah: ['Gunakan earphone/headset', 'Putar musik fokus instrumental', 'Pindah posisi duduk jika memungkinkan']
        };
    } else {
        res = {
            kategori: '🎯 Distraksi Umum',
            tips: `Menyadari bahwa "${text}" mengganggumu adalah langkah pertama yang bagus. Alihkan kembali pandangan ke tugas utamamu dan tahan fokus sampai timer berbunyi.`,
            langkah: ['Tutup pemicu gangguan tersebut sekarang', 'Tentukan 1 target kecil untuk 10 menit ke depan', 'Lanjutkan sesi Pomodoro tanpa mengecek hal lain']
        };
    }

    if (repeatCount >= 2) {
        res.pola = `⚠️ Perhatian: distraksi serupa sudah tercatat ${repeatCount} kali. Coba singkirkan sumber gangguan ini sebelum memulai sesi berikutnya.`;
    }
    return res;
}

function analyzeDistractionsAI(latestText) {
    const box = document.getElementById('ai-coach-box');
    if (!box) return;
    const saved = (typeof readJSON === 'function') ? readJSON('fokusin_distractions', []) : [];
    const targetText = latestText || (saved.length > 0 ? (typeof saved[0] === 'string' ? saved[0] : (saved[0].text || '')) : '');

    if (!targetText) {
        box.innerHTML = `<p class="text-xs text-slate-500 dark:text-slate-400">Belum ada catatan distraksi yang terdeteksi. Pertahankan fokusmu—kalau muncul gangguan, catat di atas dan asisten pintar akan langsung memberi saran yang sesuai!</p>`;
        return;
    }

    const res = getSmartAdviceForDistraction(targetText, saved);
    const stepsHtml = res.langkah.map(s => `<li class="flex items-start gap-2"><span class="text-emerald-500 font-bold">✓</span><span>${escapeHtml(s)}</span></li>`).join('');
    const polaHtml = res.pola ? `<div class="mt-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 font-medium">${escapeHtml(res.pola)}</div>` : '';

    box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">${escapeHtml(res.kategori)}</span>
            <span class="text-[11px] text-slate-400">Total tercatat: ${saved.length} distraksi</span>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400">Merespons catatan: <strong class="text-slate-800 dark:text-slate-100">"${escapeHtml(targetText)}"</strong></p>
        <p class="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">💡 ${escapeHtml(res.tips)}</p>
        <ul class="text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-1">${stepsHtml}</ul>
        ${polaHtml}
    `;
}

// Auto-trigger smart coach whenever a distraction is added or deleted
if (typeof addDistraction === 'function') {
    const _origAddDistraction = addDistraction;
    addDistraction = function() {
        const input = document.getElementById('distraction-input');
        const val = input ? input.value.trim() : '';
        _origAddDistraction();
        if (val) analyzeDistractionsAI(val);
    };
}
if (typeof addFocusDistraction === 'function') {
    const _origAddFocusDistraction = addFocusDistraction;
    addFocusDistraction = function() {
        const input = document.getElementById('focus-distraction-input');
        const val = input ? input.value.trim() : '';
        _origAddFocusDistraction();
        if (val) analyzeDistractionsAI(val);
    };
}
if (typeof deleteDistraction === 'function') {
    const _origDeleteDistraction = deleteDistraction;
    deleteDistraction = function(index) {
        _origDeleteDistraction(index);
        analyzeDistractionsAI();
    };
}

// Sinkron otomatis statistik di Home jika ada perubahan dari halaman lain / tab lain
document.addEventListener('fokusin:sync', (e) => {
    if (typeof renderTodayStats === 'function') renderTodayStats();
    if (typeof renderFocusRecommendation === 'function') renderFocusRecommendation();
    if (typeof renderDistractions === 'function' && e.detail && e.detail.key === 'fokusin_distractions') {
        distractions = readJSON('fokusin_distractions', []);
        renderDistractions();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    if (window.self !== window.top) {
        const wrap = document.getElementById('home-spotify-iframe-wrap');
        const note = document.getElementById('home-spotify-shell-note');
        if (wrap) wrap.classList.add('hidden');
        if (note) note.classList.remove('hidden');
    }
});
