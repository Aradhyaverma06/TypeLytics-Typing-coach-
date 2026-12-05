const PASSAGES = [
  "Consistency beats intensity when learning any motor skill. Typing smoothly without rushing builds muscle memory that naturally raises your speed over time.",
  "Clean code reads like well written prose. Naming variables clearly and keeping functions focused saves hours of debugging for both you and your future teammates.",
  "Small daily improvements compound faster than most people expect. Tracking your weak spots turns mindless repetition into deliberate practice with measurable gains.",
  "Deep focus requires removing friction and distractions before you begin. When your attention stays anchored on one task, complex problems start to unfold effortlessly."
];

const WORD_BANK = [
  "practice", "rhythm", "quality", "typing", "focus", "stream", "craft", "quick",
  "velvet", "puzzle", "syntax", "kernel", "signal", "bright", "motion", "clever",
  "system", "vector", "matrix", "shadow", "window", "planet", "bridge", "factor",
  "growth", "zenith", "memory", "fluent", "bounce", "jungle", "export", "layout",
  "quartz", "oxygen", "wizard", "jacket", "vortex", "jigsaw", "zephyr", "fixing",
  "quiver", "exotic", "jockey", "zigzag", "voyage", "keypad", "waxing", "joyful",
  "liquid", "prefix", "breeze", "inject", "verdict", "knight", "whisky", "galaxy"
];

const STORAGE_KEY = "typepulse_history_v1";

// DOM Elements
const passageDisplay = document.getElementById("passage-display");
const typingBox = document.getElementById("typing-box");
const hiddenInput = document.getElementById("hidden-input");
const overlayText = document.getElementById("overlay-text");
const progressFill = document.getElementById("progress-fill");

const wpmCard = document.getElementById("wpm-card");
const goalBadge = document.getElementById("goal-badge");
const liveWpmEl = document.getElementById("live-wpm");
const liveTimerEl = document.getElementById("live-timer");
const liveAccuracyEl = document.getElementById("live-accuracy");
const liveStreakEl = document.getElementById("live-streak");

const passageSelect = document.getElementById("passage-select");
const timerSelect = document.getElementById("timer-select");
const targetWpmSelect = document.getElementById("target-wpm");
const btnWeakKeys = document.getElementById("btn-weak-keys");
const btnRestart = document.getElementById("btn-restart");
const btnRetry = document.getElementById("btn-retry");
const btnNextPassage = document.getElementById("btn-next-passage");
const btnClearHistory = document.getElementById("btn-clear-history");

const summarySection = document.getElementById("summary-section");
const sumWpm = document.getElementById("sum-wpm");
const sumAccuracy = document.getElementById("sum-accuracy");
const sumStreak = document.getElementById("sum-streak");
const sumErrors = document.getElementById("sum-errors");
const sessionErrorsList = document.getElementById("session-errors-list");

const lifetimeErrorsEl = document.getElementById("lifetime-errors");
const historyChartEl = document.getElementById("history-chart");
const historyBodyEl = document.getElementById("history-body");
const historyEmptyEl = document.getElementById("history-empty");

// Session State
let state = {
  passage: "",
  currentIndex: 0,
  started: false,
  isPaused: false,
  elapsedBeforePause: 0,
  lastResumeTime: null,
  timerId: null,
  duration: 30,
  isComplete: false,
  totalKeystrokes: 0,
  correctKeystrokes: 0,
  currentStreak: 0,
  longestStreak: 0,
  errorMap: {}
};

// --- Storage Helpers ---
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveAttempt(record) {
  const history = loadHistory();
  history.unshift(record);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 50)));
}

function formatKeyLabel(char) {
  return char === " " ? "SPACE" : char;
}

// --- Timing & Metrics ---
function getElapsedMs() {
  if (!state.started) return 0;
  const activeMs = state.lastResumeTime ? Date.now() - state.lastResumeTime : 0;
  return state.elapsedBeforePause + activeMs;
}

function calculateWpm() {
  const elapsedMs = getElapsedMs();
  // Smooth out the first 2 seconds to avoid artificial WPM spikes
  if (elapsedMs < 2000) return 0;
  const elapsedMin = elapsedMs / 60000;
  const correctChars = passageDisplay.querySelectorAll(".char.correct").length;
  return Math.round(correctChars / 5 / elapsedMin);
}

function calculateAccuracy() {
  if (state.totalKeystrokes === 0) return 100;
  return Math.round((state.correctKeystrokes / state.totalKeystrokes) * 1000) / 10;
}

