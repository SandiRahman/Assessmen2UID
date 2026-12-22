// theme.js - Tema global, utilitas bersama, status login
// Dimuat di <head> supaya kelas dark/light terpasang sebelum halaman tampil (tanpa kedip).
(function () {
    const saved = localStorage.getItem('fokusin_theme') || 'dark';
    document.documentElement.classList.toggle('dark', saved === 'dark');
})();

function applyTheme() {
    const savedTheme = localStorage.getItem('fokusin_theme') || 'dark';
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
        toggleBtn.innerHTML = savedTheme === 'dark' ? '☀️ Light' : '🌙 Dark';
    }
}

function toggleGlobalTheme() {
    const current = localStorage.getItem('fokusin_theme') || 'dark';
    localStorage.setItem('fokusin_theme', current === 'dark' ? 'light' : 'dark');
    applyTheme();
    broadcastTheme();
}

// Kirim perubahan tema ke bingkai (iframe) dan halaman induk secara langsung
function broadcastTheme() {
    const msg = { type: 'FOKUSIN_THEME', theme: localStorage.getItem('fokusin_theme') || 'dark' };
    for (let i = 0; i < window.frames.length; i++) window.frames[i].postMessage(msg, '*');
    if (window.parent !== window) window.parent.postMessage(msg, '*');
}

addEventListener('message', e => {
    const d = e.data;
    if (!d || d.type !== 'FOKUSIN_THEME' || !['dark', 'light'].includes(d.theme)) return;
    if (d.theme === (document.documentElement.classList.contains('dark') ? 'dark' : 'light')) return;
    localStorage.setItem('fokusin_theme', d.theme);
    applyTheme();
    broadcastTheme();
});

// Sinkron tema antar-tab, dan saat kembali lewat tombol Back
addEventListener('storage', e => { if (e.key === 'fokusin_theme') applyTheme(); });
addEventListener('pageshow', () => applyTheme());

function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem('fokusin_user')) || null; }
    catch (e) { return null; }
}

function logoutUser() {
    localStorage.removeItem('fokusin_user');
    window.location.href = 'login.html';
}

// ---------- Utilitas bersama ----------
function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function readJSON(key, fallback) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return v === null || v === undefined ? fallback : v;
    } catch (e) { return fallback; }
}

function dateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function showToast(message) {
    let box = document.getElementById('toast-box');
    if (!box) {
        box = document.createElement('div');
        box.id = 'toast-box';
        box.setAttribute('role', 'status');
        box.setAttribute('aria-live', 'polite');
        box.className = 'fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-xs';
        document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = 'px-4 py-3 rounded-xl shadow-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium border border-slate-700 dark:border-slate-200';
    t.textContent = message;
    box.appendChild(t);
    setTimeout(() => t.remove(), 5000);
}

function beep() {
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctx();
        [0, 0.25, 0.5].forEach(offset => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.value = 880;
            gain.gain.value = 0.08;
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(ctx.currentTime + offset);
            osc.stop(ctx.currentTime + offset + 0.15);
        });
    } catch (e) { /* audio tidak tersedia */ }
}

// Catat sesi fokus yang selesai (dipakai timer, analytics, dan streak)
function logFocusSession(minutes) {
    const sessions = readJSON('fokusin_sessions', []);
    sessions.push({ date: dateKey(), minutes, ts: Date.now() });
    localStorage.setItem('fokusin_sessions', JSON.stringify(sessions));
    notifyDataChanged('fokusin_sessions');
    setEnergy(getEnergy() - Math.round(minutes * 0.4));
}

// Hitung streak hari beruntun (hari ini atau kemarin sebagai titik akhir)
function computeStreak() {
    const days = new Set(readJSON('fokusin_sessions', []).map(s => s.date));
    const cursor = new Date();
    if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (days.has(dateKey(cursor))) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
}

document.addEventListener('DOMContentLoaded', applyTheme);

// ---------- Baterai energi (dipakai semua halaman) ----------
function getEnergy() {
    const v = Number(localStorage.getItem('fokusin_energy') ?? 70);
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 70;
}
function setEnergy(v) {
    localStorage.setItem('fokusin_energy', Math.min(100, Math.max(0, Math.round(v))));
    document.dispatchEvent(new Event('energy'));
}
// Sinkron antar-tab
addEventListener('storage', e => {
    if (e.key === 'fokusin_energy') document.dispatchEvent(new Event('energy'));
});

// ---------- Sinkronisasi Real-Time Antar-Halaman (Home, Profile, Analytics, Tasks) ----------
function notifyDataChanged(key) {
    document.dispatchEvent(new CustomEvent('fokusin:sync', { detail: { key } }));
    try {
        if (window.self !== window.top) {
            window.top.postMessage({ type: 'FOKUSIN_DATA_CHANGED', key }, '*');
        }
    } catch (e) {}
}

