const RING_CIRCUMFERENCE = 2 * Math.PI * 90;

const state = {
  mode: 'focus',
  totalSeconds: 25 * 60,
  remaining: 25 * 60,
  running: false,
  intervalId: null,
  sessionsToday: 0,
};

const els = {
  modeBtns: document.querySelectorAll('.mode-btn'),
  ringProgress: document.getElementById('ringProgress'),
  timeDisplay: document.getElementById('timeDisplay'),
  startBtn: document.getElementById('startBtn'),
  resetBtn: document.getElementById('resetBtn'),
  sessionCount: document.getElementById('sessionCount'),
  streak: document.getElementById('streak'),
  taskForm: document.getElementById('taskForm'),
  taskInput: document.getElementById('taskInput'),
  taskList: document.getElementById('taskList'),
  taskProgress: document.getElementById('taskProgress'),
  clearDone: document.getElementById('clearDone'),
  dingSound: document.getElementById('dingSound'),
};

els.ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;

// ---------- Storage helpers ----------
const todayKey = () => new Date().toISOString().slice(0, 10);

function loadData() {
  return JSON.parse(localStorage.getItem('focusApp') || '{}');
}

function saveData(data) {
  localStorage.setItem('focusApp', JSON.stringify(data));
}

function getTasksForToday() {
  const data = loadData();
  return (data.tasksByDay && data.tasksByDay[todayKey()]) || [];
}

function saveTasksForToday(tasks) {
  const data = loadData();
  data.tasksByDay = data.tasksByDay || {};
  data.tasksByDay[todayKey()] = tasks;
  saveData(data);
}

function getSessionsToday() {
  const data = loadData();
  return (data.sessionsByDay && data.sessionsByDay[todayKey()]) || 0;
}

function incrementSessionsToday() {
  const data = loadData();
  data.sessionsByDay = data.sessionsByDay || {};
  const key = todayKey();
  data.sessionsByDay[key] = (data.sessionsByDay[key] || 0) + 1;
  saveData(data);
  return data.sessionsByDay[key];
}

function updateStreak() {
  const data = loadData();
  const sessionsByDay = data.sessionsByDay || {};
  let streak = 0;
  let cursor = new Date();
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (sessionsByDay[key] && sessionsByDay[key] > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  els.streak.textContent = `🔥 ${streak} day streak`;
}

// ---------- Timer ----------
function setMode(mode, mins) {
  state.mode = mode;
  state.totalSeconds = mins * 60;
  state.remaining = mins * 60;
  pauseTimer();
  updateDisplay();
  els.modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));

  const colors = { focus: '#ff6b5b', short: '#4ade80', long: '#5b8cff' };
  els.ringProgress.style.stroke = colors[mode];
}

function updateDisplay() {
  const mins = Math.floor(state.remaining / 60);
  const secs = state.remaining % 60;
  els.timeDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress = 1 - state.remaining / state.totalSeconds;
  els.ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
}

function tick() {
  state.remaining--;
  updateDisplay();
  if (state.remaining <= 0) {
    completeTimer();
  }
}

function startTimer() {
  if (state.running) return;
  state.running = true;
  els.startBtn.textContent = 'Pause';
  state.intervalId = setInterval(tick, 1000);
}

function pauseTimer() {
  state.running = false;
  els.startBtn.textContent = 'Start';
  clearInterval(state.intervalId);
}

function completeTimer() {
  pauseTimer();
  els.dingSound.play().catch(() => {});
  if (state.mode === 'focus') {
    const count = incrementSessionsToday();
    els.sessionCount.textContent = `Sessions completed today: ${count}`;
    updateStreak();
  }
  state.remaining = 0;
  updateDisplay();
  setTimeout(() => {
    const currentBtn = document.querySelector('.mode-btn.active');
    setMode(currentBtn.dataset.mode, Number(currentBtn.dataset.mins));
  }, 1500);
}

function resetTimer() {
  pauseTimer();
  state.remaining = state.totalSeconds;
  updateDisplay();
}

els.modeBtns.forEach(btn => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode, Number(btn.dataset.mins)));
});

els.startBtn.addEventListener('click', () => {
  state.running ? pauseTimer() : startTimer();
});

els.resetBtn.addEventListener('click', resetTimer);

// ---------- Tasks ----------
function renderTasks() {
  const tasks = getTasksForToday();
  els.taskList.innerHTML = '';

  if (tasks.length === 0) {
    els.taskList.innerHTML = '<li class="empty-state">No tasks yet. Add one above 👆</li>';
  }

  tasks.forEach((task, idx) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');
    li.innerHTML = `
      <input type="checkbox" ${task.done ? 'checked' : ''} data-idx="${idx}" />
      <span class="task-text">${escapeHtml(task.text)}</span>
      <button class="del-btn" data-idx="${idx}">✕</button>
    `;
    els.taskList.appendChild(li);
  });

  const done = tasks.filter(t => t.done).length;
  els.taskProgress.textContent = `${done} / ${tasks.length} done`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

els.taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = els.taskInput.value.trim();
  if (!text) return;
  const tasks = getTasksForToday();
  tasks.push({ text, done: false });
  saveTasksForToday(tasks);
  els.taskInput.value = '';
  renderTasks();
});

els.taskList.addEventListener('click', (e) => {
  const idx = e.target.dataset.idx;
  if (idx === undefined) return;
  const tasks = getTasksForToday();

  if (e.target.matches('input[type="checkbox"]')) {
    tasks[idx].done = e.target.checked;
    saveTasksForToday(tasks);
    renderTasks();
  } else if (e.target.matches('.del-btn')) {
    tasks.splice(idx, 1);
    saveTasksForToday(tasks);
    renderTasks();
  }
});

els.clearDone.addEventListener('click', () => {
  const tasks = getTasksForToday().filter(t => !t.done);
  saveTasksForToday(tasks);
  renderTasks();
});

// ---------- Init ----------
function init() {
  setMode('focus', 25);
  els.sessionCount.textContent = `Sessions completed today: ${getSessionsToday()}`;
  updateStreak();
  renderTasks();
}

init();