function updateLiveMetrics() {
  const wpm = calculateWpm();
  const goal = Number(targetWpmSelect.value);

  liveWpmEl.textContent = wpm;
  liveAccuracyEl.textContent = calculateAccuracy();
  liveStreakEl.textContent = state.currentStreak;

  if (goal > 0) {
    const met = wpm >= goal && state.started;
    wpmCard.classList.toggle("goal-met", met);
    goalBadge.textContent = met ? "ON PACE" : `/ ${goal}`;
  } else {
    wpmCard.classList.remove("goal-met");
    goalBadge.textContent = "";
  }

  if (state.started) {
    const elapsedSec = Math.floor(getElapsedMs() / 1000);

    if (state.duration > 0) {
      const remaining = Math.max(state.duration - elapsedSec, 0);
      liveTimerEl.textContent = `${remaining}s`;
      progressFill.style.width = `${((state.duration - remaining) / state.duration) * 100}%`;

      if (remaining === 0 && !state.isComplete) {
        finishSession();
      }
    } else {
      liveTimerEl.textContent = `${elapsedSec}s`;
      progressFill.style.width = `${(state.currentIndex / state.passage.length) * 100}%`;
    }
  }
}

// --- Session Initialization ---
function getSelectedPassage() {
  const val = passageSelect.value;
  const base =
    val === "random"
      ? PASSAGES[Math.floor(Math.random() * PASSAGES.length)]
      : PASSAGES[Number(val)] || PASSAGES[0];

  // Auto-extend text in timed mode so fast typists don't run out
  const duration = Number(timerSelect.value);
  if (duration > 0) {
    const shuffled = [...PASSAGES].sort(() => Math.random() - 0.5);
    return [base, ...shuffled].join(" ");
  }
  return base;
}

function renderPassage() {
  passageDisplay.textContent = "";
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < state.passage.length; i++) {
    const span = document.createElement("span");
    span.className = i === 0 ? "char active" : "char";
    span.textContent = state.passage[i];
    fragment.appendChild(span);
  }
  passageDisplay.appendChild(fragment);
  typingBox.scrollTop = 0;
}

function startSession(customPassage = null) {
  clearInterval(state.timerId);

  const duration = Number(timerSelect.value);
  const text = customPassage || getSelectedPassage();

  state = {
    passage: text,
    currentIndex: 0,
    started: false,
    isPaused: false,
    elapsedBeforePause: 0,
    lastResumeTime: null,
    timerId: null,
    duration,
    isComplete: false,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    currentStreak: 0,
    longestStreak: 0,
    errorMap: {}
  };

  summarySection.classList.add("hidden");
  wpmCard.classList.remove("goal-met");
  overlayText.textContent = "Click or tap here to start typing";
  liveTimerEl.textContent = duration > 0 ? `${duration}s` : "0s";
  progressFill.style.width = "0%";

  renderPassage();
  updateLiveMetrics();

  hiddenInput.value = " ";
  hiddenInput.focus();
}

// --- Typing Input Handlers ---
function processCharacter(char) {
  if (state.isComplete) return;

  if (!state.started) {
    state.started = true;
    state.lastResumeTime = Date.now();
    state.timerId = setInterval(updateLiveMetrics, 400);
  }

  const spans = passageDisplay.children;
  const expectedChar = state.passage[state.currentIndex];
  const currentSpan = spans[state.currentIndex];

  state.totalKeystrokes++;
  currentSpan.classList.remove("active");

  if (char === expectedChar) {
    currentSpan.classList.add("correct");
    state.correctKeystrokes++;
    state.currentStreak++;
    if (state.currentStreak > state.longestStreak) {
      state.longestStreak = state.currentStreak;
    }
  } else {
    currentSpan.classList.add("incorrect");
    state.currentStreak = 0;
    const key = expectedChar.toLowerCase();
    state.errorMap[key] = (state.errorMap[key] || 0) + 1;
  }

  state.currentIndex++;

  if (state.currentIndex < state.passage.length) {
    const nextSpan = spans[state.currentIndex];
    nextSpan.classList.add("active");
    nextSpan.scrollIntoView({ block: "nearest" });
    updateLiveMetrics();
  } else {
    finishSession();
  }
}

function handleBackspace() {
  if (state.isComplete || state.currentIndex === 0) return;
  const spans = passageDisplay.children;
  spans[state.currentIndex]?.classList.remove("active");
  state.currentIndex--;
  spans[state.currentIndex].className = "char active";
  updateLiveMetrics();
}