window.addEventListener('storage', (e) => {
    if (['fokusin_sessions', 'fokusin_tasks', 'fokusin_notes', 'fokusin_distractions', 'fokusin_energy'].includes(e.key)) {
        document.dispatchEvent(new CustomEvent('fokusin:sync', { detail: { key: e.key } }));
    }
});

window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'FOKUSIN_DATA_CHANGED') {
        document.dispatchEvent(new CustomEvent('fokusin:sync', { detail: { key: e.data.key } }));
    }
});

function getGlobalStats() {
    const sessions = readJSON('fokusin_sessions', []);
    const tasks = readJSON('fokusin_tasks', []);
    const notes = readJSON('fokusin_notes', []);
    const dist = readJSON('fokusin_distractions', []);
    const todayKey = dateKey();
    const todaySessions = sessions.filter(s => s.date === todayKey);
    const todayMinutes = todaySessions.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
    const totalMinutes = sessions.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
    const doneTasks = tasks.filter(t => t.done).length;
    return {
        sessions, tasks, notes, dist,
        todaySessionsCount: todaySessions.length,
        todayMinutes,
        totalSessions: sessions.length,
        totalMinutes,
        doneTasks,
        totalTasks: tasks.length,
        pctTask: tasks.length ? Math.round((doneTasks / tasks.length) * 100) : 0,
        streak: computeStreak()
    };
}


// ===== Font global (berlaku di semua halaman) =====
(function () {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap';
    const style = document.createElement('style');
    style.textContent = `
        html body, html body button, html body input, html body select, html body textarea {
            font-family: 'Manrope', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
        }
        html body h1, html body h2, html body h3 { letter-spacing: -0.025em; font-weight: 700; }
        html body { letter-spacing: -0.006em; }
        html body p, html body span, html body a, html body button, html body input, html body textarea, html body select { line-height: 1.55; }
        html body .font-extrabold { font-weight: 800; }
        html body .font-bold { font-weight: 700; }
        html body .font-semibold { font-weight: 600; }
        #timer-display { letter-spacing: 0; font-variant-numeric: tabular-nums; }
    `;
    document.head.append(link, style);
})();

// ===== Alarm pengingat (berbunyi berulang sampai dimatikan) =====
let alarmCtx = null, alarmLoop = null, alarmStop = null;

function unlockAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!alarmCtx) alarmCtx = new Ctx();
    if (alarmCtx.state === 'suspended') alarmCtx.resume();
}
// Browser baru mengizinkan suara setelah ada klik atau ketikan
addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', unlockAudio);

function ringOnce() {
    if (!alarmCtx || alarmCtx.state !== 'running') return;
    [988, 1319, 988, 1319].forEach((freq, i) => {
        const t = alarmCtx.currentTime + i * 0.2;
        const osc = alarmCtx.createOscillator(), gain = alarmCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain); gain.connect(alarmCtx.destination);
        osc.start(t); osc.stop(t + 0.19);
    });
}

function stopAlarm() {
    clearInterval(alarmLoop);
    clearTimeout(alarmStop);
    alarmLoop = null;
    document.getElementById('alarm-box')?.remove();
}

function snoozeAlarm(title) {
    const d = new Date(Date.now() + 5 * 60000);
    const list = readJSON('fokusin_reminders', []);
    list.push({ id: Date.now(), date: dateKey(d), time: d.toTimeString().slice(0, 5), title, fired: false });
    localStorage.setItem('fokusin_reminders', JSON.stringify(list));
    notifyDataChanged('fokusin_reminders');
    stopAlarm();
    showToast('Alarm ditunda 5 menit.');
}

function startAlarm(title) {
    stopAlarm();
    unlockAudio();
    const box = document.createElement('div');
    box.id = 'alarm-box';
    box.setAttribute('role', 'alertdialog');
    box.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4';
    box.innerHTML = `<div class="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-6 text-center shadow-2xl">
        <p class="text-5xl mb-3">⏰</p>
        <h2 class="text-xl font-extrabold break-words">${escapeHtml(title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">Kalau belum ada suara, ketuk layar sekali.</p>
        <div class="flex gap-2 mt-5">
            <button type="button" id="alarm-snooze" class="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold">Tunda 5 menit</button>
            <button type="button" id="alarm-off" class="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold">Matikan</button>
        </div></div>`;
    document.body.appendChild(box);
    document.getElementById('alarm-off').onclick = stopAlarm;
    document.getElementById('alarm-snooze').onclick = () => snoozeAlarm(title);
    ringOnce();
    alarmLoop = setInterval(ringOnce, 1200);
    alarmStop = setTimeout(() => { clearInterval(alarmLoop); }, 60000);
}
