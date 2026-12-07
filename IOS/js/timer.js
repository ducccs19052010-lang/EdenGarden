/**
 * Vườn Eden – Timer Floating Mini Widget Logic
 * Key LocalStorage: 'eden-roadmap-v4-state'
 * Strict Immutability Mode: Tách biệt hoàn toàn, không đụng vào core logic của index.html.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'eden-roadmap-v4-state';
  const ACTIVE_TASK_KEY = 'activeTaskId';

  // SVG Lucide Icons chuẩn 14px cho baseline cân đối
  const ICON_PLAY = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
  const ICON_PAUSE = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
  const ICON_SUN = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const ICON_MOON = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

  // Safely import Electron IPC if available
  let ipcRenderer = null;
  try {
    if (typeof window !== 'undefined' && window.require) {
      ipcRenderer = window.require('electron').ipcRenderer;
    }
  } catch (err) {
    console.warn('IPC Renderer không khả dụng (chạy ở browser mode)', err);
  }

  // DOM Elements
  const $ = selector => document.querySelector(selector);
  const elCard = $('#timer-card');
  const elGoalBadge = $('#goal-badge');
  const elGoalDot = $('#goal-dot');
  const elGoalName = $('#goal-name');
  const elTaskTitle = $('#task-title');
  const elTaskEstPrefix = $('#task-est-prefix');
  const elTaskEst = $('#task-est');
  const elHabitMinBadge = $('#habit-min-badge');
  const elTaskActual = $('#task-actual');
  const elTimerDisplay = $('#timer-display');
  const elTimerStatus = $('#timer-status');
  const elTimerProgress = $('#timer-progress');
  const elTimerMinMarker = $('#timer-min-marker');
  const elBtnStartPause = $('#btn-start-pause');
  const elSpIcon = $('#sp-icon');
  const elSpLabel = $('#sp-label');
  const elBtnDone = $('#btn-done');
  const elDoneBtnLabel = $('#done-btn-label');
  const elBtnReset = $('#btn-reset');
  const elBtnClose = $('#btn-close');
  const elBtnThemeToggle = $('#btn-theme-toggle');
  const elThemeIcon = $('#theme-icon');
  const elToast = $('#toast');
  const elToastMsg = $('#toast-msg');
  const elToastIcon = $('#toast-icon');

  // Overrun Action Modal Elements
  const elModalOverrun = $('#modal-overrun');
  const elOverrunTimeBadge = $('#overrun-time-badge');
  const elBtnCloseOverrunView = $('#btn-close-overrun-view');
  const elOverrunMainOptions = $('#overrun-main-options');
  const elBtnOverrunComplete = $('#btn-overrun-complete');
  const elBtnShowPauseView = $('#btn-show-pause-view');
  const elOverrunPauseView = $('#overrun-pause-view');
  const elBtnCancelPauseView = $('#btn-cancel-pause-view');
  const elInputCheckpointNote = $('#input-checkpoint-note');
  const elBtnConfirmPauseRollover = $('#btn-confirm-pause-rollover');
  const elInputExtendCustom = $('#input-extend-custom');
  const elBtnExtendCustom = $('#btn-extend-custom');
  let isOverrunModalDismissed = false;

  // Break Mode & Config Elements
  const elBtnBreakConfig = $('#btn-break-config');
  const elBreakConfigLabel = $('#break-config-label');
  const elPopupBreakConfig = $('#popup-break-config');
  const elBtnCloseBreakPopup = $('#btn-close-break-popup');
  const elInputCustomBreakMins = $('#input-custom-break-mins');
  const elBtnSaveCustomBreak = $('#btn-save-custom-break');
  const elBtnTriggerManualBreak = $('#btn-trigger-manual-break');

  const elViewBreakMode = $('#view-break-mode');
  const elBtnCloseBreakView = $('#btn-close-break-view');
  const elBreakContextBadge = $('#break-context-badge');
  const elBreakContextIcon = $('#break-context-icon');
  const elBreakContextText = $('#break-context-text');
  const elBreakTimerDisplay = $('#break-timer-display');
  const elBreakTimerStatus = $('#break-timer-status');
  const elBtnBreakAdd1m = $('#btn-break-add-1m');
  const elBtnBreakAdd5m = $('#btn-break-add-5m');
  const elBreakTimerProgress = $('#break-timer-progress');
  const elBtnBreakStartPause = $('#btn-break-start-pause');
  const elBreakSpIcon = $('#break-sp-icon');
  const elBreakSpLabel = $('#break-sp-label');
  const elBtnBreakNextTask = $('#btn-break-next-task');
  const elBreakNextLabel = $('#break-next-label');

  // Pre-session Checklist (Focus Ritual) Elements & State
  const elModalChecklist = $('#modal-timer-checklist');
  const elTcReadyView = $('#tc-ready-view');
  const elTcContextBadge = $('#tc-context-badge');
  const elTcCountdownBadge = $('#tc-countdown-badge');
  const elTcCountdownBar = $('#tc-countdown-bar');
  const elTcLaunchBanner = $('#tc-launch-banner');
  const elTcLaunchSec = $('#tc-launch-sec');
  const elBtnTcSettings = $('#btn-tc-settings');
  const elBtnTcClose = $('#btn-tc-close');
  const elTcItemsList = $('#tc-items-list');
  const elTcProgressText = $('#tc-progress-text');
  const elBtnTcSkip = $('#btn-tc-skip');
  const elBtnTcStart = $('#btn-tc-start');

  const elTcEditorView = $('#tc-editor-view');
  const elBtnTcEditorBack = $('#btn-tc-editor-back');
  const elTcEditorBucketSelect = $('#tc-editor-bucket-select');
  const elBtnTcEditorDelTag = $('#btn-tc-editor-del-tag');
  const elTcEditorCountdown = $('#tc-editor-countdown');
  const elBtnTcEditorSaveCd = $('#btn-tc-editor-save-cd');
  const elTcEditorNewTag = $('#tc-editor-new-tag');
  const elBtnTcEditorCreateTag = $('#btn-tc-editor-create-tag');
  const elTcEditorNewItem = $('#tc-editor-new-item');
  const elBtnTcEditorAddItem = $('#btn-tc-editor-add-item');
  const elTcEditorItemsList = $('#tc-editor-items-list');
  const elBtnTcEditorReset = $('#btn-tc-editor-reset');
  const elBtnTcEditorDone = $('#btn-tc-editor-done');

  let hasCompletedChecklistForSession = false;
  let timerChecklistCheckedIds = new Set();
  let isTcEditorOpen = false;
  let tcEditorBucketKey = 'default';
  let tcEditingItemId = null;
  let tcCountdownTimer = null;
  let tcPhase = 'idle'; // 'idle' | 'prep' | 'launch'
  let tcTotalSec = 30;
  let tcRemainingSec = 30;
  let tcLaunchRemainingSec = 3;

  // Pause / Close Checkpoint Modal Elements & State
  const elModalPauseCheckpoint = $('#modal-pause-checkpoint');
  const elCpModalTitle = $('#cp-modal-title');
  const elCpModalSub = $('#cp-modal-sub');
  const elBtnCpBack = $('#btn-cp-back');
  const elCpTaskName = $('#cp-task-name');
  const elCpElapsedLabel = $('#cp-elapsed-label');
  const elInputPauseCheckpoint = $('#input-pause-checkpoint');
  const elBtnCpRollover = $('#btn-cp-rollover');
  const elBtnCpSkipOrClose = $('#btn-cp-skip-or-close');
  const elBtnCpSave = $('#btn-cp-save');
  let cpModalMode = 'pause'; // 'pause' | 'close'

  // Break State
  const BREAK_DURATION_KEY = 'eden_break_duration_mins';
  let currentGoalBadgeMeta = null;
  let defaultBreakMins = 5;
  let isBreakModeActive = false;
  let isBreakRunning = false;
  let breakTotalSeconds = 300;
  let breakSecondsRemaining = 300;
  let breakInterval = null;
  let breakStartTimestamp = null;

  // Timer State (Delta-time tracking chuẩn xác chống trôi giờ)
  let currentTaskId = null;
  let timerSeconds = 0;
  let lastCommittedSeconds = 0; // Số giây của phiên hiện tại đã được chốt và lưu vào task
  let timerInterval = null;
  let startTimestamp = null;
  let isRunning = false;

  const SESSION_KEY_PREFIX = 'eden_timer_session_';
  const SYNC_META_KEY = 'eden_last_sync_meta';
  let cachedTaskEstMin = null;
  let cachedTaskActualSec = 0;
  let cachedDayCutoffHour = 0;
  let cachedIsHabit = false;
  let cachedHabitTargetMin = 0;
  let cachedHabitMinMin = 0;

  function resolveCutoffHour(stateOverride = null) {
    const src = stateOverride && stateOverride.streakSettings;
    if (src && src.dayCutoffHour !== undefined) {
      const n = Number(src.dayCutoffHour);
      if (Number.isFinite(n)) return Math.max(0, Math.min(6, Math.round(n)));
    }
    return cachedDayCutoffHour;
  }

  function getTodayLocalIso(stateOverride = null) {
    const cutoff = resolveCutoffHour(stateOverride);
    const now = new Date();
    if (cutoff > 0) {
      now.setHours(now.getHours() - cutoff);
    }
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  }

  function parseHabitIdFromTarget(targetId) {
    return (typeof targetId === 'string' && targetId.startsWith('habit:')) ? targetId.slice(6) : null;
  }

  function syncCachedTaskMeta(taskOrMeta) {
    if (!taskOrMeta) {
      cachedTaskEstMin = null;
      cachedTaskActualSec = 0;
      cachedIsHabit = false;
      cachedHabitTargetMin = 0;
      cachedHabitMinMin = 0;
      return;
    }
    const est = Number(taskOrMeta.estMin ?? taskOrMeta.min ?? taskOrMeta.targetMin);
    cachedTaskEstMin = est > 0 ? est : 30;
    cachedTaskActualSec = typeof taskOrMeta.actualSec === 'number'
      ? taskOrMeta.actualSec
      : (Number(taskOrMeta.actualMin) || 0) * 60;
    if (taskOrMeta.isHabit !== undefined) {
      cachedIsHabit = Boolean(taskOrMeta.isHabit);
      cachedHabitTargetMin = cachedIsHabit ? (Number(taskOrMeta.targetMin ?? taskOrMeta.estLabelMin) || 0) : 0;
      cachedHabitMinMin = cachedIsHabit ? Math.max(0, Number(taskOrMeta.minMin) || 0) : 0;
    }
  }

  function syncHabitTimerControls(currentTotalSec) {
    if (!elBtnDone) return;
    const curMin = currentTotalSec > 0 ? Math.max(1, Math.round(currentTotalSec / 60)) : 0;
    if (!cachedIsHabit || cachedHabitTargetMin <= 0) {
      if (elDoneBtnLabel) elDoneBtnLabel.textContent = 'Hoàn thành';
      elBtnDone.title = 'Hoàn thành mục tiêu và chốt thời gian';
      return;
    }
    if (curMin >= cachedHabitTargetMin) {
      if (elDoneBtnLabel) elDoneBtnLabel.textContent = 'Hoàn thành';
      elBtnDone.title = `Đã đủ mục tiêu ${cachedHabitTargetMin}′ · Bấm để hoàn thành hôm nay`;
    } else if (cachedHabitMinMin > 0 && curMin >= cachedHabitMinMin) {
      if (elDoneBtnLabel) elDoneBtnLabel.textContent = 'Chốt Tối thiểu';
      elBtnDone.title = `Đã đạt mốc tối thiểu (${curMin}/${cachedHabitMinMin}′) · Giữ chuỗi & nhận +10 Công khóa`;
    } else {
      if (elDoneBtnLabel) elDoneBtnLabel.textContent = 'Lưu & Dừng';
      const needText = cachedHabitMinMin > 0 ? `${cachedHabitMinMin}′ tối thiểu` : `${cachedHabitTargetMin}′ mục tiêu`;
      elBtnDone.title = `Chưa đạt mốc ${needText} · Bấm để lưu ${curMin}′ và dừng phiên (không đánh dấu xong hết)`;
    }
  }

  function findTargetItem(state, targetId, todayIso = getTodayLocalIso(state)) {
    if (!state) return null;
    const habitId = parseHabitIdFromTarget(targetId);
    if (habitId && Array.isArray(state.habits)) {
      const h = state.habits.find(x => String(x.id) === String(habitId));
      if (!h) return null;
      const log = (h.logs && h.logs[todayIso]) ? h.logs[todayIso] : { done: false, min: 0, sec: 0 };
      const actMin = Math.max(0, Number(log.min) || 0);
      const actSec = typeof log.sec === 'number' ? Math.max(0, log.sec) : actMin * 60;
      const rawEst = Number(h.targetMin) || 0;
      const rawMinMin = Math.max(0, Number(h.minMin) || 0);
      return {
        isHabit: true,
        habit: h,
        habitId: h.id,
        title: h.title || 'Thói quen',
        estMin: rawEst > 0 ? rawEst : 30,
        estLabelMin: rawEst,
        targetMin: rawEst,
        minMin: (rawEst > 1 && rawMinMin > 0) ? Math.min(rawEst - 1, rawMinMin) : 0,
        actualMin: actMin,
        actualSec: actSec,
        badgeMeta: { name: 'Thói quen', color: h.color || '#10b981', hasGoal: true }
      };
    }
    if (!Array.isArray(state.tasks)) return null;
    const t = state.tasks.find(x => String(x.id) === String(targetId));
    if (!t) return null;
    const goals = Array.isArray(state.goals) ? state.goals : [];
    const matchedGoal = goals.find(g => g.id === t.g);
    const rawEst = Number(t.min) || 0;
    return {
      isHabit: false,
      task: t,
      title: t.title || 'Nhiệm vụ không tên',
      estMin: rawEst > 0 ? rawEst : 30,
      estLabelMin: rawEst,
      actualMin: Math.max(0, Number(t.actualMin) || 0),
      actualSec: typeof t.actualSec === 'number' ? Math.max(0, t.actualSec) : (Number(t.actualMin) || 0) * 60,
      badgeMeta: matchedGoal
        ? { name: matchedGoal.name || 'Mục tiêu', color: matchedGoal.c || '', hasGoal: true }
        : { name: t.g ? 'Mục tiêu chung' : 'Việc tự do', color: '', hasGoal: !!t.g }
    };
  }

  function resolveCachedEstMin() {
    if (cachedTaskEstMin !== null) return cachedTaskEstMin;
    const state = getRoadmapState();
    const targetInfo = findTargetItem(state, currentTaskId);
    if (targetInfo) syncCachedTaskMeta(targetInfo);
    return cachedTaskEstMin !== null ? cachedTaskEstMin : 30;
  }

  function writeSyncHint(kind = 'full', extra = {}) {
    try {
      localStorage.setItem(SYNC_META_KEY, JSON.stringify({
        kind,
        ts: Date.now(),
        ...extra
      }));
    } catch (e) {}
  }

  // --- TIMER PERSISTENT SESSION HELPERS ---
  function getSessionStorageKey(taskId) {
    return `${SESSION_KEY_PREFIX}${taskId}`;
  }

  function getSavedSession(taskId) {
    if (!taskId) return null;
    try {
      const raw = localStorage.getItem(getSessionStorageKey(taskId));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.error('Không thể đọc timer session từ localStorage:', e);
      return null;
    }
  }

  function saveCurrentSession(taskId, seconds, running) {
    if (!taskId) return;
    try {
      const sessionData = {
        taskId: String(taskId),
        date: getTodayLocalIso(),
        seconds: Math.max(0, Math.floor(seconds || 0)),
        isRunning: !!running,
        lastHeartbeat: Date.now()
      };
      localStorage.setItem(getSessionStorageKey(taskId), JSON.stringify(sessionData));
    } catch (e) {
      console.error('Không thể lưu timer session vào localStorage:', e);
    }
  }

  function clearSavedSession(taskId) {
    if (!taskId) return;
    try {
      localStorage.removeItem(getSessionStorageKey(taskId));
    } catch (e) {
      // Ignored
    }
  }

  // --- LOCALSTORAGE HELPERS ---
  function getRoadmapState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const rawCut = Number(parsed && parsed.streakSettings && parsed.streakSettings.dayCutoffHour);
      if (Number.isFinite(rawCut)) {
        cachedDayCutoffHour = Math.max(0, Math.min(6, Math.round(rawCut)));
      }
      return parsed;
    } catch (e) {
      console.error('Không thể đọc dữ liệu roadmap từ localStorage:', e);
      return null;
    }
  }

  function saveRoadmapState(state, hintKind = 'full', hintExtra = {}) {
    try {
      writeSyncHint(hintKind, hintExtra);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Không thể ghi dữ liệu roadmap vào localStorage:', e);
    }
  }

  // --- GET ACTIVE TASK ID ---
  function resolveActiveTaskId() {
    // 1. Kiểm tra query parameters từ URL (?taskId=...)
    const params = new URLSearchParams(window.location.search);
    const paramId = params.get('taskId');
    if (paramId) return paramId;

    // 2. Kiểm tra localStorage activeTaskId
    const storedId = localStorage.getItem(ACTIVE_TASK_KEY);
    if (storedId) return storedId;

    return null;
  }

  function checkDailyStreakMilestone(state, todayIso) {
    try {
      if (!state) return false;
      const goalMin = (window.EdenStore && typeof window.EdenStore.getStreakGoalForDate === 'function')
        ? window.EdenStore.getStreakGoalForDate(todayIso, state.streakSettings)
        : Math.max(1, Number(state.streakSettings && state.streakSettings.dailyGoalMin) || 15);
      const taskMinToday = (Array.isArray(state.tasks) ? state.tasks : []).reduce((sum, t) => {
        if (!t) return sum;
        if (t.dailyActualMin && typeof t.dailyActualMin === 'object' && Object.keys(t.dailyActualMin).length > 0) {
          return sum + Math.max(0, Number(t.dailyActualMin[todayIso]) || 0);
        }
        return sum + (t.d === todayIso ? Math.max(0, Number(t.actualMin) || 0) : 0);
      }, 0);
      const habitMinToday = (Array.isArray(state.habits) ? state.habits : []).reduce((sum, h) => {
        if (!h || !h.logs || typeof h.logs !== 'object') return sum;
        const l = h.logs[todayIso];
        return sum + (l ? Math.max(0, Number(l.min) || 0) : 0);
      }, 0);
      const totalTodayMin = taskMinToday + habitMinToday;
      if (totalTodayMin >= goalMin && localStorage.getItem('eden_streak_celebrated_date') !== todayIso) {
        localStorage.setItem('eden_streak_celebrated_date', todayIso);
        return true;
      }
    } catch (e) {}
    return false;
  }

  // --- CHỐT & LƯU THỜI GIAN THỰC TẾ VÀO TASK / HABIT (AUTO-COMMIT / PERSISTENCE) ---
  let justCelebratedStreak = false;

  function commitElapsedTime(suppressStreakToast = false, opts = {}) {
    const progressOnly = Boolean(opts && opts.progressOnly);
    // Nếu timer đang chạy, cập nhật số giây chính xác tuyệt đối theo Date.now()
    let currentTotalSeconds = timerSeconds;
    if (isRunning && startTimestamp) {
      currentTotalSeconds = Math.floor((Date.now() - startTimestamp) / 1000);
      timerSeconds = currentTotalSeconds;
    }

    // Tính số giây mới phát sinh kể từ lần chốt trước
    const deltaSeconds = currentTotalSeconds - lastCommittedSeconds;
    if (deltaSeconds <= 0) return 0;

    const state = getRoadmapState();
    const todayIso = getTodayLocalIso(state);
    const targetInfo = findTargetItem(state, currentTaskId, todayIso);
    if (!targetInfo) return 0;

    const prevActualMin = targetInfo.actualMin;
    let newActualMin = 0;
    let newActualSec = 0;

    if (targetInfo.isHabit) {
      const h = targetInfo.habit;
      if (!h.logs || typeof h.logs !== 'object') h.logs = {};
      const curLog = (h.logs[todayIso] && typeof h.logs[todayIso] === 'object')
        ? h.logs[todayIso]
        : { done: false, skipped: false, min: 0, sec: 0, count: 0 };
      const curSec = typeof curLog.sec === 'number' ? curLog.sec : (Number(curLog.min) || 0) * 60;
      newActualSec = curSec + deltaSeconds;
      newActualMin = Math.max(newActualSec > 0 ? 1 : 0, Math.round(newActualSec / 60));
      h.logs[todayIso] = {
        done: Boolean(curLog.done || (h.targetMin > 0 && newActualMin >= h.targetMin)),
        skipped: newActualMin > 0 ? false : Boolean(curLog.skipped),
        min: newActualMin,
        sec: newActualSec,
        count: Number(curLog.count) || 0,
        ...(typeof curLog.checkpointNote === 'string' && curLog.checkpointNote.trim()
          ? { checkpointNote: curLog.checkpointNote.trim() }
          : {})
      };
      syncCachedTaskMeta({ estMin: targetInfo.estMin, actualMin: newActualMin, actualSec: newActualSec });
    } else {
      const task = targetInfo.task;
      if (!task.dailyActualSec || typeof task.dailyActualSec !== 'object') {
        task.dailyActualSec = {};
      }
      if (!task.dailyActualMin || typeof task.dailyActualMin !== 'object') {
        task.dailyActualMin = {};
      }
      task.dailyActualSec[todayIso] = (Number(task.dailyActualSec[todayIso]) || 0) + deltaSeconds;
      task.dailyActualMin[todayIso] = Math.max(task.dailyActualSec[todayIso] > 0 ? 1 : 0, Math.round(task.dailyActualSec[todayIso] / 60));

      if (typeof task.actualSec !== 'number') {
        task.actualSec = prevActualMin * 60;
      }
      task.actualSec += deltaSeconds;
      task.actualMin = Math.max(task.actualSec > 0 ? 1 : 0, Math.round(task.actualSec / 60));
      newActualMin = task.actualMin;
      newActualSec = task.actualSec;
      syncCachedTaskMeta(task);
    }

    // Lưu lại vào localStorage kèm hint phân biệt nhịp timer vs thay đổi cấu trúc
    const didMinChange = newActualMin !== prevActualMin;
    saveRoadmapState(state, progressOnly ? 'timer_progress' : 'full', {
      taskId: currentTaskId,
      habitId: targetInfo.isHabit ? targetInfo.habitId : null,
      actualMin: newActualMin,
      didMinChange
    });

    // Kiểm tra và thông báo nếu vừa chạm ngưỡng giữ chuỗi hôm nay
    if (checkDailyStreakMilestone(state, todayIso)) {
      justCelebratedStreak = true;
      if (!suppressStreakToast) {
        showToast('🔥 Đã đạt mục tiêu giữ chuỗi hôm nay!', '🔥', 2400);
      }
    }

    // Cập nhật mốc đã chốt
    lastCommittedSeconds = currentTotalSeconds;

    // Lưu session tương ứng
    saveCurrentSession(currentTaskId, currentTotalSeconds, isRunning);

    // Cập nhật hiển thị số phút đã làm trên giao diện widget mini
    if (elTaskActual) {
      elTaskActual.textContent = `${newActualMin}′`;
    }

    // Cập nhật thanh tiến độ
    updateProgressBar();

    // Thông báo cho các cửa sổ khác (dùng timer-progress gọn nhẹ khi đang đếm liên tục)
    if (ipcRenderer) {
      try {
        if (progressOnly) {
          ipcRenderer.send('timer-progress', {
            taskId: currentTaskId,
            habitId: targetInfo.isHabit ? targetInfo.habitId : null,
            actualMin: newActualMin,
            didMinChange
          });
        } else {
          ipcRenderer.send('task-updated');
        }
      } catch (e) {
        // Ignored
      }
    } else if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
      try { window.parent.postMessage({ type: 'eden-timer-updated' }, '*'); } catch (e) {}
    }

    return deltaSeconds;
  }

  // --- THANH TIẾN ĐỘ ĐỘNG (DYNAMIC PROGRESS BAR) ---
  function updateProgressBar() {
    if (!elTimerProgress) return;
    const estMin = resolveCachedEstMin();
    const estSeconds = Math.max(60, estMin * 60);

    // Tổng số giây đã làm thực tế (dùng cache trong RAM, không parse localStorage mỗi giây)
    const currentTotalSec = Math.max(timerSeconds, cachedTaskActualSec + (timerSeconds - lastCommittedSeconds));

    const pct = Math.min(100, Math.round((currentTotalSec / estSeconds) * 100));
    elTimerProgress.style.width = `${pct}%`;

    // Tự động chuyển màu: Xanh ngọc lam khi chưa vượt mốc; chuyển sang đỏ cam san hô nhấp nháy khi vượt thời gian ước tính ban đầu
    if (currentTotalSec > estSeconds) {
      elTimerProgress.className = 'h-full bg-[#E55353] dark:bg-[#F87171] animate-pulse rounded-full transition-all duration-300';
    } else {
      elTimerProgress.className = 'h-full bg-[#2DD4BF] dark:bg-[#2DD4BF] rounded-full transition-all duration-300';
    }
    syncHabitTimerControls(currentTotalSec);
  }

  // --- LOAD & RENDER TASK INFO ---
  function loadTaskData(options = {}) {
    const opts = (options && typeof options === 'object') ? options : {};
    closeTimerChecklistModal(true);
    closePauseCheckpointModal(true);
    hasCompletedChecklistForSession = !!opts.autoStart;
    timerChecklistCheckedIds.clear();

    currentTaskId = resolveActiveTaskId();
    const state = getRoadmapState();

    if (!state) {
      applyTheme('dark');
      elTaskTitle.textContent = 'Chưa tải được dữ liệu';
      return;
    }

    // Apply Theme (defaulting to EdTech Dark Mode on v2 upgrade)
    const effectiveTheme = state.uiThemeVersion !== 2 ? 'dark' : (state.theme || 'dark');
    applyTheme(effectiveTheme);

    const todayIso = getTodayLocalIso(state);
    let targetInfo = currentTaskId !== null && currentTaskId !== undefined
      ? findTargetItem(state, currentTaskId, todayIso)
      : null;

    // Fallback nếu không thấy ID chỉ định: lấy task chưa xong đầu tiên
    if (!targetInfo && Array.isArray(state.tasks) && state.tasks.length > 0) {
      const fallbackTask = state.tasks.find(t => t.s !== 'done') || state.tasks[0];
      if (fallbackTask) {
        currentTaskId = fallbackTask.id;
        localStorage.setItem(ACTIVE_TASK_KEY, String(fallbackTask.id));
        targetInfo = findTargetItem(state, currentTaskId, todayIso);
      }
    }

    if (!targetInfo) {
      elTaskTitle.textContent = Array.isArray(state.tasks) && state.tasks.length === 0
        ? 'Chưa có nhiệm vụ nào'
        : 'Không tìm thấy nhiệm vụ';
      return;
    }

    currentGoalBadgeMeta = targetInfo.badgeMeta;

    // Cập nhật giao diện Task / Habit
    elTaskTitle.textContent = targetInfo.title;
    elTaskTitle.title = targetInfo.title;
    if (elTaskEstPrefix) {
      elTaskEstPrefix.textContent = targetInfo.isHabit ? 'Mục tiêu' : 'Ước tính';
    }
    elTaskEst.textContent = `${targetInfo.estLabelMin}′`;
    if (elHabitMinBadge) {
      if (targetInfo.isHabit && targetInfo.minMin > 0) {
        elHabitMinBadge.textContent = `Tối thiểu ${targetInfo.minMin}′`;
        elHabitMinBadge.classList.remove('hidden');
      } else {
        elHabitMinBadge.textContent = '';
        elHabitMinBadge.classList.add('hidden');
      }
    }
    if (elTimerMinMarker) {
      if (targetInfo.isHabit && targetInfo.minMin > 0 && targetInfo.estMin > 0 && targetInfo.minMin < targetInfo.estMin) {
        const minPct = Math.max(5, Math.min(95, Math.round((targetInfo.minMin / targetInfo.estMin) * 100)));
        elTimerMinMarker.style.left = `${minPct}%`;
        elTimerMinMarker.title = `Mốc tối thiểu ngày bận: ${targetInfo.minMin}′`;
        elTimerMinMarker.classList.remove('hidden');
      } else {
        elTimerMinMarker.classList.add('hidden');
      }
    }
    elTaskActual.textContent = `${targetInfo.actualMin}′`;

    updateGoalBadgeColors();

    // --- PHỤC HỒI PHIÊN BẤM GIỜ TÍCH LŨY (PERSISTENT TIMER SESSION RESTORATION) ---
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    isRunning = false;
    startTimestamp = null;

    const rawSession = getSavedSession(currentTaskId);
    // Với thói quen hằng ngày, chỉ khôi phục session của đúng ngày hôm nay
    const savedSession = (rawSession && (!targetInfo.isHabit || !rawSession.date || rawSession.date === todayIso))
      ? rawSession
      : null;
    const baseSec = targetInfo.actualSec;

    let initialSeconds = 0;

    if (savedSession && typeof savedSession.seconds === 'number' && savedSession.seconds > 0) {
      initialSeconds = Math.max(savedSession.seconds, baseSec);

      // Nếu app bị tắt/crash đột ngột khi phiên chạy có số giây lớn hơn bản lưu:
      if (initialSeconds > baseSec) {
        const diffSec = initialSeconds - baseSec;
        if (targetInfo.isHabit) {
          const h = targetInfo.habit;
          if (!h.logs || typeof h.logs !== 'object') h.logs = {};
          const curLog = (h.logs[todayIso] && typeof h.logs[todayIso] === 'object') ? h.logs[todayIso] : { done: false, skipped: false, min: 0, sec: 0, count: 0 };
          const nextMin = Math.max(initialSeconds > 0 ? 1 : 0, Math.round(initialSeconds / 60));
          h.logs[todayIso] = {
            done: Boolean(curLog.done || (h.targetMin > 0 && nextMin >= h.targetMin)),
            skipped: nextMin > 0 ? false : Boolean(curLog.skipped),
            min: nextMin,
            sec: initialSeconds,
            count: Number(curLog.count) || 0,
            ...(typeof curLog.checkpointNote === 'string' && curLog.checkpointNote.trim()
              ? { checkpointNote: curLog.checkpointNote.trim() }
              : {})
          };
          targetInfo.actualMin = nextMin;
          targetInfo.actualSec = initialSeconds;
        } else {
          const task = targetInfo.task;
          task.actualSec = initialSeconds;
          task.actualMin = Math.max(task.actualSec > 0 ? 1 : 0, Math.round(task.actualSec / 60));
          if (!task.dailyActualSec || typeof task.dailyActualSec !== 'object') task.dailyActualSec = {};
          if (!task.dailyActualMin || typeof task.dailyActualMin !== 'object') task.dailyActualMin = {};
          task.dailyActualSec[todayIso] = (Number(task.dailyActualSec[todayIso]) || 0) + diffSec;
          task.dailyActualMin[todayIso] = Math.max(task.dailyActualSec[todayIso] > 0 ? 1 : 0, Math.round(task.dailyActualSec[todayIso] / 60));
          targetInfo.actualMin = task.actualMin;
          targetInfo.actualSec = task.actualSec;
        }

        saveRoadmapState(state);
        elTaskActual.textContent = `${targetInfo.actualMin}′`;
        if (ipcRenderer) {
          try { ipcRenderer.send('task-updated'); } catch (e) {}
        }
      }
    } else if (baseSec > 0) {
      initialSeconds = baseSec;
    }

    timerSeconds = initialSeconds;
    lastCommittedSeconds = initialSeconds;
    syncCachedTaskMeta(targetInfo);

    updateTimerDisplay();
    updateProgressBar();
    updateBreakConfigLabel();

    if (elViewBreakMode && !isBreakModeActive) {
      elViewBreakMode.classList.add('hidden');
    }

    // Tắt focus glow nếu có
    if (elCard) {
      elCard.classList.remove('ring-1', 'ring-[#2DD4BF]', 'dark:ring-[#2DD4BF]/60');
    }

    if (timerSeconds > 0) {
      // Đã có thời gian bấm trước đó: Sẵn sàng ở trạng thái TẠM DỪNG (ĐÃ LƯU) để bấm "Tiếp tục"
      elTimerStatus.textContent = 'TẠM DỪNG (ĐÃ LƯU)';
      elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#B45309] dark:text-[#FBBF24]';
      elSpLabel.textContent = 'Tiếp tục';
      elSpIcon.innerHTML = ICON_PLAY;
      elBtnStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] shadow-sm dark:shadow-none';
      elBtnReset.classList.remove('hidden');
    } else {
      // Chưa bấm giây nào: SẴN SÀNG để bấm "Bắt đầu"
      elTimerStatus.textContent = 'SẴN SÀNG';
      elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]';
      elSpLabel.textContent = 'Bắt đầu';
      elSpIcon.innerHTML = ICON_PLAY;
      elBtnStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] shadow-sm dark:shadow-none';
      elBtnReset.classList.add('hidden');
    }

    if (opts.autoStart) {
      hasCompletedChecklistForSession = true;
      startTimer();
    }
  }

  // --- PRE-SESSION CHECKLIST (FOCUS RITUAL ON TIMER WINDOW) ---
  function escHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function getFreshStore() {
    if (typeof window !== 'undefined' && window.EdenStore) {
      if (typeof window.EdenStore.load === 'function') {
        window.EdenStore.load();
      }
      return window.EdenStore;
    }
    return null;
  }

  function renderTimerChecklistReadyView() {
    const store = getFreshStore();
    const resolved = (store && typeof store.getRitualChecklistForTask === 'function')
      ? store.getRitualChecklistForTask(currentTaskId)
      : { bucketKey: 'default', label: 'Mặc định', isDefault: true, items: [] };

    if (elTcContextBadge) {
      elTcContextBadge.textContent = resolved.isDefault ? 'Mặc định' : `#${resolved.label}`;
    }

    if (elTcItemsList) {
      if (!resolved.items.length) {
        elTcItemsList.innerHTML = `<div class="rounded-lg border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] p-2.5 text-center text-[11px] text-[#52605D] dark:text-[#94A3B8]">Chưa có mục nào. Bấm ⚙️ để thêm hoặc Enter để bắt đầu.</div>`;
      } else {
        elTcItemsList.innerHTML = resolved.items.map((item, idx) => {
          const checked = timerChecklistCheckedIds.has(item.id);
          return `
            <button type="button" data-tc-item-id="${escHtml(item.id)}"
                    class="w-full text-left flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[11px] transition ${checked ? 'border-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38]/75 dark:border-[#2DD4BF]/50' : 'border-[#DCE5E2] bg-[#F5F6F2]/75 hover:border-[#2DD4BF]/60 dark:border-[#2A3B38] dark:bg-[#141D1B]'}">
              <span class="flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${checked ? 'bg-[#0D3B38] border-[#0D3B38] text-[#2DD4BF] dark:bg-[#2DD4BF] dark:border-[#2DD4BF] dark:text-[#121817]' : 'bg-[#FFFFFF] border-[#DCE5E2] text-transparent dark:bg-[#121817] dark:border-[#2A3B38]'}">✓</span>
              <span class="flex-1 font-medium leading-tight truncate ${checked ? 'line-through opacity-75' : ''}" title="${escHtml(item.text)}">${escHtml(item.text)}</span>
              ${idx < 9 ? `<span class="text-[9px] font-mono px-1 rounded bg-[#FFFFFF] dark:bg-[#1A2422] border border-[#DCE5E2] dark:border-[#2A3B38] text-[#52605D] dark:text-[#94A3B8] shrink-0">${idx + 1}</span>` : ''}
            </button>
          `;
        }).join('');
      }
    }

    if (elTcProgressText) {
      const done = resolved.items.filter(it => timerChecklistCheckedIds.has(it.id)).length;
      elTcProgressText.textContent = `${done}/${resolved.items.length} · Không bắt buộc`;
    }
  }

  function renderTimerChecklistEditorView() {
    const store = getFreshStore();
    if (!store) return;
    const rituals = store.getFocusRituals();
    if (tcEditorBucketKey !== 'default' && !rituals.tags[tcEditorBucketKey]) {
      tcEditorBucketKey = 'default';
    }

    if (elTcEditorBucketSelect) {
      const optsHtml = [
        `<option value="default">Mặc định (${rituals.default.length})</option>`,
        ...Object.entries(rituals.tags).map(([k, v]) => `<option value="${escHtml(k)}">#${escHtml(v.label)} (${(v.items || []).length})</option>`)
      ].join('');
      elTcEditorBucketSelect.innerHTML = optsHtml;
      elTcEditorBucketSelect.value = tcEditorBucketKey;
    }

    if (elBtnTcEditorDelTag) {
      elBtnTcEditorDelTag.classList.toggle('hidden', tcEditorBucketKey === 'default');
    }

    const cdSec = rituals.countdownSec || 30;
    if (elTcEditorCountdown) elTcEditorCountdown.value = cdSec;
    document.querySelectorAll('.tc-cd-preset').forEach(btn => {
      const active = Number(btn.dataset.tcCd) === cdSec;
      btn.className = `tc-cd-preset rounded border px-1.5 py-0.5 font-mono font-semibold ${active ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF]' : 'border-[#DCE5E2] dark:border-[#2A3B38] text-[#52605D] dark:text-[#94A3B8]'}`;
    });

    const activeItems = tcEditorBucketKey === 'default'
      ? rituals.default
      : (rituals.tags[tcEditorBucketKey]?.items || []);

    if (elTcEditorItemsList) {
      if (!activeItems.length) {
        elTcEditorItemsList.innerHTML = `<div class="rounded-lg border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] p-2.5 text-center text-[10px] text-[#52605D] dark:text-[#94A3B8]">Chưa có đầu việc nào.</div>`;
      } else {
        elTcEditorItemsList.innerHTML = activeItems.map((item, idx) => {
          const isEdit = tcEditingItemId === item.id;
          return `
            <div class="flex items-center justify-between gap-1.5 rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/75 dark:bg-[#141D1B] px-2 py-1 text-[11px]">
              ${isEdit ? `
                <input id="tc-inline-edit-input" type="text" value="${escHtml(item.text)}" maxlength="140" class="w-full min-w-0 rounded border border-[#2DD4BF] bg-[#FFFFFF] dark:bg-[#121817] px-1.5 py-0.5 text-[11px] outline-none">
                <button type="button" data-tc-act="save-edit" data-id="${escHtml(item.id)}" class="rounded bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] px-1.5 py-0.5 text-[10px] font-bold shrink-0">Lưu</button>
              ` : `
                <span class="font-mono text-[9px] text-[#52605D] dark:text-[#94A3B8] shrink-0">${idx + 1}.</span>
                <span class="flex-1 truncate font-medium" title="${escHtml(item.text)}">${escHtml(item.text)}</span>
                <div class="flex items-center gap-0.5 shrink-0">
                  <button type="button" data-tc-act="move" data-dir="-1" data-id="${escHtml(item.id)}" ${idx === 0 ? 'disabled' : ''} class="px-1 text-[10px] ${idx === 0 ? 'opacity-30' : 'hover:text-[#2DD4BF]'}">↑</button>
                  <button type="button" data-tc-act="move" data-dir="1" data-id="${escHtml(item.id)}" ${idx === activeItems.length - 1 ? 'disabled' : ''} class="px-1 text-[10px] ${idx === activeItems.length - 1 ? 'opacity-30' : 'hover:text-[#2DD4BF]'}">↓</button>
                  <button type="button" data-tc-act="edit" data-id="${escHtml(item.id)}" class="px-1 text-[10px] hover:text-[#2DD4BF]" title="Sửa">✎</button>
                  <button type="button" data-tc-act="del" data-id="${escHtml(item.id)}" class="px-1 text-[10px] hover:text-[#E55353] dark:hover:text-[#F87171]" title="Xóa">✕</button>
                </div>
              `}
            </div>
          `;
        }).join('');
      }
    }
  }

  function stopTimerChecklistCountdowns() {
    if (tcCountdownTimer) {
      clearInterval(tcCountdownTimer);
      tcCountdownTimer = null;
    }
  }

  function updateTimerChecklistCountdownUI() {
    if (tcPhase === 'launch') {
      if (elTcCountdownBadge) {
        elTcCountdownBadge.textContent = `✓ ${tcLaunchRemainingSec}s`;
        elTcCountdownBadge.className = 'rounded bg-[#0D3B38] dark:bg-[#2DD4BF] border border-[#2DD4BF] px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums text-[#2DD4BF] dark:text-[#121817] mr-0.5';
      }
      if (elTcCountdownBar) {
        elTcCountdownBar.style.width = `${Math.max(0, Math.min(100, Math.round((tcLaunchRemainingSec / 3) * 100)))}%`;
        elTcCountdownBar.className = 'h-full rounded-full bg-[#2DD4BF] transition-all duration-300';
      }
      if (elTcLaunchBanner) {
        elTcLaunchBanner.classList.remove('hidden');
        elTcLaunchBanner.classList.add('flex');
      }
      if (elTcLaunchSec) {
        elTcLaunchSec.textContent = `${tcLaunchRemainingSec}s`;
      }
      if (elBtnTcStart) {
        elBtnTcStart.innerHTML = `<span>Bắt đầu (${tcLaunchRemainingSec}s)</span><span class="text-[9px] font-mono opacity-80">↵</span>`;
      }
    } else {
      if (elTcLaunchBanner) {
        elTcLaunchBanner.classList.add('hidden');
        elTcLaunchBanner.classList.remove('flex');
      }
      const isUrgent = tcRemainingSec <= 5;
      if (elTcCountdownBadge) {
        elTcCountdownBadge.textContent = `⏳ ${tcRemainingSec}s`;
        elTcCountdownBadge.className = isUrgent
          ? 'rounded border border-[#FBBF24] bg-[#FEF3C7] dark:bg-[#FBBF24]/15 px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums text-[#92400E] dark:text-[#FBBF24] mr-0.5'
          : 'rounded bg-[#E6F0EC] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums text-[#0D3B38] dark:text-[#2DD4BF] mr-0.5';
      }
      if (elTcCountdownBar) {
        const pct = tcTotalSec > 0 ? Math.max(0, Math.min(100, Math.round((tcRemainingSec / tcTotalSec) * 100))) : 0;
        elTcCountdownBar.style.width = `${pct}%`;
        elTcCountdownBar.className = `h-full rounded-full transition-all duration-300 ${isUrgent ? 'bg-[#FBBF24]' : 'bg-[#2DD4BF]'}`;
      }
      if (elBtnTcStart) {
        elBtnTcStart.innerHTML = `<span>Bắt đầu phiên</span><span class="text-[9px] font-mono opacity-80">↵</span>`;
      }
    }
  }

  function startTcPrepCountdown(reset = false) {
    stopTimerChecklistCountdowns();
    const store = getFreshStore();
    if (reset) {
      tcTotalSec = (store && typeof store.getFocusRituals === 'function')
        ? (store.getFocusRituals().countdownSec || 30)
        : 30;
      tcRemainingSec = tcTotalSec;
    }
    tcPhase = 'prep';
    updateTimerChecklistCountdownUI();
    tcCountdownTimer = setInterval(() => {
      tcRemainingSec -= 1;
      if (tcRemainingSec <= 0) {
        stopTimerChecklistCountdowns();
        confirmTimerChecklistAndStart();
      } else {
        updateTimerChecklistCountdownUI();
      }
    }, 1000);
  }

  function startTcLaunchCountdown() {
    stopTimerChecklistCountdowns();
    tcPhase = 'launch';
    tcLaunchRemainingSec = 3;
    updateTimerChecklistCountdownUI();
    tcCountdownTimer = setInterval(() => {
      tcLaunchRemainingSec -= 1;
      if (tcLaunchRemainingSec <= 0) {
        stopTimerChecklistCountdowns();
        confirmTimerChecklistAndStart();
      } else {
        updateTimerChecklistCountdownUI();
      }
    }, 1000);
  }

  function syncTcCountdownOnToggle() {
    const store = getFreshStore();
    if (!store || typeof store.getRitualChecklistForTask !== 'function') return;
    const items = store.getRitualChecklistForTask(currentTaskId).items || [];
    const allChecked = items.length > 0 && items.every(it => timerChecklistCheckedIds.has(it.id));

    if (allChecked && tcPhase !== 'launch') {
      startTcLaunchCountdown();
    } else if (!allChecked && tcPhase === 'launch') {
      startTcPrepCountdown(false);
    }
  }

  function openTimerChecklistModal() {
    if (!elModalChecklist) {
      hasCompletedChecklistForSession = true;
      startTimer();
      return;
    }
    closeBreakPopup();
    isTcEditorOpen = false;
    tcEditingItemId = null;
    if (elTcReadyView) elTcReadyView.classList.remove('hidden');
    if (elTcEditorView) elTcEditorView.classList.add('hidden');

    renderTimerChecklistReadyView();
    elModalChecklist.classList.remove('hidden');
    startTcPrepCountdown(true);
    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 356, height: 355 }); } catch (e) {}
    }
    requestAnimationFrame(() => {
      if (elBtnTcStart) elBtnTcStart.focus();
    });
  }

  function openTimerChecklistEditor() {
    stopTimerChecklistCountdowns();
    const store = getFreshStore();
    if (store && typeof store.getRitualChecklistForTask === 'function') {
      tcEditorBucketKey = store.getRitualChecklistForTask(currentTaskId).bucketKey || 'default';
    }
    isTcEditorOpen = true;
    tcEditingItemId = null;
    if (elTcReadyView) elTcReadyView.classList.add('hidden');
    if (elTcEditorView) elTcEditorView.classList.remove('hidden');
    renderTimerChecklistEditorView();
    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 380, height: 420 }); } catch (e) {}
    }
  }

  function closeTimerChecklistEditor() {
    isTcEditorOpen = false;
    tcEditingItemId = null;
    if (elTcEditorView) elTcEditorView.classList.add('hidden');
    if (elTcReadyView) elTcReadyView.classList.remove('hidden');

    const store = getFreshStore();
    if (store && typeof store.getFocusRituals === 'function') {
      const newCd = store.getFocusRituals().countdownSec || 30;
      if (newCd !== tcTotalSec) {
        tcTotalSec = newCd;
        tcRemainingSec = newCd;
      }
    }
    renderTimerChecklistReadyView();
    const items = (store && typeof store.getRitualChecklistForTask === 'function')
      ? (store.getRitualChecklistForTask(currentTaskId).items || [])
      : [];
    const allChecked = items.length > 0 && items.every(it => timerChecklistCheckedIds.has(it.id));
    if (allChecked) startTcLaunchCountdown();
    else startTcPrepCountdown(false);

    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 356, height: 355 }); } catch (e) {}
    }
    requestAnimationFrame(() => {
      if (elBtnTcStart) elBtnTcStart.focus();
    });
  }

  function closeTimerChecklistModal(skipResize = false) {
    stopTimerChecklistCountdowns();
    tcPhase = 'idle';
    if (!elModalChecklist || elModalChecklist.classList.contains('hidden')) return;
    elModalChecklist.classList.add('hidden');
    isTcEditorOpen = false;
    tcEditingItemId = null;
    if (!skipResize && ipcRenderer && (!elModalOverrun || elModalOverrun.classList.contains('hidden')) && !isBreakModeActive) {
      try { ipcRenderer.send('resize-timer-window', { width: 330, height: 220 }); } catch (e) {}
    }
  }

  function confirmTimerChecklistAndStart() {
    hasCompletedChecklistForSession = true;
    timerChecklistCheckedIds.clear();
    closeTimerChecklistModal(false);
    startTimer();
  }

  function skipTimerChecklistAndStart() {
    hasCompletedChecklistForSession = true;
    timerChecklistCheckedIds.clear();
    closeTimerChecklistModal(false);
    startTimer();
  }

  // --- THEME SYNC ---
  function updateGoalBadgeColors() {
    if (!currentGoalBadgeMeta || !elGoalName || !elGoalDot || !elGoalBadge) return;
    const isDarkTheme = document.documentElement.classList.contains('dark');
    let fallbackGoalColor = isDarkTheme ? '#2DD4BF' : '#0D3B38';
    let fallbackFreeColor = isDarkTheme ? '#94A3B8' : '#52605D';
    if (typeof window !== 'undefined' && window.EdenThemes && typeof window.EdenThemes.readThemePrefsFromStorage === 'function') {
      const prefs = window.EdenThemes.readThemePrefsFromStorage(localStorage);
      const resolved = window.EdenThemes.resolveTokens(isDarkTheme ? 'dark' : 'light', prefs.themePreset);
      if (resolved && resolved.tokens) {
        fallbackGoalColor = isDarkTheme ? resolved.tokens.accent : resolved.tokens.banner;
        fallbackFreeColor = resolved.tokens.muted;
      }
    }
    const resolvedColor = currentGoalBadgeMeta.color || (currentGoalBadgeMeta.hasGoal ? fallbackGoalColor : fallbackFreeColor);
    elGoalName.textContent = currentGoalBadgeMeta.name || 'Mục tiêu';
    elGoalDot.style.backgroundColor = resolvedColor;
    elGoalBadge.style.color = resolvedColor;
    elGoalBadge.style.backgroundColor = `${resolvedColor}18`;
  }

  function applyTheme(theme) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    if (typeof window !== 'undefined' && window.EdenThemes && typeof window.EdenThemes.readThemePrefsFromStorage === 'function') {
      const prefs = window.EdenThemes.readThemePrefsFromStorage(localStorage);
      window.EdenThemes.applyThemeToDocument(mode, prefs.themePreset, prefs.seasonalEffects, document);
    } else if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (elThemeIcon) {
      elThemeIcon.innerHTML = mode === 'dark' ? ICON_SUN : ICON_MOON;
    }
    updateGoalBadgeColors();
  }

  function toggleTheme() {
    const state = getRoadmapState() || {};
    const newTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    state.theme = newTheme;
    state.uiThemeVersion = 2;
    saveRoadmapState(state);
    applyTheme(newTheme);
    if (ipcRenderer) {
      try {
        ipcRenderer.send('set-titlebar-theme', newTheme);
      } catch (e) {}
    }
  }

  // --- FORMAT TIME ---
  function formatTime(totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    const pad = n => String(n).padStart(2, '0');

    if (hrs > 0) {
      return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    }
    return `${pad(mins)}:${pad(secs)}`;
  }

  function openOverrunModal() {
    if (!elModalOverrun) return;
    elModalOverrun.classList.remove('hidden');
    if (elOverrunMainOptions) elOverrunMainOptions.classList.remove('hidden');
    if (elOverrunPauseView) elOverrunPauseView.classList.add('hidden');
    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 330, height: 265 }); } catch (e) {}
    }
  }

  function closeOverrunModal(dismissForNow = false) {
    if (!elModalOverrun) return;
    elModalOverrun.classList.add('hidden');
    if (dismissForNow) isOverrunModalDismissed = true;
    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 330, height: 220 }); } catch (e) {}
    }
  }

  function updateTimerDisplay() {
    const estMin = resolveCachedEstMin();
    const estSeconds = Math.max(60, estMin * 60);

    if (timerSeconds < estSeconds) {
      // Chế độ đếm ngược Timebox
      const remainingSec = estSeconds - timerSeconds;
      elTimerDisplay.textContent = formatTime(remainingSec);
      elTimerDisplay.className = 'font-mono text-2xl font-extrabold tracking-[-0.02em] text-[#0D3B38] dark:text-[#2DD4BF]';
      if (!isRunning) {
        elTimerStatus.textContent = timerSeconds > 0 ? 'TẠM DỪNG (ĐÃ LƯU)' : 'SẴN SÀNG';
        elTimerStatus.className = `text-[10px] font-bold uppercase tracking-[0.05em] ${timerSeconds > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#52605D] dark:text-[#94A3B8]'}`;
      } else {
        elTimerStatus.textContent = 'ĐANG ĐẾM';
        elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#0F766E] dark:text-[#2DD4BF] animate-pulse';
      }
      isOverrunModalDismissed = false;
      if (elModalOverrun && !elModalOverrun.classList.contains('hidden')) {
        closeOverrunModal(false);
      }
    } else {
      // Chế độ đếm tăng Overtime (+00:01...)
      const overtimeSec = timerSeconds - estSeconds;
      const overtimeFormatted = `+${formatTime(overtimeSec)}`;
      elTimerDisplay.textContent = overtimeFormatted;
      elTimerDisplay.className = 'font-mono text-2xl font-extrabold tracking-[-0.02em] text-[#E55353] dark:text-[#F87171] animate-pulse';
      elTimerStatus.textContent = 'QUÁ GIỜ (OVERTIME)';
      elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#E55353] dark:text-[#F87171] animate-pulse';

      if (elOverrunTimeBadge) {
        elOverrunTimeBadge.textContent = overtimeFormatted;
      }

      if (!isOverrunModalDismissed && elModalOverrun && elModalOverrun.classList.contains('hidden') && isRunning) {
        openOverrunModal();
      }
    }

    if (timerSeconds > 0) {
      elBtnReset.classList.remove('hidden');
    } else {
      elBtnReset.classList.add('hidden');
    }

    updateProgressBar();
  }

  // --- TIMER CONTROLS ---
  function startTimer() {
    if (isRunning) return;
    isRunning = true;

    // Focus Highlight: Làm nổi bật viền xanh ngọc lam khi đang tập trung
    if (elCard) {
      elCard.classList.add('ring-1', 'ring-[#2DD4BF]', 'dark:ring-[#2DD4BF]/60');
    }

    // Tự động chuyển trạng thái sang 'doing' (đang làm) nếu là task thường đang ở 'todo'
    if (!parseHabitIdFromTarget(currentTaskId)) {
      const state = getRoadmapState();
      if (state && Array.isArray(state.tasks)) {
        const task = state.tasks.find(t => String(t.id) === String(currentTaskId));
        if (task && task.s === 'todo') {
          task.s = 'doing';
          saveRoadmapState(state);
          if (ipcRenderer) {
            ipcRenderer.send('task-updated');
          }
        }
      }
    }

    // Cập nhật giao diện nút Bắt đầu -> Tạm dừng với SVG Lucide Pause
    elSpIcon.innerHTML = ICON_PAUSE;
    elSpLabel.textContent = 'Tạm dừng';
    elBtnStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-[#0D3B38] bg-[#FBBF24] hover:bg-[#F59E0B] dark:bg-[#FBBF24] dark:hover:bg-[#FCD34D] dark:text-[#121817] shadow-sm dark:shadow-none';

    // Cập nhật trạng thái
    elTimerStatus.textContent = 'ĐANG ĐẾM';
    elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#0F766E] dark:text-[#2DD4BF] animate-pulse';

    // Hiện nút Reset khi đang có thời gian
    elBtnReset.classList.remove('hidden');

    // Tính mốc xuất phát theo Date.now() thực tế (loại bỏ hoàn toàn trôi giờ)
    startTimestamp = Date.now() - (timerSeconds * 1000);

    // Lưu session ngay khi bấm chạy
    saveCurrentSession(currentTaskId, timerSeconds, true);

    // Kiểm tra nhịp với tần số 200ms để hiển thị mượt và chuẩn xác từng giây
    timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimestamp) / 1000);
      if (elapsed !== timerSeconds) {
        timerSeconds = elapsed;
        updateTimerDisplay();

        // Heartbeat lưu session mỗi 1 giây để nếu crash/tắt đột ngột không bị mất
        saveCurrentSession(currentTaskId, timerSeconds, true);

        // Tự động chốt và lưu định kỳ mỗi 60 giây vào task (heartbeat session vẫn chạy mỗi 1s)
        if (timerSeconds - lastCommittedSeconds >= 60) {
          commitElapsedTime(false, { progressOnly: true });
        }
      }
    }, 200);
  }

  function pauseTimer() {
    if (!isRunning) return;
    isRunning = false;
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    // Trả về trạng thái viền bình thường
    if (elCard) {
      elCard.classList.remove('ring-1', 'ring-[#2DD4BF]', 'dark:ring-[#2DD4BF]/60');
    }

    // Chốt và lưu ngay số giây đã bấm vào task trong localStorage
    commitElapsedTime();

    // Lưu session ở trạng thái tạm dừng
    saveCurrentSession(currentTaskId, timerSeconds, false);

    // Cập nhật giao diện nút Tạm dừng -> Tiếp tục với SVG Lucide Play
    elSpIcon.innerHTML = ICON_PLAY;
    elSpLabel.textContent = 'Tiếp tục';
    elBtnStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] shadow-sm dark:shadow-none';

    // Cập nhật trạng thái thông báo rõ ràng "ĐÃ LƯU"
    elTimerStatus.textContent = 'TẠM DỪNG (ĐÃ LƯU)';
    elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#B45309] dark:text-[#FBBF24]';

    updateTimerDisplay();
  }

  function getSavedCheckpointNote(state, targetInfo, todayIso) {
    if (!state || !targetInfo) return '';
    if (targetInfo.isHabit) {
      const h = Array.isArray(state.habits) ? state.habits.find(item => String(item.id) === String(targetInfo.habitId)) : null;
      const log = h && h.logs ? h.logs[todayIso] : null;
      return (log && typeof log.checkpointNote === 'string') ? log.checkpointNote : '';
    }
    const taskId = targetInfo.task ? targetInfo.task.id : currentTaskId;
    const t = Array.isArray(state.tasks) ? state.tasks.find(item => String(item.id) === String(taskId)) : null;
    return (t && typeof t.checkpointNote === 'string') ? t.checkpointNote : '';
  }

  function persistCheckpointNote(noteText) {
    const trimmed = typeof noteText === 'string' ? noteText.trim() : '';
    const state = getRoadmapState();
    if (!state || currentTaskId === null || currentTaskId === undefined) return { saved: false, hasNote: false, cleared: false };
    const todayIso = getTodayLocalIso(state);
    const targetInfo = findTargetItem(state, currentTaskId, todayIso);
    if (!targetInfo) return { saved: false, hasNote: false, cleared: false };

    let cleared = false;
    if (targetInfo.isHabit) {
      const h = Array.isArray(state.habits) ? state.habits.find(item => String(item.id) === String(targetInfo.habitId)) : null;
      if (!h) return { saved: false, hasNote: false, cleared: false };
      if (!h.logs || typeof h.logs !== 'object') h.logs = {};
      const curLog = (h.logs[todayIso] && typeof h.logs[todayIso] === 'object')
        ? h.logs[todayIso]
        : { done: false, skipped: false, min: 0, sec: 0, count: 0 };
      cleared = !trimmed && Boolean(curLog.checkpointNote);
      const nextEntry = {
        done: Boolean(curLog.done),
        skipped: Boolean(curLog.skipped && !curLog.done),
        min: Math.max(0, Math.round(Number(curLog.min) || 0)),
        sec: Math.max(0, Math.round(Number(curLog.sec) || 0)),
        count: Math.max(0, Math.round(Number(curLog.count) || 0))
      };
      if (trimmed) {
        nextEntry.checkpointNote = trimmed;
        h.logs[todayIso] = nextEntry;
      } else if (nextEntry.done || nextEntry.skipped || nextEntry.min > 0 || nextEntry.sec > 0 || nextEntry.count > 0) {
        h.logs[todayIso] = nextEntry;
      } else {
        delete h.logs[todayIso];
      }
    } else {
      const taskId = targetInfo.task ? targetInfo.task.id : currentTaskId;
      const t = Array.isArray(state.tasks) ? state.tasks.find(item => String(item.id) === String(taskId)) : null;
      if (!t) return { saved: false, hasNote: false, cleared: false };
      cleared = !trimmed && Boolean(t.checkpointNote);
      t.checkpointNote = trimmed || null;
    }

    saveRoadmapState(state);
    if (ipcRenderer) {
      try { ipcRenderer.send('task-updated'); } catch (e) {}
    } else if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
      try { window.parent.postMessage({ type: 'eden-timer-updated' }, '*'); } catch (e) {}
    }
    return { saved: true, hasNote: Boolean(trimmed), cleared };
  }

  function openPauseCheckpointModal(mode = 'pause') {
    if (!elModalPauseCheckpoint) return;
    cpModalMode = mode === 'close' ? 'close' : 'pause';

    const state = getRoadmapState();
    const todayIso = state ? getTodayLocalIso(state) : '';
    const targetInfo = (state && currentTaskId !== null && currentTaskId !== undefined)
      ? findTargetItem(state, currentTaskId, todayIso)
      : null;

    if (!targetInfo) {
      if (cpModalMode === 'close') closeMiniWindow();
      return;
    }

    const existingNote = getSavedCheckpointNote(state, targetInfo, todayIso);
    if (elCpTaskName) elCpTaskName.textContent = targetInfo.title || '';
    if (elCpElapsedLabel) elCpElapsedLabel.textContent = `Đã làm ${formatTime(Math.max(0, Math.round(Number(timerSeconds) || 0)))}`;

    if (cpModalMode === 'close') {
      if (elCpModalTitle) elCpModalTitle.textContent = 'Ghi chú điểm dừng trước khi đóng?';
      if (elCpModalSub) elCpModalSub.textContent = 'Lưu lại tiến độ để lần sau mở lên tiếp tục ngay';
      if (elBtnCpSave) elBtnCpSave.textContent = 'Lưu & Đóng (↵)';
      if (elBtnCpSkipOrClose) elBtnCpSkipOrClose.textContent = 'Đóng luôn';
      if (elBtnCpRollover && elBtnCpRollover.classList) elBtnCpRollover.classList.add('hidden');
    } else {
      if (elCpModalTitle) elCpModalTitle.textContent = 'Ghi chú điểm dừng';
      if (elCpModalSub) elCpModalSub.textContent = 'Ghi lại đang làm tới đâu để lát bấm Tiếp tục ngay';
      if (elBtnCpSave) elBtnCpSave.textContent = 'Lưu ghi chú (↵)';
      if (elBtnCpSkipOrClose) elBtnCpSkipOrClose.textContent = 'Bỏ qua';
      if (elBtnCpRollover && elBtnCpRollover.classList) {
        elBtnCpRollover.classList.toggle('hidden', !!targetInfo.isHabit);
      }
    }

    if (elInputPauseCheckpoint) {
      elInputPauseCheckpoint.value = existingNote;
    }
    if (elModalPauseCheckpoint.classList) {
      elModalPauseCheckpoint.classList.remove('hidden');
    }
    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 336, height: 256 }); } catch (e) {}
    }
    if (elInputPauseCheckpoint && typeof elInputPauseCheckpoint.focus === 'function') {
      setTimeout(() => {
        try {
          elInputPauseCheckpoint.focus();
          if (typeof elInputPauseCheckpoint.setSelectionRange === 'function') {
            const len = elInputPauseCheckpoint.value.length;
            elInputPauseCheckpoint.setSelectionRange(len, len);
          }
        } catch (e) {}
      }, 40);
    }
  }

  function closePauseCheckpointModal(skipResize = false) {
    if (!elModalPauseCheckpoint || !elModalPauseCheckpoint.classList || elModalPauseCheckpoint.classList.contains('hidden')) {
      return;
    }
    elModalPauseCheckpoint.classList.add('hidden');
    if (!skipResize && ipcRenderer && !isBreakModeActive) {
      const overrunHidden = !elModalOverrun || !elModalOverrun.classList || elModalOverrun.classList.contains('hidden');
      const checklistHidden = !elModalChecklist || !elModalChecklist.classList || elModalChecklist.classList.contains('hidden');
      if (overrunHidden && checklistHidden) {
        try { ipcRenderer.send('resize-timer-window', { width: 330, height: 220 }); } catch (e) {}
      }
    }
  }

  function submitPauseCheckpointModal() {
    const noteText = elInputPauseCheckpoint ? elInputPauseCheckpoint.value : '';
    const res = persistCheckpointNote(noteText);
    const isClose = cpModalMode === 'close';
    if (isClose) {
      closePauseCheckpointModal(true);
      closeMiniWindow();
      return;
    }
    closePauseCheckpointModal(false);
    if (res && res.hasNote) {
      showToast('Đã lưu ghi chú điểm dừng', '📝');
    } else if (res && res.cleared) {
      showToast('Đã xóa ghi chú điểm dừng', '🗑️');
    }
  }

  function skipOrCloseFromCheckpointModal() {
    if (cpModalMode === 'close') {
      closePauseCheckpointModal(true);
      closeMiniWindow();
    } else {
      closePauseCheckpointModal(false);
    }
  }

  function rolloverFromCheckpointModal() {
    const noteText = elInputPauseCheckpoint ? elInputPauseCheckpoint.value.trim() : '';
    if (elInputCheckpointNote) elInputCheckpointNote.value = noteText;
    closePauseCheckpointModal(true);
    handlePauseRollover();
  }

  function requestCloseWithCheckpoint() {
    if (isBreakModeActive) {
      closeMiniWindow();
      return;
    }
    if (isRunning) {
      pauseTimer();
    }
    if (elModalPauseCheckpoint && elModalPauseCheckpoint.classList && !elModalPauseCheckpoint.classList.contains('hidden')) {
      closePauseCheckpointModal(false);
      return;
    }
    if (elModalOverrun && elModalOverrun.classList && !elModalOverrun.classList.contains('hidden')) {
      closeOverrunModal(true);
    }
    if (elModalChecklist && elModalChecklist.classList && !elModalChecklist.classList.contains('hidden')) {
      closeTimerChecklistModal(true);
    }
    const state = getRoadmapState();
    const todayIso = state ? getTodayLocalIso(state) : '';
    const targetInfo = (state && currentTaskId !== null && currentTaskId !== undefined)
      ? findTargetItem(state, currentTaskId, todayIso)
      : null;
    if (!targetInfo || !elModalPauseCheckpoint) {
      closeMiniWindow();
      return;
    }
    openPauseCheckpointModal('close');
  }

  function toggleStartPause() {
    if (isRunning) {
      pauseTimer();
      openPauseCheckpointModal('pause');
    } else if (!hasCompletedChecklistForSession) {
      openTimerChecklistModal();
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    closeTimerChecklistModal(false);
    hasCompletedChecklistForSession = false;
    timerChecklistCheckedIds.clear();
    // Nếu đang chạy, dừng lại
    if (isRunning) {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      isRunning = false;
    }

    // Tắt focus glow
    if (elCard) {
      elCard.classList.remove('ring-1', 'ring-[#2DD4BF]', 'dark:ring-[#2DD4BF]/60');
    }

    // Xóa session đã lưu cho task này
    clearSavedSession(currentTaskId);

    // Đặt lại thời gian tích lũy của hôm nay (nếu là habit) hoặc task về 0
    const state = getRoadmapState();
    const todayIso = getTodayLocalIso(state);
    const targetInfo = findTargetItem(state, currentTaskId, todayIso);
    if (targetInfo) {
      if (targetInfo.isHabit) {
        const h = targetInfo.habit;
        if (!h.logs || typeof h.logs !== 'object') h.logs = {};
        const prevCount = (h.logs[todayIso] && Number(h.logs[todayIso].count)) || 0;
        h.logs[todayIso] = { done: false, skipped: false, min: 0, sec: 0, count: prevCount };
        syncCachedTaskMeta({ estMin: targetInfo.estMin, actualMin: 0, actualSec: 0 });
      } else {
        const task = targetInfo.task;
        task.actualSec = 0;
        task.actualMin = 0;
        task.dailyActualSec = {};
        task.dailyActualMin = {};
        syncCachedTaskMeta(task);
      }
      saveRoadmapState(state);
      if (elTaskActual) {
        elTaskActual.textContent = '0′';
      }
      if (ipcRenderer) {
        try { ipcRenderer.send('task-updated'); } catch (e) {}
      }
    }

    // Đặt lại đồng hồ hiển thị của phiên này về 00:00
    timerSeconds = 0;
    lastCommittedSeconds = 0;
    startTimestamp = null;
    updateTimerDisplay();

    elTimerStatus.textContent = 'SẴN SÀNG';
    elTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]';
    elSpLabel.textContent = 'Bắt đầu';
    elSpIcon.innerHTML = ICON_PLAY;
    elBtnStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] shadow-sm dark:shadow-none';
    elBtnReset.classList.add('hidden');

    showToast('Đã đặt lại về 00:00', '🔄');
  }

  // --- DONE (HOÀN THÀNH TASK) ---
  function completeTask() {
    justCelebratedStreak = false;
    // Dừng timer và chốt toàn bộ số giây còn lại vào task
    if (isRunning) {
      pauseTimer();
    } else {
      commitElapsedTime(true);
    }

    // Tắt focus glow
    if (elCard) {
      elCard.classList.remove('ring-1', 'ring-[#2DD4BF]', 'dark:ring-[#2DD4BF]/60');
    }

    const state = getRoadmapState();
    const actualToday = getTodayLocalIso(state);
    const targetInfo = findTargetItem(state, currentTaskId, actualToday);
    if (!targetInfo) {
      clearSavedSession(currentTaskId);
      showToast('Không tìm thấy mục tiêu để cập nhật!', '⚠️');
      return;
    }

    let finalActualMin = targetInfo.actualMin || 0;
    const completedTitle = targetInfo.title || 'Nhiệm vụ';
    let habitOutcome = 'done'; // 'done' | 'partial' | 'saved_incomplete'

    if (targetInfo.isHabit) {
      const h = targetInfo.habit;
      if (!h.logs || typeof h.logs !== 'object') h.logs = {};
      const curLog = (h.logs[actualToday] && typeof h.logs[actualToday] === 'object')
        ? h.logs[actualToday]
        : { done: false, skipped: false, min: 0, sec: 0, count: 0 };
      finalActualMin = Number(curLog.min) || 0;
      const tMin = Math.max(0, Number(h.targetMin) || 0);
      const mMin = (tMin > 1 && (Number(h.minMin) || 0) > 0) ? Math.min(tMin - 1, Number(h.minMin)) : 0;

      if (tMin <= 0 || curLog.done || finalActualMin >= tMin) {
        curLog.done = true;
        curLog.skipped = false;
        h.logs[actualToday] = curLog;
        habitOutcome = 'done';
      } else if (mMin > 0 && finalActualMin >= mMin) {
        curLog.done = false;
        curLog.skipped = false;
        h.logs[actualToday] = curLog;
        habitOutcome = 'partial';
      } else {
        curLog.done = false;
        if (!curLog.skipped && finalActualMin === 0 && (Number(curLog.sec) || 0) === 0 && (Number(curLog.count) || 0) === 0) {
          delete h.logs[actualToday];
        } else {
          h.logs[actualToday] = curLog;
        }
        habitOutcome = 'saved_incomplete';
      }
    } else {
      const task = targetInfo.task;
      task.s = 'done';
      const actualYM = actualToday.slice(0, 7);
      const viewedYM = (state.y && Number.isFinite(state.m))
        ? `${state.y}-${String(state.m + 1).padStart(2, '0')}`
        : actualYM;
      const goalObj = (task.g && Array.isArray(state.goals)) ? state.goals.find(g => g.id === task.g) : null;
      const goalOriginYM = goalObj && goalObj.ym ? goalObj.ym : '';
      task.completedAt = actualToday;
      task.completedYM = (goalOriginYM && viewedYM > actualYM && goalOriginYM < viewedYM) ? viewedYM : actualYM;
      finalActualMin = task.actualMin || 0;
    }

    // Chỉ xóa session dở dang khi đã hoàn thành đủ (nếu dừng sớm hoặc mới đạt tối thiểu thì giữ timerSeconds để mở lại có thể học tiếp)
    if (!targetInfo.isHabit || habitOutcome === 'done') {
      clearSavedSession(currentTaskId);
    } else {
      saveCurrentSession(currentTaskId, timerSeconds, false);
    }

    // Lưu lại vào localStorage
    saveRoadmapState(state);

    // Cập nhật hiển thị giao diện mini
    elTaskActual.textContent = `${finalActualMin}′`;
    updateProgressBar();

    // Thông báo cho main process & cửa sổ chính (nếu có Electron)
    if (ipcRenderer) {
      try {
        ipcRenderer.send('task-updated');
      } catch (e) {}
    }

    // Hiển thị Toast thông báo theo từng trạng thái thực tế
    const streakSuffix = justCelebratedStreak ? ' · 🔥 Giữ chuỗi!' : '';
    justCelebratedStreak = false;

    if (targetInfo.isHabit && habitOutcome === 'saved_incomplete') {
      const tMin = Number(targetInfo.habit.targetMin) || 0;
      const mMin = targetInfo.minMin || 0;
      const nextTarget = mMin > 0 ? mMin : tMin;
      const needMore = Math.max(1, nextTarget - finalActualMin);
      showToast(`Đã lưu ${finalActualMin}/${tMin}′ · Cần thêm ${needMore}′ đạt ${mMin > 0 ? 'Tối thiểu' : 'mục tiêu'}`, '💾', 2800);
      return;
    }

    if (targetInfo.isHabit && habitOutcome === 'partial') {
      const tMin = Number(targetInfo.habit.targetMin) || 0;
      showToast(`Đã chốt ${finalActualMin}/${tMin}′ · Tối thiểu ✓ (+10 Công khóa)${streakSuffix}`, '✓', 2600);
      setTimeout(() => {
        startBreakMode({
          reason: 'complete',
          taskTitle: `${completedTitle} (Tối thiểu)`,
          durationMins: getSavedBreakDuration()
        });
      }, 650);
      return;
    }

    const doneVerb = targetInfo.isHabit ? 'Xong hôm nay!' : 'Đã xong!';
    showToast(`Tổng ${finalActualMin}′ · ${doneVerb}${streakSuffix}`, '🎉');

    // Tự động chuyển sang Giờ nghỉ giữa các set sau 650ms
    setTimeout(() => {
      startBreakMode({
        reason: 'complete',
        taskTitle: completedTitle,
        durationMins: getSavedBreakDuration()
      });
    }, 650);
  }

  // --- TIMEBOX OVERRUN ACTIONS ---
  function handleExtend(mins) {
    const delta = parseInt(mins, 10);
    if (isNaN(delta) || delta <= 0) return;
    commitElapsedTime();
    let success = false;
    const habitId = parseHabitIdFromTarget(currentTaskId);
    if (!habitId && window.EdenStore && typeof window.EdenStore.extendTaskTimebox === 'function') {
      success = window.EdenStore.extendTaskTimebox(currentTaskId, delta);
    } else {
      const state = getRoadmapState();
      const targetInfo = findTargetItem(state, currentTaskId);
      if (targetInfo) {
        if (targetInfo.isHabit) {
          targetInfo.habit.targetMin = (Number(targetInfo.habit.targetMin) || 30) + delta;
        } else {
          targetInfo.task.min = (Number(targetInfo.task.min) || 30) + delta;
          targetInfo.task.loggedMins = targetInfo.task.actualMin;
        }
        syncCachedTaskMeta(targetInfo);
        saveRoadmapState(state);
        if (ipcRenderer) try { ipcRenderer.send('task-updated'); } catch (e) {}
        success = true;
      }
    }
    if (success) {
      loadTaskData();
      closeOverrunModal(false);
      showToast(`+${delta}p · Đã đẩy lịch!`, '⏱');
    }
  }

  function handlePauseRollover() {
    if (parseHabitIdFromTarget(currentTaskId)) {
      const hTitle = elTaskTitle ? elTaskTitle.textContent : 'Thói quen';
      pauseTimer();
      closeOverrunModal(false);
      showToast('Đã tạm dừng phiên thói quen hôm nay!', '⏸');
      setTimeout(() => {
        startBreakMode({
          reason: 'pause_rollover',
          taskTitle: hTitle,
          durationMins: getSavedBreakDuration()
        });
      }, 450);
      return;
    }
    const note = elInputCheckpointNote ? elInputCheckpointNote.value.trim() : '';
    commitElapsedTime();
    let success = false;
    let savedTitle = '';
    const state = getRoadmapState();
    if (state && Array.isArray(state.tasks)) {
      const task = state.tasks.find(t => String(t.id) === String(currentTaskId));
      if (task) savedTitle = task.title || '';
    }

    if (window.EdenStore && typeof window.EdenStore.pauseAndRolloverTask === 'function') {
      success = window.EdenStore.pauseAndRolloverTask(currentTaskId, note, 0);
    } else {
      if (state && Array.isArray(state.tasks)) {
        const task = state.tasks.find(t => String(t.id) === String(currentTaskId));
        if (task) {
          task.s = 'PAUSED';
          task.checkpointNote = note || null;
          task.d = '';
          task.startTime = '';
          task.endTime = '';
          task.loggedMins = task.actualMin;
          saveRoadmapState(state);
          if (ipcRenderer) try { ipcRenderer.send('task-updated'); } catch (e) {}
          success = true;
        }
      }
    }
    clearSavedSession(currentTaskId);
    showToast('Đã tạm dừng & đưa về kho!', '📦');

    // Tự động chuyển sang Giờ nghỉ giữa các set sau 650ms
    setTimeout(() => {
      startBreakMode({
        reason: 'pause_rollover',
        taskTitle: savedTitle,
        durationMins: getSavedBreakDuration()
      });
    }, 650);
  }

  // --- BREAK TIME BETWEEN SETS LOGIC ---
  function getSavedBreakDuration() {
    try {
      const val = parseInt(localStorage.getItem(BREAK_DURATION_KEY), 10);
      if (!isNaN(val) && val > 0 && val <= 120) {
        return val;
      }
    } catch (e) {}
    return defaultBreakMins;
  }

  function setSavedBreakDuration(mins) {
    const val = parseInt(mins, 10);
    if (isNaN(val) || val <= 0) return;
    try {
      localStorage.setItem(BREAK_DURATION_KEY, String(val));
    } catch (e) {}
    updateBreakConfigLabel();
  }

  function updateBreakConfigLabel() {
    const currentMins = getSavedBreakDuration();
    if (elBreakConfigLabel) {
      elBreakConfigLabel.textContent = `Nghỉ ${currentMins}p`;
    }
  }

  function playBreakEndChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (chime hợp âm tươi vui, thư giãn)
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.18, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.5);
      });
    } catch (e) {
      console.warn('Audio chime error:', e);
    }
  }

  function updateBreakDisplay() {
    if (!elBreakTimerDisplay) return;
    elBreakTimerDisplay.textContent = formatTime(Math.max(0, breakSecondsRemaining));

    // Thanh tiến độ nghỉ ngơi: phần trăm thời gian nghỉ đã trôi qua
    if (elBreakTimerProgress && breakTotalSeconds > 0) {
      const elapsed = breakTotalSeconds - breakSecondsRemaining;
      const pct = Math.min(100, Math.max(0, Math.round((elapsed / breakTotalSeconds) * 100)));
      elBreakTimerProgress.style.width = `${pct}%`;
    }

    if (breakSecondsRemaining <= 0) {
      elBreakTimerStatus.textContent = 'HẾT GIỜ NGHỈ';
      elBreakTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#E55353] dark:text-[#F87171] animate-pulse';
    } else if (isBreakRunning) {
      elBreakTimerStatus.textContent = 'ĐANG NGHỈ NGƠI';
      elBreakTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#0F766E] dark:text-[#2DD4BF] animate-pulse';
    } else {
      elBreakTimerStatus.textContent = 'TẠM DỪNG NGHỈ';
      elBreakTimerStatus.className = 'text-[10px] font-bold uppercase tracking-[0.05em] text-[#B45309] dark:text-[#FBBF24]';
    }
  }

  function startBreakTimer() {
    if (isBreakRunning) return;
    isBreakRunning = true;
    breakStartTimestamp = Date.now() - ((breakTotalSeconds - breakSecondsRemaining) * 1000);

    if (elBreakSpIcon) elBreakSpIcon.innerHTML = ICON_PAUSE;
    if (elBreakSpLabel) elBreakSpLabel.textContent = 'Tạm dừng';
    if (elBtnBreakStartPause) {
      elBtnBreakStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-[#0D3B38] bg-[#FBBF24] hover:bg-[#F59E0B] dark:bg-[#FBBF24] dark:hover:bg-[#FCD34D] dark:text-[#121817] shadow-sm dark:shadow-none';
    }

    updateBreakDisplay();

    if (breakInterval) clearInterval(breakInterval);
    breakInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - breakStartTimestamp) / 1000);
      const remaining = Math.max(0, breakTotalSeconds - elapsed);
      if (remaining !== breakSecondsRemaining) {
        breakSecondsRemaining = remaining;
        updateBreakDisplay();

        if (breakSecondsRemaining <= 0) {
          pauseBreakTimer();
          playBreakEndChime();
          showToast('Hết giờ nghỉ! Sẵn sàng set mới ✨', '☕');
        }
      }
    }, 250);
  }

  function pauseBreakTimer() {
    if (!isBreakRunning) return;
    isBreakRunning = false;
    if (breakInterval) {
      clearInterval(breakInterval);
      breakInterval = null;
    }
    if (elBreakSpIcon) elBreakSpIcon.innerHTML = ICON_PLAY;
    if (elBreakSpLabel) elBreakSpLabel.textContent = 'Tiếp tục';
    if (elBtnBreakStartPause) {
      elBtnBreakStartPause.className = 'app-no-drag btn-press flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] shadow-sm dark:shadow-none';
    }
    updateBreakDisplay();
  }

  function toggleBreakStartPause() {
    if (breakSecondsRemaining <= 0) {
      extendBreakTime(5);
      return;
    }
    if (isBreakRunning) {
      pauseBreakTimer();
    } else {
      startBreakTimer();
    }
  }

  function extendBreakTime(addMins) {
    const addSecs = addMins * 60;
    breakTotalSeconds += addSecs;
    breakSecondsRemaining += addSecs;
    if (isBreakRunning) {
      breakStartTimestamp = Date.now() - ((breakTotalSeconds - breakSecondsRemaining) * 1000);
    }
    updateBreakDisplay();
    showToast(`+${addMins}p nghỉ ngơi`, '☕');
  }

  function switchBreakDuration(mins) {
    const m = parseInt(mins, 10);
    if (isNaN(m) || m <= 0) return;
    breakTotalSeconds = m * 60;
    breakSecondsRemaining = breakTotalSeconds;
    if (isBreakRunning) {
      breakStartTimestamp = Date.now();
    }
    updateBreakDisplay();
    showToast(`Đã đổi giờ nghỉ: ${m} phút`, '☕');
  }

  function stopBreakTimer() {
    isBreakRunning = false;
    isBreakModeActive = false;
    if (breakInterval) {
      clearInterval(breakInterval);
      breakInterval = null;
    }
    if (elViewBreakMode) {
      elViewBreakMode.classList.add('hidden');
    }
  }

  function toggleBreakPopup() {
    if (!elPopupBreakConfig) return;
    const isHidden = elPopupBreakConfig.classList.contains('hidden');
    if (isHidden) {
      elPopupBreakConfig.classList.remove('hidden');
      if (ipcRenderer) {
        try { ipcRenderer.send('resize-timer-window', { width: 330, height: 265 }); } catch (e) {}
      }
    } else {
      closeBreakPopup();
    }
  }

  function closeBreakPopup() {
    if (!elPopupBreakConfig) return;
    elPopupBreakConfig.classList.add('hidden');
    if (ipcRenderer && (!elModalOverrun || elModalOverrun.classList.contains('hidden')) && !isBreakModeActive) {
      try { ipcRenderer.send('resize-timer-window', { width: 330, height: 220 }); } catch (e) {}
    }
  }

  function findNextTaskId() {
    const state = getRoadmapState();
    if (!state || !Array.isArray(state.tasks) || state.tasks.length === 0) return null;

    const now = new Date();
    const todayIso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

    // 1. Ưu tiên task hôm nay chưa hoàn thành và không phải task hiện tại
    const todayUnfinished = state.tasks.filter(t => t.d === todayIso && t.s !== 'done' && t.s !== 'PAUSED' && String(t.id) !== String(currentTaskId));
    if (todayUnfinished.length > 0) {
      todayUnfinished.sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));
      return todayUnfinished[0].id;
    }

    // 2. Task bất kỳ chưa xong (trừ PAUSED và trừ task hiện tại)
    const anyUnfinished = state.tasks.find(t => t.s !== 'done' && t.s !== 'PAUSED' && String(t.id) !== String(currentTaskId));
    if (anyUnfinished) return anyUnfinished.id;

    // 3. Task bất kỳ chưa xong (trừ task hiện tại)
    const anyNotDone = state.tasks.find(t => t.s !== 'done' && String(t.id) !== String(currentTaskId));
    if (anyNotDone) return anyNotDone.id;

    // 4. Task bất kỳ chưa xong (nếu chỉ còn 1 task)
    const singleTask = state.tasks.find(t => t.s !== 'done');
    if (singleTask) return singleTask.id;

    return null;
  }

  function startBreakMode({ reason = 'complete', taskTitle = '', durationMins = null } = {}) {
    closeOverrunModal(false);
    closeBreakPopup();

    isBreakModeActive = true;
    const mins = (durationMins && durationMins > 0) ? durationMins : getSavedBreakDuration();
    breakTotalSeconds = mins * 60;
    breakSecondsRemaining = breakTotalSeconds;

    // Cập nhật thẻ trạng thái ngữ cảnh vừa hoàn thành hoặc tạm dừng
    if (elBreakContextBadge) {
      if (reason === 'complete') {
        if (elBreakContextIcon) elBreakContextIcon.textContent = '🎉';
        if (elBreakContextText) elBreakContextText.textContent = `Đã xong: "${taskTitle || 'Nhiệm vụ'}"`;
        elBreakContextBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#121817]/55 border border-[#2DD4BF]/50 dark:border-[#2A3B38] truncate max-w-full';
      } else if (reason === 'pause_rollover') {
        if (elBreakContextIcon) elBreakContextIcon.textContent = '📦';
        if (elBreakContextText) elBreakContextText.textContent = `Tạm dừng: "${taskTitle || 'Nhiệm vụ'}"`;
        elBreakContextBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-[0.05em] text-[#92400E] dark:text-[#FBBF24] bg-[#FEF3C7] dark:bg-[#121817]/55 border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 truncate max-w-full';
      } else {
        if (elBreakContextIcon) elBreakContextIcon.textContent = '☕';
        if (elBreakContextText) elBreakContextText.textContent = 'Nghỉ giải lao nạp năng lượng';
        elBreakContextBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#121817]/55 border border-[#DCE5E2] dark:border-[#2A3B38] truncate max-w-full';
      }
    }

    // Hiển thị gợi ý nhiệm vụ tiếp theo trên nút bấm
    const nextTaskId = findNextTaskId();
    if (elBreakNextLabel) {
      if (nextTaskId) {
        const state = getRoadmapState();
        const nextTask = state && state.tasks ? state.tasks.find(t => String(t.id) === String(nextTaskId)) : null;
        if (nextTask && nextTask.title) {
          elBreakNextLabel.textContent = `Set tiếp: ${nextTask.title.slice(0, 14)}${nextTask.title.length > 14 ? '…' : ''}`;
        } else {
          elBreakNextLabel.textContent = 'Bắt đầu set mới';
        }
      } else {
        elBreakNextLabel.textContent = 'Bắt đầu set mới';
      }
    }

    // Hiển thị khung Nghỉ ngơi (Break Mode)
    if (elViewBreakMode) {
      elViewBreakMode.classList.remove('hidden');
    }

    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 330, height: 235 }); } catch (e) {}
    }

    // Tự động kích hoạt đồng hồ đếm ngược giờ nghỉ
    startBreakTimer();
  }

  function endBreakAndStartNextTask() {
    stopBreakTimer();

    const nextTaskId = findNextTaskId();
    if (nextTaskId) {
      currentTaskId = nextTaskId;
      localStorage.setItem(ACTIVE_TASK_KEY, String(nextTaskId));
      loadTaskData();
      showToast('Đã tải task mới! Sẵn sàng', '🚀');
    } else {
      loadTaskData();
      showToast('Không còn task nào dở dang', '✨');
    }

    if (ipcRenderer) {
      try { ipcRenderer.send('resize-timer-window', { width: 330, height: 220 }); } catch (e) {}
    }
  }

  // --- TOAST HELPER ---
  let toastTimer = null;
  let toastHideTimer = null;

  function hideToast() {
    if (!elToast) return;
    elToast.classList.add('opacity-0', '-translate-y-2');
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => {
      elToast.classList.add('hidden');
    }, 280);
  }

  function showToast(msg, icon = '✨', duration = 2000) {
    if (!elToast) return;
    if (elToastMsg) elToastMsg.textContent = msg;
    if (elToastIcon) elToastIcon.textContent = icon;

    // Hủy bộ đếm thời gian cũ nếu có toast mới kích hoạt liên tiếp
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);

    // Hiển thị toast
    elToast.classList.remove('hidden');
    requestAnimationFrame(() => {
      elToast.classList.remove('opacity-0', '-translate-y-2', 'translate-y-3');
    });

    // Tự động biến mất sau thời gian quy định (mặc định 2 giây)
    toastTimer = setTimeout(() => {
      hideToast();
    }, duration);
  }

  // --- CLOSE WINDOW ---
  function closeMiniWindow() {
    // Luôn luôn đảm bảo chốt và lưu lại toàn bộ thời gian trước khi đóng cửa sổ
    if (!isBreakModeActive) {
      commitElapsedTime();
      saveCurrentSession(currentTaskId, timerSeconds, false);
    } else {
      stopBreakTimer();
    }

    if (ipcRenderer) {
      try {
        ipcRenderer.send('task-updated');
        ipcRenderer.send('close-timer-window');
      } catch (e) {
        window.close();
      }
    } else if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
      try { window.parent.postMessage({ type: 'eden-close-timer' }, '*'); } catch (e) {}
    } else {
      window.close();
    }
  }

  // --- EVENT LISTENERS ---
  function bindEvents() {
    elBtnStartPause.addEventListener('click', toggleStartPause);
    elBtnDone.addEventListener('click', completeTask);
    elBtnReset.addEventListener('click', resetTimer);
    elBtnClose.addEventListener('click', requestCloseWithCheckpoint);

    if (elBtnCpBack) {
      elBtnCpBack.addEventListener('click', () => closePauseCheckpointModal(false));
    }
    if (elBtnCpSave) {
      elBtnCpSave.addEventListener('click', submitPauseCheckpointModal);
    }
    if (elBtnCpSkipOrClose) {
      elBtnCpSkipOrClose.addEventListener('click', skipOrCloseFromCheckpointModal);
    }
    if (elBtnCpRollover) {
      elBtnCpRollover.addEventListener('click', rolloverFromCheckpointModal);
    }
    if (elInputPauseCheckpoint) {
      elInputPauseCheckpoint.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          submitPauseCheckpointModal();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closePauseCheckpointModal(false);
        }
      });
    }
    elBtnThemeToggle.addEventListener('click', toggleTheme);

    // Overrun Action Modal Events
    if (elBtnCloseOverrunView) {
      elBtnCloseOverrunView.addEventListener('click', () => closeOverrunModal(true));
    }
    if (elBtnOverrunComplete) {
      elBtnOverrunComplete.addEventListener('click', completeTask);
    }
    document.querySelectorAll('.btn-extend-quick').forEach(btn => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.dataset.mins, 10);
        handleExtend(mins);
      });
    });
    if (elBtnExtendCustom && elInputExtendCustom) {
      elBtnExtendCustom.addEventListener('click', () => {
        const mins = parseInt(elInputExtendCustom.value, 10);
        if (mins > 0) {
          handleExtend(mins);
          elInputExtendCustom.value = '';
        }
      });
      elInputExtendCustom.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const mins = parseInt(elInputExtendCustom.value, 10);
          if (mins > 0) {
            handleExtend(mins);
            elInputExtendCustom.value = '';
          }
        }
      });
    }
    if (elBtnShowPauseView) {
      elBtnShowPauseView.addEventListener('click', () => {
        if (elOverrunMainOptions) elOverrunMainOptions.classList.add('hidden');
        if (elOverrunPauseView) {
          elOverrunPauseView.classList.remove('hidden');
          if (elInputCheckpointNote) {
            elInputCheckpointNote.value = '';
            setTimeout(() => elInputCheckpointNote.focus(), 60);
          }
        }
      });
    }
    if (elBtnCancelPauseView) {
      elBtnCancelPauseView.addEventListener('click', () => {
        if (elOverrunPauseView) elOverrunPauseView.classList.add('hidden');
        if (elOverrunMainOptions) elOverrunMainOptions.classList.remove('hidden');
      });
    }
    if (elBtnConfirmPauseRollover) {
      elBtnConfirmPauseRollover.addEventListener('click', handlePauseRollover);
    }
    if (elInputCheckpointNote) {
      elInputCheckpointNote.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          handlePauseRollover();
        }
      });
    }

    // Break Mode & Config Events
    if (elBtnBreakConfig) {
      elBtnBreakConfig.addEventListener('click', toggleBreakPopup);
    }
    if (elBtnCloseBreakPopup) {
      elBtnCloseBreakPopup.addEventListener('click', closeBreakPopup);
    }
    document.querySelectorAll('.btn-config-break-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.dataset.mins, 10);
        if (mins > 0) {
          setSavedBreakDuration(mins);
          showToast(`Đã đặt thời gian nghỉ: ${mins}p`, '☕');
          closeBreakPopup();
        }
      });
    });
    if (elBtnSaveCustomBreak && elInputCustomBreakMins) {
      const saveCustomBreak = () => {
        const mins = parseInt(elInputCustomBreakMins.value, 10);
        if (mins > 0 && mins <= 120) {
          setSavedBreakDuration(mins);
          showToast(`Đã đặt thời gian nghỉ: ${mins}p`, '☕');
          elInputCustomBreakMins.value = '';
          closeBreakPopup();
        }
      };
      elBtnSaveCustomBreak.addEventListener('click', saveCustomBreak);
      elInputCustomBreakMins.addEventListener('keydown', e => {
        if (e.key === 'Enter') saveCustomBreak();
      });
    }
    if (elBtnTriggerManualBreak) {
      elBtnTriggerManualBreak.addEventListener('click', () => {
        closeBreakPopup();
        startBreakMode({
          reason: 'manual',
          taskTitle: '',
          durationMins: getSavedBreakDuration()
        });
      });
    }
    if (elBtnCloseBreakView) {
      elBtnCloseBreakView.addEventListener('click', () => {
        stopBreakTimer();
        closeMiniWindow();
      });
    }
    document.querySelectorAll('.btn-break-set-mins').forEach(btn => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.dataset.mins, 10);
        if (mins > 0) {
          switchBreakDuration(mins);
        }
      });
    });
    if (elBtnBreakAdd1m) {
      elBtnBreakAdd1m.addEventListener('click', () => extendBreakTime(1));
    }
    if (elBtnBreakAdd5m) {
      elBtnBreakAdd5m.addEventListener('click', () => extendBreakTime(5));
    }
    if (elBtnBreakStartPause) {
      elBtnBreakStartPause.addEventListener('click', toggleBreakStartPause);
    }
    if (elBtnBreakNextTask) {
      elBtnBreakNextTask.addEventListener('click', endBreakAndStartNextTask);
    }

    // Pre-session Checklist (Focus Ritual) Events
    if (elBtnTcStart) {
      elBtnTcStart.addEventListener('click', confirmTimerChecklistAndStart);
    }
    if (elBtnTcSkip) {
      elBtnTcSkip.addEventListener('click', skipTimerChecklistAndStart);
    }
    if (elBtnTcClose) {
      elBtnTcClose.addEventListener('click', () => closeTimerChecklistModal(false));
    }
    if (elBtnTcSettings) {
      elBtnTcSettings.addEventListener('click', openTimerChecklistEditor);
    }
    if (elTcItemsList) {
      elTcItemsList.addEventListener('click', e => {
        const btn = e.target.closest('[data-tc-item-id]');
        if (!btn) return;
        const itemId = btn.dataset.tcItemId;
        if (timerChecklistCheckedIds.has(itemId)) timerChecklistCheckedIds.delete(itemId);
        else timerChecklistCheckedIds.add(itemId);
        renderTimerChecklistReadyView();
        syncTcCountdownOnToggle();
      });
    }
    document.querySelectorAll('.tc-cd-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const store = getFreshStore();
        const sec = Number(btn.dataset.tcCd);
        if (store && Number.isFinite(sec)) {
          const saved = store.setRitualCountdownSec(sec);
          renderTimerChecklistEditorView();
          showToast(`Đếm ngược: ${saved}s`, '⏳');
        }
      });
    });
    if (elBtnTcEditorSaveCd && elTcEditorCountdown) {
      const saveCdHandler = () => {
        const store = getFreshStore();
        if (!store) return;
        const saved = store.setRitualCountdownSec(elTcEditorCountdown.value);
        renderTimerChecklistEditorView();
        showToast(`Đếm ngược: ${saved}s`, '⏳');
      };
      elBtnTcEditorSaveCd.addEventListener('click', saveCdHandler);
      elTcEditorCountdown.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveCdHandler();
        }
      });
    }
    if (elBtnTcEditorBack) {
      elBtnTcEditorBack.addEventListener('click', closeTimerChecklistEditor);
    }
    if (elBtnTcEditorDone) {
      elBtnTcEditorDone.addEventListener('click', closeTimerChecklistEditor);
    }
    if (elTcEditorBucketSelect) {
      elTcEditorBucketSelect.addEventListener('change', () => {
        tcEditorBucketKey = elTcEditorBucketSelect.value || 'default';
        tcEditingItemId = null;
        renderTimerChecklistEditorView();
      });
    }
    if (elBtnTcEditorDelTag) {
      elBtnTcEditorDelTag.addEventListener('click', () => {
        const store = getFreshStore();
        if (store && tcEditorBucketKey !== 'default') {
          store.deleteRitualTag(tcEditorBucketKey);
          tcEditorBucketKey = 'default';
          renderTimerChecklistEditorView();
        }
      });
    }
    if (elBtnTcEditorCreateTag && elTcEditorNewTag) {
      const createTagHandler = () => {
        const store = getFreshStore();
        if (!store) return;
        const created = store.createRitualTag(elTcEditorNewTag.value, false);
        if (created) {
          tcEditorBucketKey = created.key;
          elTcEditorNewTag.value = '';
          renderTimerChecklistEditorView();
          if (elTcEditorNewItem) elTcEditorNewItem.focus();
        }
      };
      elBtnTcEditorCreateTag.addEventListener('click', createTagHandler);
      elTcEditorNewTag.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          createTagHandler();
        }
      });
    }
    if (elBtnTcEditorAddItem && elTcEditorNewItem) {
      const addItemHandler = () => {
        const store = getFreshStore();
        if (!store) return;
        const added = store.addRitualItem(tcEditorBucketKey, elTcEditorNewItem.value);
        if (added) {
          elTcEditorNewItem.value = '';
          renderTimerChecklistEditorView();
        }
      };
      elBtnTcEditorAddItem.addEventListener('click', addItemHandler);
      elTcEditorNewItem.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addItemHandler();
        }
      });
    }
    if (elBtnTcEditorReset) {
      elBtnTcEditorReset.addEventListener('click', () => {
        const store = getFreshStore();
        if (!store) return;
        store.resetFocusRitualsToDefault();
        tcEditorBucketKey = 'default';
        tcEditingItemId = null;
        renderTimerChecklistEditorView();
        showToast('Đã khôi phục mẫu Focus Ritual', '🔄');
      });
    }
    if (elTcEditorItemsList) {
      elTcEditorItemsList.addEventListener('click', e => {
        const btn = e.target.closest('[data-tc-act]');
        if (!btn) return;
        const store = getFreshStore();
        if (!store) return;
        const act = btn.dataset.tcAct;
        const id = btn.dataset.id;
        if (act === 'move') {
          store.moveRitualItem(tcEditorBucketKey, id, Number(btn.dataset.dir) || -1);
          renderTimerChecklistEditorView();
        } else if (act === 'edit') {
          tcEditingItemId = id;
          renderTimerChecklistEditorView();
          setTimeout(() => {
            const inp = $('#tc-inline-edit-input');
            if (inp) { inp.focus(); inp.select(); }
          }, 20);
        } else if (act === 'save-edit') {
          const inp = $('#tc-inline-edit-input');
          if (inp && store.updateRitualItem(tcEditorBucketKey, id, inp.value)) {
            tcEditingItemId = null;
            renderTimerChecklistEditorView();
          }
        } else if (act === 'del') {
          store.deleteRitualItem(tcEditorBucketKey, id);
          renderTimerChecklistEditorView();
        }
      });
      elTcEditorItemsList.addEventListener('keydown', e => {
        if (e.target && e.target.id === 'tc-inline-edit-input') {
          if (e.key === 'Enter') {
            e.preventDefault();
            const store = getFreshStore();
            if (store && tcEditingItemId && store.updateRitualItem(tcEditorBucketKey, tcEditingItemId, e.target.value)) {
              tcEditingItemId = null;
              renderTimerChecklistEditorView();
            }
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            tcEditingItemId = null;
            renderTimerChecklistEditorView();
          }
        }
      });
    }

    // Bấm vào Toast để ẩn ngay lập tức
    if (elToast) {
      elToast.addEventListener('click', () => hideToast());
    }

    // Đóng popup cài đặt giờ nghỉ khi click ra ngoài
    document.addEventListener('click', e => {
      if (elPopupBreakConfig && !elPopupBreakConfig.classList.contains('hidden')) {
        const isClickInside = elPopupBreakConfig.contains(e.target);
        const isClickBtn = elBtnBreakConfig && elBtnBreakConfig.contains(e.target);
        if (!isClickInside && !isClickBtn) {
          closeBreakPopup();
        }
      }
    });

    // Tự động chốt và lưu thời gian khi cửa sổ bị tắt, reload hoặc app chuẩn bị thoát
    window.addEventListener('beforeunload', () => {
      stopTimerChecklistCountdowns();
      commitElapsedTime();
      saveCurrentSession(currentTaskId, timerSeconds, false);
    });

    window.addEventListener('pagehide', () => {
      stopTimerChecklistCountdowns();
      commitElapsedTime();
      saveCurrentSession(currentTaskId, timerSeconds, false);
    });

    // Phím tắt bàn phím
    document.addEventListener('keydown', e => {
      const checklistOpen = elModalChecklist && !elModalChecklist.classList.contains('hidden');
      if (checklistOpen) {
        if (isTcEditorOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            if (tcEditingItemId) {
              tcEditingItemId = null;
              renderTimerChecklistEditorView();
            } else {
              closeTimerChecklistEditor();
            }
          }
          return;
        }

        if (e.key >= '1' && e.key <= '9') {
          e.preventDefault();
          const store = getFreshStore();
          if (!store) return;
          const items = store.getRitualChecklistForTask(currentTaskId).items || [];
          const item = items[Number(e.key) - 1];
          if (item) {
            if (timerChecklistCheckedIds.has(item.id)) timerChecklistCheckedIds.delete(item.id);
            else timerChecklistCheckedIds.add(item.id);
            renderTimerChecklistReadyView();
            syncTcCountdownOnToggle();
          }
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          skipTimerChecklistAndStart();
          return;
        }
        if (e.key === 'Enter') {
          if (e.target === elBtnTcSettings || e.target === elBtnTcClose || e.target.closest('[data-tc-item-id]')) {
            return;
          }
          e.preventDefault();
          if (e.target === elBtnTcSkip) skipTimerChecklistAndStart();
          else confirmTimerChecklistAndStart();
          return;
        }
        if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
          e.preventDefault();
          return;
        }
      }

      if (e.key === 'Escape') {
        if (elModalPauseCheckpoint && elModalPauseCheckpoint.classList && !elModalPauseCheckpoint.classList.contains('hidden')) {
          closePauseCheckpointModal(false);
        } else if (elPopupBreakConfig && !elPopupBreakConfig.classList.contains('hidden')) {
          closeBreakPopup();
        } else if (elModalOverrun && !elModalOverrun.classList.contains('hidden')) {
          closeOverrunModal(true);
        } else if (isBreakModeActive) {
          stopBreakTimer();
          closeMiniWindow();
        } else {
          requestCloseWithCheckpoint();
        }
      } else if (
        e.code === 'Space' &&
        e.target.tagName !== 'BUTTON' &&
        e.target.tagName !== 'INPUT' &&
        e.target.tagName !== 'TEXTAREA' &&
        (!elModalPauseCheckpoint || !elModalPauseCheckpoint.classList || elModalPauseCheckpoint.classList.contains('hidden'))
      ) {
        e.preventDefault();
        if (isBreakModeActive) {
          toggleBreakStartPause();
        } else {
          toggleStartPause();
        }
      }
    });

    // Lắng nghe thay đổi localStorage từ cửa sổ khác
    window.addEventListener('storage', e => {
      if (e.key === STORAGE_KEY || e.key === ACTIVE_TASK_KEY) {
        let st = null;
        if (e.key === STORAGE_KEY) {
          st = getRoadmapState();
          const effectiveTheme = (!st || st.uiThemeVersion !== 2) ? 'dark' : (st.theme || 'dark');
          applyTheme(effectiveTheme);
        }
        // Chỉ reload dữ liệu task khi timer không đang chạy và không mở checklist để tránh gián đoạn
        if (!isRunning && !isBreakModeActive && (!elModalChecklist || elModalChecklist.classList.contains('hidden'))) {
          loadTaskData();
        } else if (st) {
          const info = findTargetItem(st, currentTaskId);
          if (info) syncCachedTaskMeta(info);
        }
      }
    });

    // Lắng nghe sự kiện IPC từ Main Process nếu có
    if (ipcRenderer) {
      ipcRenderer.on('set-timer-task', (event, payload) => {
        const opts = (payload && typeof payload === 'object') ? payload : { taskId: payload, autoStart: false };
        const taskId = opts.taskId;
        // Chốt và lưu thời gian của task cũ trước khi chuyển sang task mới
        commitElapsedTime();
        saveCurrentSession(currentTaskId, timerSeconds, false);
        currentTaskId = taskId;
        localStorage.setItem(ACTIVE_TASK_KEY, String(taskId));
        loadTaskData({ autoStart: !!opts.autoStart });
      });

      ipcRenderer.on('theme-changed', (event, theme) => {
        applyTheme(theme === 'light' ? 'light' : 'dark');
      });
    }
  }

  // Khởi động
  const initialAutoStart = typeof window !== 'undefined' && window.location && typeof URLSearchParams === 'function'
    ? new URLSearchParams(window.location.search).get('autoStart') === '1'
    : false;
  loadTaskData({ autoStart: initialAutoStart });
  bindEvents();
})();