// --- Completion & Summary ---
function finishSession() {
  state.isComplete = true;
  clearInterval(state.timerId);

  if (state.lastResumeTime) {
    state.elapsedBeforePause += Date.now() - state.lastResumeTime;
    state.lastResumeTime = null;
  }

  updateLiveMetrics();

  const wpm = calculateWpm();
  const accuracy = calculateAccuracy();
  const totalMistakes = state.totalKeystrokes - state.correctKeystrokes;
  const sortedErrors = Object.entries(state.errorMap).sort((a, b) => b[1] - a[1]);

  const record = {
    date: new Date().toISOString(),
    wpm,
    accuracy,
    longestStreak: state.longestStreak,
    errorMap: state.errorMap,
    topErrors: sortedErrors.slice(0, 4)
  };

  saveAttempt(record);
  renderSummary(record, totalMistakes, sortedErrors);
  renderDashboard();
}

function renderSummary(record, totalMistakes, sortedErrors) {
  sumWpm.textContent = `${record.wpm} WPM`;
  sumAccuracy.textContent = `${record.accuracy}%`;
  sumStreak.textContent = `${record.longestStreak} chars`;
  sumErrors.textContent = String(totalMistakes);

  sessionErrorsList.textContent = "";
  if (sortedErrors.length === 0) {
    const msg = document.createElement("span");
    msg.className = "empty-state";
    msg.textContent = "Flawless run — zero mistakes!";
    sessionErrorsList.appendChild(msg);
  } else {
    sortedErrors.slice(0, 6).forEach(([char, count]) => {
      const pill = document.createElement("div");
      pill.className = "key-pill";

      const keyStrong = document.createElement("strong");
      keyStrong.textContent = formatKeyLabel(char);

      const countSpan = document.createElement("span");
      countSpan.textContent = `${count}x`;

      pill.append(keyStrong, countSpan);
      sessionErrorsList.appendChild(pill);
    });
  }

  summarySection.classList.remove("hidden");
  summarySection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// --- Dashboard Rendering (XSS-Safe) ---
function renderDashboard() {
  const history = loadHistory();
  renderLifetimeErrors(history);
  renderWpmChart(history);
  renderHistoryTable(history);
}

function renderLifetimeErrors(history) {
  const aggregate = {};
  history.forEach((item) => {
    if (!item.errorMap) return;
    Object.entries(item.errorMap).forEach(([char, count]) => {
      aggregate[char] = (aggregate[char] || 0) + count;
    });
  });

  const sorted = Object.entries(aggregate)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  lifetimeErrorsEl.textContent = "";
  if (sorted.length === 0) {
    const p = document.createElement("p");
    p.className = "empty-state";
    p.textContent = "No mistyped letters recorded yet.";
    lifetimeErrorsEl.appendChild(p);
    return;
  }

  const maxCount = sorted[0][1];
  sorted.forEach(([char, count]) => {
    const pct = Math.max((count / maxCount) * 100, 12);

    const row = document.createElement("div");
    row.className = "bar-row";

    const keySpan = document.createElement("span");
    keySpan.className = "bar-key";
    keySpan.textContent = formatKeyLabel(char);

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${pct}%`;
    track.appendChild(fill);

    const countSpan = document.createElement("span");
    countSpan.className = "bar-count";
    countSpan.textContent = `${count}x`;

    row.append(keySpan, track, countSpan);
    lifetimeErrorsEl.appendChild(row);
  });
}

function renderWpmChart(history) {
  historyChartEl.textContent = "";
  const recent = history.slice(0, 10).reverse();

  if (recent.length === 0) {
    const p = document.createElement("p");
    p.className = "empty-state";
    p.textContent = "Your WPM trend will appear here.";
    historyChartEl.appendChild(p);
    return;
  }

  const maxWpm = Math.max(...recent.map((r) => r.wpm), 40);
  recent.forEach((item, idx) => {
    const heightPct = Math.max((item.wpm / maxWpm) * 100, 8);

    const col = document.createElement("div");
    col.className = "chart-col";

    const val = document.createElement("span");
    val.className = "chart-val";
    val.textContent = String(item.wpm);

    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.style.height = `${heightPct}%`;
    bar.title = `${item.wpm} WPM (${item.accuracy}%)`;

    const idxLabel = document.createElement("span");
    idxLabel.className = "chart-idx";
    idxLabel.textContent = `#${idx + 1}`;

    col.append(val, bar, idxLabel);
    historyChartEl.appendChild(col);
  });
}

function renderHistoryTable(history) {
  historyBodyEl.textContent = "";
  if (history.length === 0) {
    historyEmptyEl.classList.remove("hidden");
    return;
  }

  historyEmptyEl.classList.add("hidden");
  history.slice(0, 12).forEach((item) => {
    const tr = document.createElement("tr");

    // 1. Date
    const tdDate = document.createElement("td");
    tdDate.textContent = new Date(item.date).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    // 2. WPM
    const tdWpm = document.createElement("td");
    tdWpm.textContent = `${item.wpm} WPM`;

    // 3. Accuracy (color-coded pill)
    const tdAcc = document.createElement("td");
    const accSpan = document.createElement("span");
    const accClass =
      item.accuracy >= 90 ? "acc-high" : item.accuracy >= 75 ? "acc-mid" : "acc-low";
    accSpan.className = `acc-pill ${accClass}`;
    accSpan.textContent = `${item.accuracy}%`;
    tdAcc.appendChild(accSpan);

    // 4. Longest Streak
    const tdStreak = document.createElement("td");
    tdStreak.textContent = `${item.longestStreak} chars`;

    // 5. Top Missed Keys (keycap tags)
    const tdKeys = document.createElement("td");
    if (item.topErrors && item.topErrors.length > 0) {
      const wrap = document.createElement("div");
      wrap.className = "mini-keys";
      item.topErrors.forEach(([k, v]) => {
        const tag = document.createElement("span");
        tag.className = "mini-key";
        tag.textContent = `${formatKeyLabel(k)} ×${v}`;
        wrap.appendChild(tag);
      });
      tdKeys.appendChild(wrap);
    } else {
      tdKeys.textContent = "None";
    }

    tr.append(tdDate, tdWpm, tdAcc, tdStreak, tdKeys);
    historyBodyEl.appendChild(tr);
  });
}
// --- Smart Weak-Keys Drill Generator ---
function generateWeakKeysDrill() {
  const history = loadHistory();
  const aggregate = {};
  history.forEach((item) => {
    Object.entries(item.errorMap || {}).forEach(([char, count]) => {
      if (char !== " ") aggregate[char] = (aggregate[char] || 0) + count;
    });
  });

  const weakLetters = Object.entries(aggregate)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([char]) => char);

  if (weakLetters.length === 0) {
    alert("Complete at least one attempt with a few mistakes to unlock Weak Keys practice!");
    return;
  }

  const targeted = WORD_BANK.filter((word) =>
    weakLetters.some((letter) => word.includes(letter))
  );
  const pool = targeted.length >= 6 ? targeted : WORD_BANK;
  const wordCount = Number(timerSelect.value) > 0 ? 45 : 18;

  const drillWords = [];
  for (let i = 0; i < wordCount; i++) {
    drillWords.push(pool[Math.floor(Math.random() * pool.length)]);
  }

  startSession(drillWords.join(" "));
}

