let notes = readJSON('fokusin_notes', []);
let noteView = localStorage.getItem('fokusin_note_view') || 'table';
let formHidden = false;

function persistNotes() {
    localStorage.setItem('fokusin_notes', JSON.stringify(notes));
}

function setNoteView(mode) {
    noteView = mode;
    localStorage.setItem('fokusin_note_view', mode);
    renderNotes();
}

function toggleNoteForm() {
    formHidden = !formHidden;
    const formPanel = document.getElementById('note-form-panel');
    const listPanel = document.getElementById('note-list-panel');
    const btn = document.getElementById('toggle-form-btn');
    if (!formPanel || !listPanel || !btn) return;
    if (formHidden) {
        formPanel.classList.add('hidden');
        listPanel.className = 'lg:col-span-12 min-w-0 flex flex-col transition-all duration-300';
        btn.textContent = '⇥ Tampilkan Form Catatan';
    } else {
        formPanel.classList.remove('hidden');
        listPanel.className = 'lg:col-span-8 min-w-0 flex flex-col transition-all duration-300';
        btn.textContent = '⇤ Sembunyikan Form';
    }
}

function saveNewNote() {
    const title = document.getElementById('note-title').value.trim();
    const content = document.getElementById('note-content').value.trim();
    if (!title || !content) {
        showToast('Judul dan isi catatan tidak boleh kosong.');
        return;
    }
    notes.unshift({ id: Date.now(), title, content, date: new Date().toLocaleDateString('id-ID') });
    persistNotes();
    document.getElementById('note-title').value = '';
    document.getElementById('note-content').value = '';
    renderNotes();
    showToast('Catatan baru berhasil disimpan.');
}

function openNoteModal(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    document.getElementById('edit-note-id').value = note.id;
    document.getElementById('edit-note-title').value = note.title;
    document.getElementById('edit-note-content').value = note.content;
    const modal = document.getElementById('note-edit-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('edit-note-title').focus();
}

function closeNoteModal() {
    const modal = document.getElementById('note-edit-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function updateNote() {
    const id = Number(document.getElementById('edit-note-id').value);
    const note = notes.find(n => n.id === id);
    if (note) {
        note.title = document.getElementById('edit-note-title').value.trim() || note.title;
        note.content = document.getElementById('edit-note-content').value.trim() || note.content;
        persistNotes();
        renderNotes();
        showToast('Perubahan catatan disimpan.');
    }
    closeNoteModal();
}

function deleteNoteFromModal() {
    if (!confirm('Hapus catatan ini?')) return;
    const id = Number(document.getElementById('edit-note-id').value);
    notes = notes.filter(n => n.id !== id);
    persistNotes();
    renderNotes();
    closeNoteModal();
    showToast('Catatan telah dihapus.');
}

function renderNotes() {
    const keyword = document.getElementById('note-search').value.toLowerCase();
    const container = document.getElementById('my-notes-list');
    const countEl = document.getElementById('notes-count');
    const tableBtn = document.getElementById('view-table-btn');
    const cardBtn = document.getElementById('view-card-btn');

    if (tableBtn && cardBtn) {
        tableBtn.className = 'px-2.5 py-1 rounded-lg transition ' + (noteView === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800');
        cardBtn.className = 'px-2.5 py-1 rounded-lg transition ' + (noteView === 'card' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800');
    }

    const shown = notes.filter(n =>
        n.title.toLowerCase().includes(keyword) || n.content.toLowerCase().includes(keyword));

    if (countEl) {
        countEl.textContent = notes.length ? `${shown.length} dari ${notes.length} catatan ditampilkan` : 'Belum ada catatan tersimpan';
    }

    if (shown.length === 0) {
        const msg = notes.length === 0
            ? 'Belum ada catatan di "Catatan Saya". Mulai tulis catatan pertamamu di panel kiri.'
            : 'Tidak ada catatan yang cocok dengan kata kunci pencarian.';
        container.innerHTML = `<div class="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 text-center text-sm text-slate-400 h-full flex items-center justify-center">${msg}</div>`;
        return;
    }

    if (noteView === 'table') {
        const rows = shown.map((note, idx) => `
            <tr class="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                <td class="px-4 py-3 text-xs text-slate-400 font-medium">${idx + 1}</td>
                <td class="px-4 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 max-w-[180px] truncate" title="${escapeHtml(note.title)}">${escapeHtml(note.title)}</td>
                <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 max-w-[300px] truncate" title="${escapeHtml(note.content)}">${escapeHtml(note.content)}</td>
                <td class="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">${escapeHtml(note.date)}</td>
                <td class="px-4 py-3 text-right whitespace-nowrap">
                    <button onclick="openNoteModal(${note.id})" class="px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-white rounded-lg transition">Edit / Hapus</button>
                </td>
            </tr>
        `).join('');

        container.innerHTML = `
            <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden h-full flex flex-col">
                <div class="overflow-x-auto overflow-y-auto thin-scroll max-h-[460px]">
                    <table class="w-full text-left border-collapse">
                        <thead class="sticky top-0 bg-slate-100 dark:bg-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 z-10">
                            <tr>
                                <th class="px-4 py-3 w-10">#</th>
                                <th class="px-4 py-3">Judul Catatan</th>
                                <th class="px-4 py-3">Isi Ringkas</th>
                                <th class="px-4 py-3">Tanggal</th>
                                <th class="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>`;
    } else {
        container.innerHTML = `<div class="grid gap-4 thin-scroll max-h-[460px] overflow-y-auto pr-1" style="grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));">` + shown.map(note => `
            <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 transition flex flex-col justify-between min-w-0">
                <div>
                    <h3 class="font-bold text-base mb-1 break-words">${escapeHtml(note.title)}</h3>
                    <p class="text-[11px] text-slate-400 mb-3">${escapeHtml(note.date)}</p>
                    <p class="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line break-words mb-4 line-clamp-3">${escapeHtml(note.content)}</p>
                </div>
                <button onclick="openNoteModal(${note.id})" class="self-end px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-white rounded-lg transition">Edit / Hapus</button>
            </div>
        `).join('') + `</div>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderNotes();
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNoteModal(); });
});
