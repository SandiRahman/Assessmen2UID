let tasks = readJSON('fokusin_tasks', []);
let currentFilter = 'all';
const priorityRank = { 'Tinggi': 1, 'Sedang': 2, 'Rendah': 3 };
const priorityBadge = {
    'Tinggi': 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-300/60 dark:border-rose-700/50',
    'Sedang': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/50',
    'Rendah': 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 border border-sky-300/60 dark:border-sky-700/50'
};
const priorityIcon = { 'Tinggi': '🔴', 'Sedang': '🟡', 'Rendah': '🔵' };

function selectPriority(level) {
    document.getElementById('task-priority').value = level;
    const activeStyles = {
        'Tinggi': 'border-rose-500 bg-rose-500/10 shadow-sm',
        'Sedang': 'border-amber-500 bg-amber-500/10 shadow-sm',
        'Rendah': 'border-sky-500 bg-sky-500/10 shadow-sm'
    };
    const idleStyles = 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60';
    document.querySelectorAll('.prio-btn').forEach(btn => {
        const p = btn.dataset.priority;
        const base = 'prio-btn text-left p-3 rounded-xl border-2 transition ';
        btn.className = base + (p === level ? activeStyles[p] : idleStyles);
    });
}

function saveTasks() {
    localStorage.setItem('fokusin_tasks', JSON.stringify(tasks));
    if (typeof notifyDataChanged === 'function') notifyDataChanged('fokusin_tasks');
}

function addTask() {
    const input = document.getElementById('task-input');
    const priority = document.getElementById('task-priority').value;
    const title = input.value.trim();
    if (!title) {
        showToast('Mohon tuliskan nama tugas terlebih dahulu.');
        return;
    }
    tasks.push({ id: Date.now(), title, priority, done: false });
    saveTasks();
    input.value = '';
    renderTasks();
    showToast('Tugas baru berhasil ditambahkan.');
}

function setFilter(f) {
    currentFilter = f;
    renderTasks();
}

function toggleTaskDone(id) {
    const task = tasks.find(t => t.id === id);
    if (task) task.done = !task.done;
    saveTasks();
    renderTasks();
}

function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    document.getElementById('edit-task-id').value = task.id;
    document.getElementById('edit-task-title').value = task.title;
    document.getElementById('edit-task-priority').value = task.priority;
    const modal = document.getElementById('edit-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('edit-task-title').focus();
}

function closeEditModal() {
    const modal = document.getElementById('edit-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function saveTaskEdit() {
    const id = Number(document.getElementById('edit-task-id').value);
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.title = document.getElementById('edit-task-title').value.trim() || task.title;
        task.priority = document.getElementById('edit-task-priority').value;
        saveTasks();
        renderTasks();
        showToast('Perubahan tugas disimpan.');
    }
    closeEditModal();
}

function deleteTaskFromModal() {
    if (!confirm('Yakin ingin menghapus tugas ini?')) return;
    const id = Number(document.getElementById('edit-task-id').value);
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    closeEditModal();
    showToast('Tugas telah dihapus.');
}

function renderTasks() {
    const keyword = document.getElementById('search-task').value.toLowerCase();
    const container = document.getElementById('task-list');
    container.innerHTML = '';

    document.querySelectorAll('#filter-group button').forEach(btn => {
        const on = btn.dataset.filter === currentFilter;
        btn.className = 'px-3 py-1.5 rounded-lg ' + (on ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800');
    });

    const doneCount = tasks.filter(t => t.done).length;
    document.getElementById('task-summary').textContent =
        tasks.length ? `${tasks.length - doneCount} tugas belum selesai • ${doneCount} tugas selesai` : '';

    const sorted = tasks
        .filter(t => t.title.toLowerCase().includes(keyword))
        .filter(t => currentFilter === 'all' || (currentFilter === 'done' ? t.done : !t.done))
        .sort((a, b) => (a.done - b.done) || (priorityRank[a.priority] - priorityRank[b.priority]) || (a.id - b.id));

    if (sorted.length === 0) {
        const msg = tasks.length === 0
            ? `<div class="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 text-center">
                   <div class="text-4xl mb-3">✅</div>
                   <h3 class="font-bold text-base mb-1">Belum Ada Tugas</h3>
                   <p class="text-sm text-slate-500 dark:text-slate-400">Tambahkan tugas pertama Anda di formulir atas dan pilih prioritasnya.</p>
               </div>`
            : `<p class="text-center text-sm text-slate-400 py-8">Tidak ada tugas yang cocok dengan pencarian atau filter ini.</p>`;
        container.innerHTML = msg;
        return;
    }

    sorted.forEach(task => {
        const div = document.createElement('div');
        div.className = 'flex flex-wrap justify-between items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800' + (task.done ? ' opacity-65' : '');
        div.innerHTML = `
            <div class="flex items-center gap-3 min-w-0">
                <span class="px-2.5 py-1 text-xs font-bold rounded-full shrink-0 ${priorityBadge[task.priority]}">${priorityIcon[task.priority] || ''} ${task.priority}</span>
                <span class="text-sm font-medium break-words ${task.done ? 'line-through text-slate-400' : ''}">${escapeHtml(task.title)}</span>
            </div>
            <div class="flex items-center gap-2">
                <button onclick="openEditModal(${task.id})" title="Ubah atau hapus tugas ini" class="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-white transition">Ubah</button>
                <button onclick="toggleTaskDone(${task.id})" title="Tandai status selesai" class="px-3.5 py-1.5 text-xs font-semibold rounded-lg ${task.done ? 'bg-slate-500 hover:bg-slate-400' : 'bg-emerald-600 hover:bg-emerald-500'} text-white transition">
                    ${task.done ? 'Batalkan' : 'Selesai'}
                </button>
            </div>
        `;
        container.appendChild(div);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    selectPriority('Tinggi');
    renderTasks();
    document.getElementById('task-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') addTask();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeEditModal(); });
});
