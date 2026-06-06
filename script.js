const STORAGE_KEY = 'brutalist_todos';
let tasks = [];
let filter = 'all';
let dragSrcIndex = null;

// ── localStorage ──────────────────────────────────────────────────────────────
function load() {
  try { tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { tasks = []; }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ── CRUD ──────────────────────────────────────────────────────────────────────
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function addTask(text) {
  text = text.trim();
  if (!text) return;
  tasks.unshift({ id: uid(), text, done: false, created: Date.now() });
  save(); render();
}

function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; save(); render(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save(); render();
}

function updateTask(id, newText) {
  newText = newText.trim();
  const t = tasks.find(t => t.id === id);
  if (t && newText) { t.text = newText; save(); }
  render();
}

function clearDone() {
  tasks = tasks.filter(t => !t.done);
  save(); render();
}

// ── Filter ────────────────────────────────────────────────────────────────────
function filtered() {
  if (filter === 'active') return tasks.filter(t => !t.done);
  if (filter === 'done')   return tasks.filter(t => t.done);
  return tasks;
}

// ── Render ────────────────────────────────────────────────────────────────────
function render() {
  const list  = document.getElementById('task-list');
  const empty = document.getElementById('empty-state');
  const stats = document.getElementById('stats');

  const total  = tasks.length;
  const done   = tasks.filter(t => t.done).length;
  stats.innerHTML = `${total - done} remaining<br>${done} completed<br>${total} total`;

  const items = filtered();
  list.innerHTML = '';
  empty.style.display = items.length === 0 ? 'block' : 'none';

  items.forEach(task => {
    const realIndex = tasks.indexOf(task);
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');
    li.draggable = true;
    li.dataset.id = task.id;
    li.dataset.realIndex = realIndex;

    // Checkbox
    const chk = document.createElement('button');
    chk.className = 'check-btn';
    chk.textContent = task.done ? '✓' : '';
    chk.addEventListener('click', () => toggleTask(task.id));

    // Text
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;
    span.addEventListener('dblclick', () => {
      const input = document.createElement('input');
      input.className = 'edit-input';
      input.value = task.text;
      li.replaceChild(input, span);
      input.focus(); input.select();
      function commit() { updateTask(task.id, input.value || task.text); }
      input.addEventListener('blur', commit);
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') input.blur();
        if (e.key === 'Escape') { input.value = task.text; input.blur(); }
      });
    });

    // Delete
    const del = document.createElement('button');
    del.className = 'delete-btn';
    del.textContent = '✕';
    del.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(chk); li.appendChild(span); li.appendChild(del);

    // Drag & Drop
    li.addEventListener('dragstart', e => {
      dragSrcIndex = realIndex;
      e.dataTransfer.effectAllowed = 'move';
      setTimeout(() => li.style.opacity = '0.4', 0);
    });
    li.addEventListener('dragend', () => { li.style.opacity = ''; render(); });
    li.addEventListener('dragover', e => { e.preventDefault(); li.classList.add('drag-over'); });
    li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
    li.addEventListener('drop', e => {
      e.preventDefault(); li.classList.remove('drag-over');
      if (dragSrcIndex === null || dragSrcIndex === realIndex) return;
      const moved = tasks.splice(dragSrcIndex, 1)[0];
      tasks.splice(parseInt(li.dataset.realIndex), 0, moved);
      dragSrcIndex = null;
      save(); render();
    });

    list.appendChild(li);
  });
}

// ── Event Listeners ───────────────────────────────────────────────────────────
document.getElementById('add-btn').addEventListener('click', () => {
  const inp = document.getElementById('task-input');
  addTask(inp.value); inp.value = ''; inp.focus();
});

document.getElementById('task-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') { addTask(e.target.value); e.target.value = ''; }
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

document.getElementById('clear-done').addEventListener('click', clearDone);

// ── Init ──────────────────────────────────────────────────────────────────────
load();
render();