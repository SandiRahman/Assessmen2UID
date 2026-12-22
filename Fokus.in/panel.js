// panel.js - Konten pelengkap unik & berbeda untuk setiap halaman (tanpa duplikasi bar energi)
document.addEventListener('DOMContentLoaded', () => {
    const main = document.querySelector('main');
    if (!main) return;
    const isHome = !!document.getElementById('energy-range');
    if (isHome) return;

    const navScript = document.querySelector('script[src="nav.js"]');
    const active = (navScript && navScript.dataset.active) ? navScript.dataset.active : '';
    const card = 'bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm';
    const width = (main.className.match(/max-w-\S+/) || ['max-w-6xl'])[0];

    let html = '';

    if (active === 'tasks') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8 grid gap-4 sm:grid-cols-2">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">📌 Cara Menentukan Prioritas</h2>
                <ul class="text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                    <li>• <strong>Tinggi:</strong> Tenggat dekat atau sangat menentukan nilai/proyek.</li>
                    <li>• <strong>Sedang:</strong> Penting dikerjakan minggu ini, belum mendesak hari ini.</li>
                    <li>• <strong>Rendah:</strong> Tugas tambahan yang bisa dikerjakan saat waktu luang.</li>
                </ul>
            </div>
            <div class="${card} flex flex-col justify-between">
                <div>
                    <h2 class="font-bold text-sm mb-2">💡 Tips Anti Menunda</h2>
                    <p class="text-xs text-slate-600 dark:text-slate-300">Pecah tugas besar menjadi langkah kecil yang bisa selesai dalam 25 menit. Setelah itu, nyalakan timer di halaman Beranda.</p>
                </div>
                <a href="Home.html" class="mt-3 inline-block text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">Buka Pengatur Waktu Fokus →</a>
            </div>
        </section>`;
    } else if (active === 'studynotes') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8 grid gap-4 sm:grid-cols-2">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">✍️ Format Catatan Efektif</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Gunakan judul yang spesifik (misalnya nama mata kuliah &amp; pertemuan) agar catatan mudah dicari kembali menjelang ujian.</p>
            </div>
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">🔍 Fungsi Pencarian &amp; Ubah</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Ketik kata kunci di kotak pencarian untuk menyaring catatan. Klik tombol <strong>Edit / Hapus</strong> pada kartu catatan jika ingin memperbarui isi.</p>
            </div>
        </section>`;
    } else if (active === 'studygroup') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8 grid gap-4 sm:grid-cols-2">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">🤝 Cara Belajar Bareng yang Efektif</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Tentukan tujuan sesi terlebih dahulu, misalnya menyelesaikan 1 fitur, 1 rangkuman, atau 20 soal latihan agar room lebih fokus.</p>
            </div>
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">⏱️ Rekomendasi Format Sesi</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Gunakan 25 menit fokus, 5 menit jeda, lalu akhiri dengan review singkat hasil belajar tiap peserta.</p>
            </div>
        </section>`;
    } else if (active === 'notulen') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8 grid gap-4 sm:grid-cols-2">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">📋 Susunan Notulen yang Rapi</h2>
                <ul class="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <li>1. Topik utama yang dibahas</li>
                    <li>2. Keputusan akhir rapat</li>
                    <li>3. Pembagian tugas &amp; batas waktu</li>
                </ul>
            </div>
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">✏️ Cara Mengubah Notulen</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Salah ketik judul atau ingin menambah poin baru? Klik tombol <strong>Ubah</strong> pada daftar notulen di atas, lalu pilih <strong>Simpan Perubahan</strong>.</p>
            </div>
        </section>`;
    } else if (active === 'analytics') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-3">📊 Grafik Fokus 7 Hari Terakhir</h2>
                <div id="week" class="flex items-end gap-2 h-28"></div>
                <p id="week-text" class="mt-2 text-xs text-slate-500 dark:text-slate-400"></p>
            </div>
        </section>`;
    } else if (active === 'streak') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8">
            <div class="${card} flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 class="font-bold text-sm mb-1">🔥 Cara Menjaga Streak</h2>
                    <p class="text-xs text-slate-600 dark:text-slate-300">Tidak perlu sesi panjang. Selesaikan minimal <strong>1 sesi fokus</strong> setiap hari agar rekor terus bertambah.</p>
                </div>
                <a href="Home.html" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">Mulai Sesi Fokus</a>
            </div>
        </section>`;
    } else if (active === 'break') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8 grid gap-4 sm:grid-cols-3 text-xs">
            <div class="${card}"><strong class="block text-sm mb-1">👀 Mata Lelah</strong>Lihat objek sejauh 6 meter selama 20 detik.</div>
            <div class="${card}"><strong class="block text-sm mb-1">💧 Dehidrasi</strong>Minum 1 gelas air putih di sela waktu belajar.</div>
            <div class="${card}"><strong class="block text-sm mb-1">🧘 Bahu Tegang</strong>Putar bahu perlahan ke belakang 5 kali.</div>
        </section>`;
    } else if (active === 'reflection') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">🪞 Pertanyaan Pemantik Refleksi</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Bingung mau menulis apa? Coba jawab singkat: <em>"Hal apa yang paling membuat saya fokus hari ini, dan gangguan apa yang perlu saya hindari besok?"</em></p>
            </div>
        </section>`;
    } else if (active === 'reminder') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-2">🔔 Tips Pengingat Belajar</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300">Pilih jam belajar yang sama setiap hari agar terbentuk kebiasaan rutin. Izinkan notifikasi peramban agar peringatan muncul tepat waktu.</p>
            </div>
        </section>`;
    } else if (active === 'profile') {
        html = `
        <section class="w-full ${width} mx-auto px-4 sm:px-6 pb-8 grid gap-4 sm:grid-cols-2">
            <div class="${card}">
                <h2 class="font-bold text-sm mb-1.5">🎯 Misi &amp; Fokus Belajar</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300 mb-3">Tetapkan satu kebiasaan belajar yang ingin Anda kuasai minggu ini agar progres lebih terukur.</p>
                <div class="flex flex-wrap gap-2 text-[11px] font-semibold">
                    <span class="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">⏱️ Konsisten 25m/hari</span>
                    <span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">📚 Catatan Rapi</span>
                    <span class="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">🔥 Jaga Rekor</span>
                </div>
            </div>
            <div class="${card}">
                <h2 class="font-bold text-sm mb-1.5">🔒 Penyimpanan &amp; Privasi Lokal</h2>
                <p class="text-xs text-slate-600 dark:text-slate-300 mb-3">Seluruh sesi fokus, daftar tugas, dan catatan Anda tersimpan aman langsung di peramban Anda.</p>
                <div class="flex items-center justify-between text-xs bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl">
                    <span class="text-slate-500 dark:text-slate-400">Status Sinkronisasi</span>
                    <span class="font-semibold text-emerald-500">● Aktif di Perangkat Ini</span>
                </div>
            </div>
        </section>`;
    }

    if (html) main.insertAdjacentHTML('afterend', html);

    // Grafik khusus halaman Analytics
    const weekBox = document.getElementById('week');
    if (weekBox) {
        const sessions = (typeof readJSON === 'function') ? readJSON('fokusin_sessions', []) : [];
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const label = d.toLocaleDateString('id-ID', { weekday: 'short' });
            const mins = sessions.filter(s => s.date === key).reduce((a, s) => a + (Number(s.minutes) || 0), 0);
            days.push({ label, mins });
        }
        const max = Math.max(25, ...days.map(d => d.mins));
        const total = days.reduce((a, d) => a + d.mins, 0);
        weekBox.innerHTML = days.map(d => {
            const h = Math.max(8, Math.round((d.mins / max) * 100));
            return `<div class="flex-1 flex flex-col items-center gap-1">
                <div class="w-full rounded-t-md ${d.mins > 0 ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-800'}" style="height:${h}%" title="${d.mins} menit"></div>
                <span class="text-[10px] text-slate-500">${d.label}</span>
            </div>`;
        }).join('');
        document.getElementById('week-text').textContent =
            total > 0 ? `Total waktu fokus 7 hari terakhir: ${total} menit.` : 'Belum ada sesi fokus tercatat minggu ini.';
    }
});