// --- Event Listeners ---
hiddenInput.addEventListener("input", (e) => {
  if (e.inputType === "deleteContentBackward") {
    handleBackspace();
  } else if (e.data) {
    for (const ch of e.data) {
      processCharacter(ch);
    }
  }
  hiddenInput.value = " ";
});

hiddenInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    startSession(state.passage);
  }
});

hiddenInput.addEventListener("blur", () => {
  if (state.started && !state.isComplete && !state.isPaused) {
    state.elapsedBeforePause += Date.now() - state.lastResumeTime;
    state.lastResumeTime = null;
    state.isPaused = true;
    clearInterval(state.timerId);
    overlayText.textContent = "Paused — click or tap to resume";
  }
});

hiddenInput.addEventListener("focus", () => {
  if (state.started && !state.isComplete && state.isPaused) {
    state.lastResumeTime = Date.now();
    state.isPaused = false;
    state.timerId = setInterval(updateLiveMetrics, 400);
  }
});

typingBox.addEventListener("click", () => hiddenInput.focus());
hiddenInput.addEventListener("paste", (e) => e.preventDefault());

passageSelect.addEventListener("change", () => startSession());
timerSelect.addEventListener("change", () => startSession());
targetWpmSelect.addEventListener("change", () => updateLiveMetrics());

btnRestart.addEventListener("click", () => startSession(state.passage));
btnRetry.addEventListener("click", () => startSession(state.passage));
btnNextPassage.addEventListener("click", () => {
  passageSelect.value = "random";
  startSession();
});
btnWeakKeys.addEventListener("click", generateWeakKeysDrill);

btnClearHistory.addEventListener("click", () => {
  if (confirm("Clear all saved typing history?")) {
    localStorage.removeItem(STORAGE_KEY);
    renderDashboard();
  }
});

// Initialize App
renderDashboard();
startSession();