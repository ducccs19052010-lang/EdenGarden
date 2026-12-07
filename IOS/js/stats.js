/**
 * Eden Garden – Performance & Intelligence Analytics Dashboard
 * Standard: Linear Analytics & Modern Executive Dashboard
 * Features: True Focus Time, Velocity Rhythm, Goal Distribution, Actionable Insights & Clean Drill-down
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'eden-roadmap-v4-state';

  // Safely import Electron IPC if available
  let ipcRenderer = null;
  try {
    if (typeof window !== 'undefined' && window.require) {
      ipcRenderer = window.require('electron').ipcRenderer;
    }
  } catch (err) {}

  // DOM Elements
  const $ = selector => document.querySelector(selector);
  const $$ = selector => document.querySelectorAll(selector);

  const elMonthFilter = $('#month-filter');
  const elBtnRefresh = $('#btn-refresh');
  const elBtnCopyMd = $('#btn-copy-md');
  const elThemeToggle = $('#theme-toggle');
  const elThemeIcon = $('#theme-icon');

  // KPI Elements
  const elKpiActualTime = $('#kpi-actual-time');
  const elKpiPlannedTime = $('#kpi-planned-time');
  const elKpiTimeRatioBadge = $('#kpi-time-ratio-badge');
  const elKpiEstTime = $('#kpi-est-time');
  const elKpiTimeDiffBadge = $('#kpi-time-diff-badge');

  const elKpiTasksDone = $('#kpi-tasks-done');
  const elKpiTasksPct = $('#kpi-tasks-pct');
  const elKpiTasksProgress = $('#kpi-tasks-progress');
  const elKpiTasksSubline = $('#kpi-tasks-subline');

  const elKpiMustCount = $('#kpi-must-count');
  const elKpiMustPct = $('#kpi-must-pct');
  const elKpiMustProgress = $('#kpi-must-progress');
  const elKpiMustBadge = $('#kpi-must-badge');

  const elKpiMilestonesDone = $('#kpi-milestones-done');
  const elKpiMilestoneNext = $('#kpi-milestone-next');
  const elKpiMilestoneBadge = $('#kpi-milestone-badge');
  const elKpiScore = $('#kpi-score');
  const elKpiScoreBadge = $('#kpi-score-badge');
  const elKpiAccuracyPct = $('#kpi-accuracy-pct');

  // Velocity & Heatmap Elements
  const elVelocityStreakBadge = $('#velocity-streak-badge');
  const elVelocityAvgBadge = $('#velocity-avg-badge');
  const elVelocityPeakBadge = $('#velocity-peak-badge');
  const elVelocityBarWrap = $('#velocity-bar-wrap');
  const elVelocityHeatmapWrap = $('#velocity-heatmap-wrap');
  const elBtnVelModeBoth = $('#btn-vel-mode-both');
  const elBtnVelModeBar = $('#btn-vel-mode-bar');
  const elBtnVelModeHeatmap = $('#btn-vel-mode-heatmap');
  const elBtnHmRange6m = $('#btn-hm-range-6m');
  const elBtnHmRange12m = $('#btn-hm-range-12m');
  const elBtnHmRangeYear = $('#btn-hm-range-year');
  const elHeatmapSummaryText = $('#heatmap-summary-text');
  const elHeatmapGridScroll = $('#heatmap-grid-scroll');
  const elHeatmapGridWrap = $('#heatmap-grid-wrap');
  const elHeatmapDayDetail = $('#heatmap-day-detail');
  const elHeatmapTooltip = $('#heatmap-tooltip');

  // Smart Forecasting Elements
  const elFcStatusPill = $('#forecast-status-pill');
  const elFcCompletionDate = $('#fc-completion-date');
  const elFcDiffDaysBadge = $('#fc-diff-days-badge');
  const elFcVelocityText = $('#fc-velocity-text');
  const elFcRequiredPace = $('#fc-required-pace');
  const elFcWorkloadFeasibility = $('#fc-workload-feasibility');
  const elFcBiasText = $('#fc-bias-text');
  const elFcBiasBadge = $('#fc-bias-badge');
  const elFcBiasSubtext = $('#fc-bias-subtext');

  // Trajectory & Subchart Elements
  const elTrajectoryStatusBadge = $('#trajectory-status-badge');
  const elTrajectoryDeltaBadge = $('#trajectory-delta-badge');
  const elTrajectorySummaryText = $('#trajectory-summary-text');

  const elSubchartTitle = $('#subchart-title');
  const elSubchartDesc = $('#subchart-desc');
  const elSubchartIcon = $('#subchart-icon');
  const elBtnSubchartCompare = $('#btn-subchart-compare');
  const elBtnSubchartFocus = $('#btn-subchart-focus');
  const elBtnSubchartDow = $('#btn-subchart-dow');
  const elSubchartEmptyState = $('#subchart-empty-state');
  const elSubchartFooterLeft = $('#subchart-footer-left');
  const elSubchartFooterRight = $('#subchart-footer-right');
  const elSubchartThisWeekTotal = $('#subchart-thisweek-total');
  const elSubchartThisWeekPeak = $('#subchart-thisweek-peak');
  const elSubchartHistTotal = $('#subchart-hist-total');
  const elSubchartHistPeak = $('#subchart-hist-peak');

  // Table Elements
  const elStatsTableBody = $('#stats-table-body');
  const elTableSummaryTag = $('#table-summary-tag');
  const elBtnPrioActual = $('#btn-prio-actual');
  const elBtnPrioEst = $('#btn-prio-est');
  const elPriorityDesc = $('#priority-chart-desc');
  const elPriorityEmptyState = $('#priority-empty-state');

  // AI Advisor & Settings Elements
  const elAiAdvisorPanel = $('#ai-advisor-panel');
  const elAiAdvisorContent = $('#ai-advisor-content');
  const elAiLastAnalyzed = $('#ai-last-analyzed');
  const elBtnTriggerAi = $('#btn-trigger-ai-analysis');
  const elBtnTriggerAiText = $('#btn-trigger-ai-text');

  const elModalAiSettings = $('#modal-ai-settings');
  const elBtnOpenAiSettings = $('#btn-open-ai-settings');
  const elBtnCloseAiSettings = $('#btn-close-ai-settings');
  const elInputGeminiKey = $('#input-gemini-key');
  const elBtnToggleKeyVis = $('#btn-toggle-key-visibility');
  const elBtnTestAiKey = $('#btn-test-ai-key');
  const elBtnSaveAiKey = $('#btn-save-ai-key');
  const elBtnClearAiKey = $('#btn-clear-ai-key');
  const elAiKeyStatusText = $('#ai-key-status-text');

  const AI_KEY_STORAGE = 'eden_gemini_api_key';
  const AI_ANALYSIS_CACHE = 'eden_last_ai_analysis';
  const AI_SELECTED_STRATEGY = 'eden_selected_ai_strategy';
  const DAILY_TARGET_PACE_STORAGE = 'eden_daily_target_pace';
  const VELOCITY_VIEW_MODE_STORAGE = 'eden_velocity_view_mode';
  const HEATMAP_RANGE_STORAGE = 'eden_heatmap_range';
  const WORKING_MODEL_STORAGE = 'eden_working_gemini_model';
  const GEMINI_MODEL = 'gemini-3.1-flash-lite-preview';

  // Clean obsolete cached models
  try {
    const cachedM = localStorage.getItem(WORKING_MODEL_STORAGE);
    if (cachedM && !cachedM.includes('gemini-3.1-flash-lite-preview')) {
      localStorage.removeItem(WORKING_MODEL_STORAGE);
    }
  } catch (e) {}

  let latestForecastContext = null;
  let lastAIAnalysisResult = null;

  // Chart instances & states
  let chartDailyVelocity = null;
  let chartBurnupTrajectory = null;
  let chartSubMetric = null;
  let chartEnergyBalance = null;
  let chartWeeklyRhythm = null;
  let chartGoalsTime = null;
  let chartPriorityDoughnut = null;
  let chartGoalsProgress = null;
  let subchartMode = 'compare'; // 'compare' | 'focus' (this week) | 'dow' (past weeks)
  let velocityViewMode = 'both'; // 'both' | 'bar' | 'heatmap'
  let heatmapRange = '12m'; // '6m' | '12m' | 'year'
  let selectedHeatmapDate = null;
  let heatmapLookupMap = {};
  let priorityMetric = 'actual'; // 'actual' | 'est' (compatibility)
  const expandedGoalIds = new Set(); // Tracks accordion state
  let lastGoalStats = [];
  let lastTasks = [];
  let lastEffectiveYM = '';

  try {
    const savedVelMode = localStorage.getItem(VELOCITY_VIEW_MODE_STORAGE);
    if (savedVelMode && ['both', 'bar', 'heatmap'].includes(savedVelMode)) {
      velocityViewMode = savedVelMode;
    }
    const savedHmRange = localStorage.getItem(HEATMAP_RANGE_STORAGE);
    if (savedHmRange && ['6m', '12m', 'year'].includes(savedHmRange)) {
      heatmapRange = savedHmRange;
    }
  } catch (e) {}

  const elViewStats = $('#view-stats');
  function isEmbeddedSPA() {
    return Boolean(elViewStats && typeof window !== 'undefined' && window.EdenApp);
  }
  function isStatsViewActive() {
    if (!elViewStats) return true;
    return !elViewStats.classList.contains('hidden');
  }

  // --- LOCALSTORAGE DATA ---
  const SYNC_META_KEY = 'eden_last_sync_meta';
  let lastRenderedStorageRaw = null;
  let pendingStatsRefreshOnVisible = false;
  let statsNeedsRefresh = true;
  let lastLiveTimerRenderMs = 0;

  function readExternalSyncHint() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const metaRaw = localStorage.getItem(SYNC_META_KEY);
      if (!metaRaw) return null;
      const meta = JSON.parse(metaRaw);
      if (meta && typeof meta === 'object' && (Date.now() - Number(meta.ts || 0)) < 5000) {
        return meta;
      }
    } catch (e) {}
    return null;
  }

  function syncDashboardFromExternal(preferredKind = 'full') {
    try {
      if (typeof localStorage !== 'undefined') {
        const currentRaw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('eden-roadmap-v3-state');
        if (lastRenderedStorageRaw !== null && currentRaw === lastRenderedStorageRaw) {
          return;
        }
      }
    } catch (e) {}

    let resolvedKind = preferredKind;
    if (resolvedKind === 'auto') {
      const hint = readExternalSyncHint();
      resolvedKind = (hint && hint.kind === 'timer_progress') ? 'timer_progress' : 'full';
    }

    if (resolvedKind === 'timer_progress' && typeof document !== 'undefined' && document.hidden) {
      pendingStatsRefreshOnVisible = true;
      return;
    }

    renderDashboard();
  }

  function getRoadmapState() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('eden-roadmap-v3-state');
        if (!raw) return null;
        const state = JSON.parse(raw);
        if (state) {
          if (state.timeLogs) delete state.timeLogs;
          if (Array.isArray(state.tasks)) {
            const validGoalIds = new Set((state.goals || []).map(g => g.id));
            let changed = false;
            state.tasks = state.tasks.filter(t => {
              if (t.g && !validGoalIds.has(t.g)) {
                if (!t.d) {
                  changed = true;
                  return false; // Remove ghost task
                }
                t.g = '';
                changed = true;
              }
              return true;
            });
            if (changed) {
              saveRoadmapState(state);
            }
          }
        }
        return state;
      }
      return null;
    } catch (e) {
      console.error('Không thể đọc dữ liệu roadmap từ localStorage:', e);
      return null;
    }
  }

  function saveRoadmapState(state) {
    try {
      if (typeof localStorage !== 'undefined') {
        const serialized = JSON.stringify(state);
        lastRenderedStorageRaw = serialized;
        localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (e) {
      console.error('Không thể ghi dữ liệu roadmap vào localStorage:', e);
    }
  }

  // --- UTILITY FORMATTERS ---
  function formatMinsToHours(totalMinutes) {
    const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  // --- ACTUAL TIME HELPERS (TRUE HISTORICAL WORK DATE ATTRIBUTION) ---
  function getTaskActualMinOnDate(task, dateIso) {
    if (!task || !dateIso) return 0;
    if (task.dailyActualMin && typeof task.dailyActualMin === 'object' && Object.keys(task.dailyActualMin).length > 0) {
      return Math.max(0, Number(task.dailyActualMin[dateIso]) || 0);
    }
    if (task.d === dateIso) {
      return Math.max(0, Number(task.actualMin) || 0);
    }
    return 0;
  }

  function getTaskActualMinInMonth(task, ym) {
    if (!task) return 0;
    if (task.dailyActualMin && typeof task.dailyActualMin === 'object' && Object.keys(task.dailyActualMin).length > 0) {
      if (!ym) {
        return Object.values(task.dailyActualMin).reduce((sum, v) => sum + (Number(v) || 0), 0);
      }
      return Object.entries(task.dailyActualMin)
        .filter(([d]) => d.startsWith(ym))
        .reduce((sum, [, m]) => sum + (Number(m) || 0), 0);
    }
    if (!ym || (task.d && task.d.startsWith(ym))) {
      return Math.max(0, Number(task.actualMin) || 0);
    }
    return 0;
  }

  function getHabitActualMinInMonth(habit, ym) {
    if (!habit || !habit.logs || typeof habit.logs !== 'object') return 0;
    return Object.entries(habit.logs).reduce((sum, [dStr, log]) => {
      if (!log || typeof log !== 'object') return sum;
      if (ym && !dStr.startsWith(ym)) return sum;
      return sum + Math.max(0, Number(log.min) || 0);
    }, 0);
  }

  function computeGlobalStreakSummary(allTasks, customSettings, allHabits = undefined) {
    if (typeof window !== 'undefined' && window.EdenStore && typeof window.EdenStore.calculateStreakSummary === 'function') {
      return window.EdenStore.calculateStreakSummary(allTasks, customSettings, new Date(), allHabits);
    }
    if (typeof require === 'function') {
      try {
        const storeMod = require('./store.js');
        if (storeMod && typeof storeMod.calculateStreakSummary === 'function') {
          return storeMod.calculateStreakSummary(allTasks, customSettings, new Date(), allHabits);
        }
      } catch (e) {}
    }
    const src = (customSettings && typeof customSettings === 'object') ? customSettings : {};
    return {
      currentStreak: 0,
      bestStreak: 0,
      todayMin: 0,
      dailyGoalMin: Math.max(1, Math.min(360, Math.round(Number(src.dailyGoalMin) || 15))),
      keptToday: false,
      freezesAvailable: 0,
      maxFreezes: 2
    };
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function refreshLucideIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // --- STATS TAB SWITCHER ENGINE ---
  let currentStatsTab = 'overview';
  let chartCultivationSources = null;
  let chartCultivationTimeline = null;

  function switchStatsTab(tabId) {
    if (!['overview', 'velocity', 'cultivation', 'ai'].includes(tabId)) {
      tabId = 'overview';
    }
    currentStatsTab = tabId;
    try {
      localStorage.setItem('eden_stats_active_tab', tabId);
    } catch (e) {}

    const tabBtns = $$('.stats-tab-btn');
    tabBtns.forEach(btn => {
      const btnTab = btn.getAttribute('data-stats-tab');
      const isTarget = btnTab === tabId;
      if (isTarget) {
        btn.className = 'stats-tab-btn flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition text-[#0D3B38] bg-[#FFFFFF] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 font-bold dark:shadow-none';
      } else {
        btn.className = 'stats-tab-btn flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';
      }

      const iconEl = btn.querySelector('.stats-tab-icon') || btn.querySelector('svg, i');
      if (iconEl) {
        const iconBase = 'stats-tab-icon w-3.5 h-3.5';
        if (isTarget) {
          iconEl.setAttribute('class', `${iconBase} text-[#0F766E] dark:text-[#121817]`);
        } else if (btnTab === 'ai') {
          iconEl.setAttribute('class', `${iconBase} text-[#B45309] dark:text-[#FBBF24]`);
        } else if (btnTab === 'cultivation') {
          iconEl.setAttribute('class', `${iconBase} text-[#0F766E] dark:text-[#FBBF24]`);
        } else {
          iconEl.setAttribute('class', `${iconBase} text-[#0F766E] dark:text-[#2DD4BF]`);
        }
      }

      const kbdEl = btn.querySelector('.stats-tab-kbd') || btn.querySelector('kbd');
      if (kbdEl) {
        kbdEl.className = isTarget
          ? 'stats-tab-kbd hidden sm:inline-block text-[10px] font-mono px-1 rounded bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#121817]/15 dark:text-[#121817]'
          : 'stats-tab-kbd hidden sm:inline-block text-[10px] font-mono px-1 rounded bg-[#FFFFFF] text-[#52605D] dark:bg-[#1A2422] dark:text-[#94A3B8]';
      }
    });

    const tabPanes = $$('.stats-tab-pane');
    tabPanes.forEach(pane => {
      if (pane.id === `stats-pane-${tabId}`) {
        pane.classList.remove('hidden');
      } else {
        pane.classList.add('hidden');
      }
    });

    // Resize Chart.js instances to avoid zero-dimension canvas issues when transitioning
    requestAnimationFrame(() => {
      try {
        if (tabId === 'overview') {
          if (chartBurnupTrajectory && typeof chartBurnupTrajectory.resize === 'function') {
            chartBurnupTrajectory.resize();
          }
        } else if (tabId === 'velocity') {
          if (velocityViewMode !== 'heatmap' && chartDailyVelocity && typeof chartDailyVelocity.resize === 'function') {
            chartDailyVelocity.resize();
          }
          if (chartSubMetric && typeof chartSubMetric.resize === 'function') {
            chartSubMetric.resize();
          }
          if (elHeatmapGridScroll && heatmapRange !== 'year' && !selectedHeatmapDate) {
            elHeatmapGridScroll.scrollLeft = elHeatmapGridScroll.scrollWidth;
          }
        } else if (tabId === 'cultivation') {
          if (chartCultivationSources && typeof chartCultivationSources.resize === 'function') {
            chartCultivationSources.resize();
          }
          if (chartCultivationTimeline && typeof chartCultivationTimeline.resize === 'function') {
            chartCultivationTimeline.resize();
          }
        }
      } catch (e) {}
    });

    if (tabId !== 'velocity') {
      hideHeatmapTooltip();
    }
    refreshLucideIcons();
  }

  function showToast(msg, icon = 'sparkles') {
    if (typeof window !== 'undefined' && window.EdenUI && typeof window.EdenUI.showToast === 'function') {
      window.EdenUI.showToast(msg, icon);
      return;
    }
    const t = $('#toast');
    if (!t) return;
    const msgEl = $('#toast-msg');
    if (msgEl) msgEl.textContent = msg;

    t.classList.remove('hidden');
    requestAnimationFrame(() => {
      t.classList.remove('translate-y-2', 'opacity-0');
    });

    clearTimeout(window._statsToastTimer);
    window._statsToastTimer = setTimeout(() => {
      t.classList.add('translate-y-2', 'opacity-0');
      setTimeout(() => t.classList.add('hidden'), 250);
    }, 2600);
  }

  // --- THEME MANAGEMENT ---
  function isDarkMode() {
    return document.documentElement.classList.contains('dark');
  }

  function getActiveThemePresetId() {
    if (typeof window !== 'undefined' && window.EdenStore && typeof window.EdenStore.getEffectiveThemeConfig === 'function') {
      return window.EdenStore.getEffectiveThemeConfig().themePreset || 'eden';
    }
    const datasetPreset = document.documentElement && document.documentElement.dataset && document.documentElement.dataset.edenTheme;
    if (datasetPreset) return datasetPreset;
    const raw = getRoadmapState();
    if (raw && typeof raw.themePreset === 'string') return raw.themePreset;
    return 'eden';
  }

  function getChartColors(dark) {
    const mode = dark ? 'dark' : 'light';
    const presetId = getActiveThemePresetId();
    if (typeof window !== 'undefined' && window.EdenThemes && typeof window.EdenThemes.getChartPalette === 'function') {
      return window.EdenThemes.getChartPalette(mode, presetId);
    }
    return {
      isDark: dark,
      primaryLine: dark ? '#2DD4BF' : '#0D3B38',
      primaryFill: dark ? 'rgba(45, 212, 191, 0.14)' : 'rgba(45, 212, 191, 0.22)',
      targetLine: dark ? '#52605D' : '#94A3B8',
      velocityBar: dark ? '#2DD4BF' : '#0D3B38',
      velocityBarHover: dark ? '#5EEAD4' : '#2DD4BF',
      velocityTrack: dark ? '#2A3B38' : '#E6F0EC',
      gridColor: dark ? '#2A3B38' : '#DCE5E2',
      tickColor: dark ? '#94A3B8' : '#52605D',
      gold: dark ? '#FBBF24' : '#D97706'
    };
  }

  function applyTheme(theme) {
    if (isEmbeddedSPA()) return;
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.classList.add('dark');
      if (elThemeIcon) elThemeIcon.innerHTML = '<i data-lucide="moon" class="w-4 h-4 text-[#2DD4BF]"></i>';
    } else {
      document.documentElement.classList.remove('dark');
      if (elThemeIcon) elThemeIcon.innerHTML = '<i data-lucide="sun" class="w-4 h-4 text-[#0D3B38]"></i>';
    }
    if (ipcRenderer) {
      try {
        ipcRenderer.send('set-titlebar-theme', isDark ? 'dark' : 'light');
      } catch (e) {}
    }
    refreshLucideIcons();
  }

  function toggleTheme() {
    if (isEmbeddedSPA() && window.EdenApp && typeof window.EdenApp.toggleTheme === 'function') {
      window.EdenApp.toggleTheme();
      return;
    }
    const state = getRoadmapState() || {};
    const newTheme = isDarkMode() ? 'light' : 'dark';
    state.theme = newTheme;
    state.uiThemeVersion = 2;
    saveRoadmapState(state);
    applyTheme(newTheme);
    renderDashboard();
  }

  // --- DYNAMIC MONTH FILTER GENERATOR ---
  function populateMonthFilter(state, selectedValue) {
    if (!elMonthFilter) return;

    const now = new Date();
    const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthsSet = new Set();
    monthsSet.add(currentYM);

    (state.goals || []).forEach(g => {
      if (g.ym) monthsSet.add(g.ym);
    });

    (state.tasks || []).forEach(t => {
      if (t.d && t.d.length >= 7) monthsSet.add(t.d.slice(0, 7));
      if (t.deadline && t.deadline.length >= 7) monthsSet.add(t.deadline.slice(0, 7));
    });

    const sortedMonths = Array.from(monthsSet).sort().reverse();
    const prevVal = selectedValue || elMonthFilter.value || 'current';

    let optionsHtml = `<option value="current">Tháng hiện tại (${currentYM.slice(5)}/${currentYM.slice(0, 4)})</option>`;
    sortedMonths.forEach(m => {
      const [year, month] = m.split('-');
      optionsHtml += `<option value="${m}">Tháng ${month}/${year}</option>`;
    });
    optionsHtml += `<option value="all">Toàn bộ thời gian (Tất cả)</option>`;

    elMonthFilter.innerHTML = optionsHtml;
    if (elMonthFilter.options && Array.from(elMonthFilter.options).some(opt => opt.value === prevVal)) {
      elMonthFilter.value = prevVal;
    } else {
      elMonthFilter.value = 'current';
    }
  }

  // --- MAIN ANALYTICS ENGINE ---
  function renderDashboard() {
    try {
      if (typeof localStorage !== 'undefined') {
        lastRenderedStorageRaw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('eden-roadmap-v3-state');
      }
    } catch (e) {}
    pendingStatsRefreshOnVisible = false;
    statsNeedsRefresh = false;
    const state = getRoadmapState();
    if (!state) {
      if (!isEmbeddedSPA()) applyTheme('dark');
      return;
    }

    const effectiveTheme = state.uiThemeVersion !== 2 ? 'dark' : (state.theme || 'dark');
    if (!isEmbeddedSPA()) applyTheme(effectiveTheme);

    const now = new Date();
    const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const filterMode = elMonthFilter ? elMonthFilter.value : 'current';
    const effectiveYM = filterMode === 'current' ? currentYM : (filterMode === 'all' ? null : filterMode);

    const allGoals = Array.isArray(state.goals) ? state.goals : [];
    const allTasks = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t && t.id !== undefined && t.id !== null);
    const allHabits = Array.isArray(state.habits) ? state.habits : [];

    // Lọc dữ liệu theo tháng
    const goals = effectiveYM
      ? allGoals.filter(g => (g.ym || currentYM) === effectiveYM)
      : allGoals;

    const goalIds = new Set(goals.map(g => g.id));
    const tasks = effectiveYM
      ? allTasks.filter(t => {
          if (goalIds.has(t.g)) return true;
          if (t.d && t.d.startsWith(effectiveYM)) return true;
          if (t.isExam && t.deadline && t.deadline.startsWith(effectiveYM)) return true;
          if (t.dailyActualMin && typeof t.dailyActualMin === 'object') {
            if (Object.keys(t.dailyActualMin).some(k => k.startsWith(effectiveYM) && Number(t.dailyActualMin[k]) > 0)) {
              return true;
            }
          }
          if (!t.g && !t.d && !t.deadline) return true;
          return false;
        })
      : allTasks;

    // --- 1. TÍNH TOÁN CÁC CHỈ SỐ CỐT LÕI (CORE KPIS) ---
    let totalPlannedMin = 0;   // Tổng kế hoạch thời gian (sum t.min)
    let totalActualMin = 0;    // Tổng thời gian bấm giờ thực tế (sum t.actualMin)
    let doneTasksCount = 0;    // Số task đã hoàn thành (t.s === 'done')
    let completedPlannedMin = 0; // Kế hoạch của các task đã hoàn thành
    let inProgressCount = 0;
    let mustTotal = 0;
    let mustDone = 0;
    let milestonesTotal = 0;
    let milestonesDone = 0;
    let upcomingExams = [];

    let actualByPriority = { HARD: 0, MEDIUM: 0, EASY: 0 };
    let estByPriority = { HARD: 0, MEDIUM: 0, EASY: 0 };
    let countByPriority = { HARD: 0, MEDIUM: 0, EASY: 0 };

    tasks.forEach(t => {
      // Chuẩn hóa mức ưu tiên
      let prio = t.priority;
      if (prio === 'MUST') prio = 'HARD';
      else if (prio === 'SHOULD') prio = 'MEDIUM';
      else if (prio === 'BONUS') prio = 'EASY';
      if (!['HARD', 'MEDIUM', 'EASY'].includes(prio)) prio = 'MEDIUM';

      const defaultMin = prio === 'HARD' ? 90 : (prio === 'EASY' ? 20 : 45);
      const est = Math.max(5, Number(t.min) || defaultMin);
      const actual = getTaskActualMinInMonth(t, effectiveYM);

      totalPlannedMin += est;
      totalActualMin += actual;

      actualByPriority[prio] += actual;
      estByPriority[prio] += est;
      countByPriority[prio] += 1;

      if (t.s === 'done') {
        doneTasksCount++;
        completedPlannedMin += est;
      } else if (t.s === 'doing') {
        inProgressCount++;
      }

      if (prio === 'HARD') {
        mustTotal++;
        if (t.s === 'done') mustDone++;
      }

      if (t.isExam) {
        const examDateStr = t.deadline || t.d;
        const inMonthScope = !effectiveYM || !examDateStr || String(examDateStr).slice(0, 7) === effectiveYM;
        if (inMonthScope) {
          milestonesTotal++;
          if (t.s === 'done') {
            milestonesDone++;
          } else if (examDateStr) {
            upcomingExams.push(t);
          }
        }
      }
    });

    const totalTasksCount = tasks.length;
    const donePct = totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0;
    const mustPct = mustTotal > 0 ? Math.round((mustDone / mustTotal) * 100) : 0;

    // --- 2. HIỂN THỊ 4 THẺ KPI TỔNG QUAN ---

    // KPI 1: Thời gian thực tế đã bấm giờ
    if (elKpiActualTime) elKpiActualTime.textContent = formatMinsToHours(totalActualMin);
    if (elKpiPlannedTime) elKpiPlannedTime.textContent = formatMinsToHours(totalPlannedMin);
    if (elKpiEstTime) elKpiEstTime.textContent = formatMinsToHours(totalPlannedMin);

    if (elKpiTimeRatioBadge) {
      if (totalPlannedMin > 0) {
        const ratio = Math.round((totalActualMin / totalPlannedMin) * 100);
        elKpiTimeRatioBadge.textContent = `${ratio}% kế hoạch`;
        if (ratio >= 80) {
          elKpiTimeRatioBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2 py-0.5 rounded-md text-[11px]';
        } else if (ratio >= 40) {
          elKpiTimeRatioBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38]/70 border border-[#DCE5E2] dark:border-[#2A3B38] px-2 py-0.5 rounded-md text-[11px]';
        } else {
          elKpiTimeRatioBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8] bg-[#E2E8F0] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] px-2 py-0.5 rounded-md text-[11px]';
        }
      } else {
        elKpiTimeRatioBadge.textContent = '0%';
        elKpiTimeRatioBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#94A3B8] dark:text-[#52605D] bg-[#E2E8F0] dark:bg-[#141D1B] border border-transparent dark:border-[#2A3B38] px-2 py-0.5 rounded-md text-[11px]';
      }
    }

    // KPI 2: Hoàn thành nhiệm vụ
    if (elKpiTasksDone) elKpiTasksDone.textContent = `${doneTasksCount}/${totalTasksCount}`;
    if (elKpiTasksPct) elKpiTasksPct.textContent = `${donePct}%`;
    if (elKpiTasksProgress) elKpiTasksProgress.style.width = `${donePct}%`;
    if (elKpiTasksSubline) {
      const pendingCount = totalTasksCount - doneTasksCount;
      const gDone = tasks.filter(t => t.g && goalIds.has(t.g) && t.s === 'done').length;
      const gTotal = tasks.filter(t => t.g && goalIds.has(t.g)).length;
      const fTotal = tasks.filter(t => !t.g || !goalIds.has(t.g)).length;
      if (gTotal > 0 && fTotal > 0) {
        elKpiTasksSubline.textContent = `${pendingCount} đang chờ · ${gDone}/${gTotal} mục tiêu cốt lõi`;
      } else {
        elKpiTasksSubline.textContent = `${pendingCount} nhiệm vụ đang chờ`;
      }
    }

    // KPI 3: Nhiệm vụ Khó (HARD Focus)
    if (elKpiMustCount) elKpiMustCount.textContent = `${mustDone}/${mustTotal}`;
    if (elKpiMustPct) elKpiMustPct.textContent = `${mustPct}%`;
    if (elKpiMustProgress) elKpiMustProgress.style.width = `${mustPct}%`;
    if (elKpiMustBadge) {
      if (mustTotal === 0) {
        elKpiMustBadge.textContent = 'Chưa có task HARD';
        elKpiMustBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#94A3B8] dark:text-[#52605D]';
      } else if (mustPct >= 80) {
        elKpiMustBadge.textContent = '✓ Xuất sắc';
        elKpiMustBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#0F766E] dark:text-[#2DD4BF]';
      } else if (mustPct >= 40) {
        elKpiMustBadge.textContent = 'Đang bám sát';
        elKpiMustBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#FBBF24]';
      } else {
        elKpiMustBadge.textContent = 'Cần tập trung';
        elKpiMustBadge.className = 'font-bold uppercase tracking-[0.05em] text-[#E55353] dark:text-[#F87171]';
      }
    }

    // KPI 4: Cột mốc & Kỳ thi (Milestones & Exams)
    if (elKpiMilestonesDone) elKpiMilestonesDone.textContent = `${milestonesDone}/${milestonesTotal}`;
    if (elKpiMilestoneNext) {
      if (milestonesTotal === 0) {
        elKpiMilestoneNext.innerHTML = `<span class="text-[#94A3B8] dark:text-[#52605D]">Chưa có kỳ thi mốc</span>`;
      } else if (upcomingExams.length === 0 && milestonesDone === milestonesTotal) {
        elKpiMilestoneNext.innerHTML = `<span class="text-[#0F766E] dark:text-[#2DD4BF] font-semibold flex items-center gap-1"><i data-lucide="check" class="w-3.5 h-3.5"></i> Đã hoàn thành mọi mốc</span>`;
      } else {
        // Find earliest upcoming exam
        upcomingExams.sort((a, b) => (a.deadline || a.d).localeCompare(b.deadline || b.d));
        const nextExam = upcomingExams[0];
        const examDateStr = nextExam.deadline || nextExam.d;
        const examDate = new Date(examDateStr + 'T00:00:00');
        const diffDays = Math.ceil((examDate.getTime() - now.getTime()) / (1000 * 3600 * 24));

        let countdownText = '';
        if (diffDays === 0) countdownText = '<b class="text-[#E55353] dark:text-[#F87171]">Hôm nay</b>';
        else if (diffDays > 0) countdownText = `còn <b class="text-[#B45309] dark:text-[#FBBF24]">${diffDays} ngày</b>`;
        else countdownText = `<b class="text-[#E55353] dark:text-[#F87171]">Quá hạn ${Math.abs(diffDays)} ngày</b>`;

        elKpiMilestoneNext.innerHTML = `
          <span class="flex items-center gap-1 truncate" title="${esc(nextExam.title)}">
            <i data-lucide="graduation-cap" class="w-3.5 h-3.5 text-[#FBBF24] dark:text-[#FBBF24] shrink-0"></i>
            <span class="truncate">${esc(nextExam.title)}: ${countdownText}</span>
          </span>
        `;
      }
    }

    // Compatibility backward metrics
    if (elKpiScore) elKpiScore.textContent = donePct;
    if (elKpiAccuracyPct) elKpiAccuracyPct.textContent = `${donePct}%`;

    // --- 3. DỮ LIỆU TỔNG HỢP THEO GOAL (CHO CHARTS VÀ TABLE) ---
    const goalStats = goals.map(g => {
      const gTasks = tasks.filter(t => t.g === g.id);
      const gDone = gTasks.filter(t => t.s === 'done').length;
      const gTotal = gTasks.length;
      const gPct = gTotal ? Math.round((gDone / gTotal) * 100) : 0;

      let gPlannedMin = 0;
      let gActualMin = 0;
      gTasks.forEach(t => {
        const defaultMin = t.priority === 'HARD' ? 90 : (t.priority === 'EASY' ? 20 : 45);
        gPlannedMin += Math.max(5, Number(t.min) || defaultMin);
        gActualMin += getTaskActualMinInMonth(t, effectiveYM);
      });

      return {
        goal: g,
        tasks: gTasks,
        doneCount: gDone,
        totalCount: gTotal,
        pct: gPct,
        plannedMin: gPlannedMin,
        workedEstMin: gPlannedMin, // compatibility
        estMin: gPlannedMin,       // compatibility
        actualMin: gActualMin,
        diff: gActualMin - gPlannedMin
      };
    });

    // Việc tự do (không thuộc mục tiêu)
    const freeTasks = tasks.filter(t => !t.g);
    if (freeTasks.length > 0) {
      const fDone = freeTasks.filter(t => t.s === 'done').length;
      let fPlannedMin = 0;
      let fActualMin = 0;
      freeTasks.forEach(t => {
        const defaultMin = t.priority === 'HARD' ? 90 : (t.priority === 'EASY' ? 20 : 45);
        fPlannedMin += Math.max(5, Number(t.min) || defaultMin);
        fActualMin += getTaskActualMinInMonth(t, effectiveYM);
      });
      goalStats.push({
        goal: { id: 'free', name: 'Việc tự do (Không theo mục tiêu)', c: '#52605D' },
        tasks: freeTasks,
        doneCount: fDone,
        totalCount: freeTasks.length,
        pct: freeTasks.length ? Math.round((fDone / freeTasks.length) * 100) : 0,
        plannedMin: fPlannedMin,
        workedEstMin: fPlannedMin,
        estMin: fPlannedMin,
        actualMin: fActualMin,
        diff: fActualMin - fPlannedMin
      });
    }

    // Render Bảng Drill-down (cộng thêm phút bấm giờ từ Thói quen vào Tổng thời gian đã học)
    const habitsMinInScope = allHabits.reduce((sum, h) => sum + getHabitActualMinInMonth(h, effectiveYM), 0);
    if (habitsMinInScope > 0) {
      totalActualMin += habitsMinInScope;
      if (elKpiActualTime) elKpiActualTime.textContent = formatMinsToHours(totalActualMin);
      if (elKpiTimeRatioBadge && totalPlannedMin > 0) {
        const updatedRatio = Math.round((totalActualMin / totalPlannedMin) * 100);
        elKpiTimeRatioBadge.textContent = `${updatedRatio}% kế hoạch`;
      }
    }
    renderStatsTable(goalStats);

    // Render Ma trận & Chuỗi Thói quen Hằng ngày
    renderHabitsAnalytics(allHabits, effectiveYM);

    // Render Biểu đồ Chi tiết
    renderCharts(goalStats, actualByPriority, estByPriority, countByPriority, tasks, effectiveYM || currentYM);

    // Render Dự báo & Khuyến nghị thông minh
    const globalStreak = computeGlobalStreakSummary(allTasks, state.streakSettings, allHabits);
    renderSmartForecast({
      effectiveYM: effectiveYM || currentYM,
      tasks,
      goals,
      totalActualMin,
      totalPlannedMin,
      doneTasksCount,
      totalTasksCount,
      mustTotal,
      mustDone,
      upcomingExams,
      globalStreak
    });

    // Render Tab 4: Tu Luyện & Cảnh Giới Analytics
    renderCultivationAnalytics(effectiveYM);

    // Ensure active tab view is preserved and charts properly sized
    switchStatsTab(currentStatsTab);
  }

  // --- DAILY HABITS 30-DAY MATRIX & STREAK ANALYTICS ---
  function renderHabitsAnalytics(allHabits, effectiveYM) {
    const listEl = $('#stats-habits-list');
    const badgeEl = $('#stats-habits-summary-badge');
    if (!listEl) return;

    const habits = Array.isArray(allHabits) ? allHabits : [];
    if (badgeEl) {
      badgeEl.textContent = `${habits.length} thói quen`;
    }

    if (habits.length === 0) {
      listEl.innerHTML = `
        <div class="rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B] p-4 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
          Chưa có thói quen hằng ngày nào. Hãy thêm ở dải <b>Thói quen Hằng ngày</b> trên màn hình chính để theo dõi chuỗi 30 ngày tại đây.
        </div>
      `;
      return;
    }

    const storeRef = getCultivationStoreRef();
    const now = new Date();
    const today = (storeRef && typeof storeRef.getEffectiveDate === 'function')
      ? storeRef.getEffectiveDate(now)
      : getEffectiveTodayLocal();
    const todayIso = formatIsoLocal(today);
    const last30Dates = [];
    for (let i = 29; i >= 0; i--) {
      const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      last30Dates.push(formatIsoLocal(dt));
    }

    listEl.innerHTML = habits.map(h => {
      const streak = (storeRef && typeof storeRef.computeHabitStreak === 'function')
        ? storeRef.computeHabitStreak(h, now)
        : { currentStreak: 0, bestStreak: 0 };
      const logs = (h.logs && typeof h.logs === 'object') ? h.logs : {};
      let done30 = 0;
      let sched30 = 0;
      const scopeMin = getHabitActualMinInMonth(h, effectiveYM);

      const habitMode = h.trackMode || (h.targetMin > 0 ? 'timer' : (h.targetCount > 0 ? 'count' : 'check'));
      const dayMap = (streak && streak.dayStatusByDate) ? streak.dayStatusByDate : {};
      const cellsHtml = last30Dates.map(dStr => {
        const log = logs[dStr];
        const mins = log ? Math.max(0, Number(log.min) || 0) : 0;
        const cnt = log ? Math.max(0, Number(log.count) || 0) : 0;
        const isToday = dStr === todayIso;
        const isSched = (storeRef && typeof storeRef.isHabitScheduledOnDate === 'function')
          ? storeRef.isHabitScheduledOnDate(h, dStr)
          : !h.paused;
        const fallbackAch = (storeRef && typeof storeRef.getHabitDayAchievement === 'function')
          ? storeRef.getHabitDayAchievement(h, log)
          : ((log && log.done) ? 'done' : ((log && log.skipped) ? 'skipped' : 'none'));
        const status = dayMap[dStr] || (fallbackAch !== 'none' ? fallbackAch : ((!isSched || h.paused) ? 'off' : 'missed'));

        if (status === 'done' || status === 'partial') done30++;
        if (status === 'done' || status === 'partial' || status === 'frozen' || (status !== 'skipped' && isSched && (!h.createdAt || dStr >= h.createdAt))) {
          sched30++;
        }

        let cellStyle = '';
        let cellCls = 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#121817]';
        let statusLabel = 'Chưa làm';
        const c = h.color || '#10b981';

        if (status === 'done') {
          cellStyle = `background-color: ${esc(c)}; border-color: ${esc(c)};`;
          cellCls = '';
          statusLabel = 'Hoàn thành đủ';
        } else if (status === 'partial') {
          cellStyle = /^#[0-9a-fA-F]{6}$/.test(c)
            ? `background-color: ${esc(c)}55; border-color: ${esc(c)};`
            : `background-color: ${esc(c)}; border-color: ${esc(c)}; opacity: 0.55;`;
          cellCls = '';
          statusLabel = 'Đạt mốc tối thiểu';
        } else if (status === 'frozen') {
          cellCls = 'border-[#38BDF8] bg-[#E0F2FE] dark:border-[#38BDF8]/70 dark:bg-[#0C4A6E]/60';
          statusLabel = 'Khiên Hộ Thân 🛡️ bảo vệ chuỗi';
        } else if (status === 'skipped') {
          cellCls = 'border-[#F59E0B] bg-[#FEF3C7] dark:border-[#FBBF24]/70 dark:bg-[#78350F]/50';
          statusLabel = 'Xin nghỉ phép ☕ (giữ chuỗi)';
        } else if (status === 'off' || !isSched || h.paused) {
          cellCls = 'border-transparent bg-[#E2E8F0]/60 dark:bg-[#141D1B] opacity-40';
          statusLabel = 'Nghỉ lịch';
        }
        const ringCls = isToday
          ? 'ring-2 ring-[#FBBF24] ring-offset-1 ring-offset-[#F5F6F2] dark:ring-offset-[#141D1B]'
          : '';
        const detailSuffix = habitMode === 'count'
          ? ` (${cnt}/${h.targetCount || 1} ${h.unit || 'lần'})`
          : (mins > 0 ? ` (${mins}p)` : '');
        const titleTxt = `${dStr}: ${statusLabel}${detailSuffix}`;
        return `<span title="${esc(titleTxt)}" data-habit-cell-status="${esc(status)}" class="block h-3.5 sm:h-4 w-full rounded-[4px] border transition-transform hover:scale-110 ${cellCls} ${ringCls}" style="${cellStyle}"></span>`;
      }).join('');

      const ratePct = sched30 > 0 ? Math.min(100, Math.round((done30 / sched30) * 100)) : (done30 > 0 ? 100 : 0);
      const startShort = `${last30Dates[0].slice(8)}/${last30Dates[0].slice(5, 7)}`;
      const endShort = `${todayIso.slice(8)}/${todayIso.slice(5, 7)}`;
      const targetBadgeText = habitMode === 'count'
        ? `${h.targetCount || 1} ${h.unit || 'lần'}/ngày`
        : (habitMode === 'timer' ? `${h.targetMin}p/buổi` : 'Chỉ Tick ✓');
      const minBadgeText = habitMode === 'count' && h.minCount > 0
        ? `Tối thiểu ${h.minCount}`
        : (habitMode === 'timer' && h.minMin > 0 ? `Tối thiểu ${h.minMin}p` : '');

      return `
        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/60 dark:bg-[#141D1B] p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${esc(h.color || '#10b981')};"></span>
              <span class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(h.title)}</span>
              <span class="rounded bg-[#E6F0EC] dark:bg-[#0D3B38] text-[#52605D] dark:text-[#94A3B8] px-1.5 py-0.5 text-[10px] font-mono">
                ${esc(targetBadgeText)}
              </span>
              ${minBadgeText ? `<span class="rounded bg-[#CCFBF1] dark:bg-[#0D3B38] text-[#0F766E] dark:text-[#5EEAD4] px-1.5 py-0.5 text-[10px] font-mono font-semibold" title="Đạt mốc tối thiểu vẫn giữ chuỗi & nhận +10 Công khóa">${esc(minBadgeText)}</span>` : ''}
              ${h.paused ? '<span class="rounded bg-[#FEF3C7] dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24] px-1.5 py-0.5 text-[10px] font-bold">Tạm nghỉ</span>' : ''}
            </div>

            <div class="flex flex-wrap items-center gap-2.5 text-[11px] font-mono tabular-nums">
              <span class="text-[#B45309] dark:text-[#FBBF24] font-bold" title="Chuỗi hiện tại / Kỷ lục">🔥 ${streak.currentStreak}d <span class="font-normal opacity-75">(Max ${streak.bestStreak}d)</span></span>
              <span class="text-[#0284C7] dark:text-[#38BDF8] font-bold" title="Khiên Hộ Thân (7 ngày duy trì = +1 khiên, tối đa 2 · Tiến độ: ${streak.daysTowardsFreeze || 0}/7)">🛡️ ${streak.freezesAvailable || 0}/2</span>
              <span class="text-[#0F766E] dark:text-[#2DD4BF] font-bold">${done30}/${Math.max(1, sched30)} (${ratePct}%)</span>
              ${scopeMin > 0 ? `<span class="text-[#52605D] dark:text-[#94A3B8]">⏱ ${formatMinsToHours(scopeMin)}</span>` : ''}
            </div>
          </div>

          <div class="overflow-x-auto -mx-1 px-1.5 py-1.5">
            <div class="grid gap-1 sm:gap-1.5 w-full min-w-[360px]" style="grid-template-columns: repeat(30, minmax(0, 1fr));">
              ${cellsHtml}
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#94A3B8] dark:text-[#52605D]">
            <span>30 ngày gần nhất (${startShort} – ${endShort})</span>
            <div class="flex flex-wrap items-center gap-3">
              <span class="inline-flex items-center gap-1" title="Đạt mốc tối thiểu ngày bận">
                <span class="inline-block w-2.5 h-2.5 rounded-[3px] border border-[#14B8A6] bg-[#99F6E4]/60 dark:bg-[#0D3B38]"></span>
                <span>Tối thiểu</span>
              </span>
              <span class="inline-flex items-center gap-1" title="Khiên Hộ Thân tự bảo vệ chuỗi khi lỡ 1 buổi">
                <span class="inline-block w-2.5 h-2.5 rounded-[3px] border border-[#38BDF8] bg-[#E0F2FE] dark:border-[#38BDF8]/70 dark:bg-[#0C4A6E]/60"></span>
                <span>Khiên 🛡️</span>
              </span>
              <span class="inline-flex items-center gap-1" title="Xin nghỉ phép hôm nay ☕">
                <span class="inline-block w-2.5 h-2.5 rounded-[3px] border border-[#F59E0B] bg-[#FEF3C7] dark:border-[#FBBF24]/70 dark:bg-[#78350F]/50"></span>
                <span>Nghỉ ☕</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="inline-block w-2.5 h-2.5 rounded-[3px] border border-[#DCE5E2] dark:border-[#2A3B38] ring-2 ring-[#FBBF24]"></span>
                <span>Hôm nay</span>
              </span>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // --- CULTIVATION ANALYTICS ENGINE (TAB 4: TU LUYỆN) ---
  function getCultivationStoreRef() {
    if (typeof window !== 'undefined' && window.EdenStore && typeof window.EdenStore.getCultivationSummary === 'function') {
      return window.EdenStore;
    }
    if (typeof require === 'function') {
      try {
        const mod = require('./store.js');
        if (mod && typeof mod.getCultivationSummary === 'function') return mod;
      } catch (e) {}
    }
    return null;
  }

  function renderCultivationStatsEmblem(realmId, themeKey, dark) {
    const colorMap = {
      mist: dark ? '#2DD4BF' : '#0F766E',
      jade: dark ? '#5EEAD4' : '#0D9488',
      gold: dark ? '#FBBF24' : '#D97706',
      azure: dark ? '#38BDF8' : '#0284C7',
      violet: dark ? '#A78BFA' : '#7C3AED',
      crimson: dark ? '#FB7185' : '#BE123C',
      amber_gold: dark ? '#F59E0B' : '#B45309',
      celestial: dark ? '#F8FAFC' : '#0D3B38',
      immortal: dark ? '#FDE68A' : '#0D3B38'
    };
    const c1 = colorMap[themeKey] || colorMap.mist;
    const c2 = '#2DD4BF';
    const cGold = '#FBBF24';
    const gradId = `stats_cg_${realmId}`;

    let body = '';
    if (realmId === 'luyen_khi') {
      body = `
        <circle cx="48" cy="48" r="36" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <circle cx="48" cy="48" r="28" stroke="${c1}" stroke-width="1.5" stroke-opacity="0.6"/>
        <circle cx="48" cy="48" r="22" stroke="${c2}" stroke-width="1" stroke-dasharray="4 4" class="realm-halo-spin"/>
        <path d="M48 27C55 36.5 58 43 58 49a10 10 0 1 1-20 0c0-6 3-12.5 10-22Z" fill="${c1}" fill-opacity="0.24" stroke="${c1}" stroke-width="2"/>
        <circle cx="48" cy="50" r="3.5" fill="${c2}"/>
      `;
    } else if (realmId === 'truc_co') {
      body = `
        <circle cx="48" cy="48" r="38" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <polygon points="48,14 72,24 82,48 72,72 48,82 24,72 14,48 24,24" stroke="${c1}" stroke-width="1.8" fill="none"/>
        <circle cx="48" cy="48" r="26" stroke="${c2}" stroke-width="1.2" stroke-dasharray="6 4" class="realm-halo-spin"/>
        <polygon points="48,26 62,48 48,70 34,48" fill="${c1}" fill-opacity="0.28" stroke="${c1}" stroke-width="2"/>
        <circle cx="48" cy="48" r="5" fill="${c2}"/>
      `;
    } else if (realmId === 'kim_dan') {
      body = `
        <circle cx="48" cy="48" r="40" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <g class="realm-halo-spin"><ellipse cx="48" cy="48" rx="34" ry="14" transform="rotate(-24 48 48)" stroke="${c1}" stroke-width="1.6"/></g>
        <g class="realm-halo-spin-rev"><ellipse cx="48" cy="48" rx="34" ry="14" transform="rotate(32 48 48)" stroke="${c2}" stroke-width="1.4" stroke-opacity="0.75"/></g>
        <circle cx="48" cy="48" r="15" fill="${c1}" fill-opacity="0.32" stroke="${c1}" stroke-width="2.2"/>
        <circle cx="48" cy="48" r="6.5" fill="${cGold}"/>
      `;
    } else if (realmId === 'nguyen_anh') {
      body = `
        <circle cx="48" cy="48" r="40" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <circle cx="48" cy="48" r="34" stroke="${c1}" stroke-width="1.2" stroke-dasharray="3 4" class="realm-halo-spin"/>
        <path d="M48 20C54 31 54 40 48 47C42 40 42 31 48 20Z" fill="${c1}" fill-opacity="0.28" stroke="${c1}" stroke-width="1.8"/>
        <path d="M48 47C59 35 69 36 74 44C66 52 57 52 48 47Z" fill="${c1}" fill-opacity="0.22" stroke="${c1}" stroke-width="1.8"/>
        <path d="M48 47C37 35 27 36 22 44C30 52 39 52 48 47Z" fill="${c1}" fill-opacity="0.22" stroke="${c1}" stroke-width="1.8"/>
        <circle cx="48" cy="52" r="7.5" fill="${c1}" fill-opacity="0.35" stroke="${c2}" stroke-width="2"/>
      `;
    } else if (realmId === 'hoa_than') {
      body = `
        <circle cx="48" cy="48" r="40" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <g class="realm-halo-spin"><circle cx="48" cy="48" r="35" stroke="${c1}" stroke-width="1.5" stroke-dasharray="8 4"/></g>
        <g class="realm-halo-spin-rev"><circle cx="48" cy="48" r="24" stroke="${c2}" stroke-width="1.4" stroke-dasharray="4 4"/></g>
        <polygon points="48,25 54,42 71,48 54,54 48,71 42,54 25,48 42,42" fill="${c1}" fill-opacity="0.3" stroke="${c1}" stroke-width="2"/>
      `;
    } else if (realmId === 'luyen_hu' || realmId === 'hop_the') {
      body = `
        <circle cx="48" cy="48" r="41" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <g class="realm-halo-spin"><polygon points="48,14 77,64 19,64" stroke="${c1}" stroke-width="1.7" fill="none"/></g>
        <g class="realm-halo-spin-rev"><polygon points="48,82 77,32 19,32" stroke="${cGold}" stroke-width="1.5" fill="none"/></g>
        <circle cx="48" cy="48" r="9" fill="${c1}" fill-opacity="0.35" stroke="${cGold}" stroke-width="2"/>
      `;
    } else {
      body = `
        <circle cx="48" cy="48" r="42" fill="url(#${gradId})" class="realm-aura-breathe"/>
        <g class="realm-halo-spin"><circle cx="48" cy="48" r="38" stroke="${cGold}" stroke-width="1.6" stroke-dasharray="4 3"/></g>
        <path d="M48 18L55 37L75 40L59 53L63 73L48 62L33 73L37 53L21 40L41 37L48 18Z" fill="${cGold}" fill-opacity="0.3" stroke="${cGold}" stroke-width="2"/>
        <circle cx="48" cy="48" r="6" fill="${c2}" stroke="${cGold}" stroke-width="1.8"/>
      `;
    }

    return `
      <svg class="w-16 h-16 shrink-0" viewBox="0 0 96 96" fill="none">
        <defs>
          <radialGradient id="${gradId}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${c1}" stop-opacity="0.38"/>
            <stop offset="65%" stop-color="${c2}" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${body}
      </svg>
    `;
  }

  function renderCultivationAnalytics(effectiveYM) {
    const store = getCultivationStoreRef();
    if (!store) return;

    if (typeof store.load === 'function') {
      store.load();
    }
    const c = store.getCultivationSummary();
    const realms = store.CULTIVATION_REALMS || [];
    const trialRanks = store.MONTHLY_TRIAL_RANKS || [];
    const dark = isDarkMode();
    const cp = getChartColors(dark);

    const textColor = cp.tickColor;
    const gridColor = cp.gridColor;
    const barStyleMap = {
      mist: 'background: linear-gradient(90deg, #0F766E, #2DD4BF);',
      jade: 'background: linear-gradient(90deg, #0D9488, #2DD4BF, #99F6E4);',
      gold: 'background: linear-gradient(90deg, #D97706, #FBBF24, #FDE68A);',
      azure: 'background: linear-gradient(90deg, #0284C7, #38BDF8, #7DD3FC);',
      violet: 'background: linear-gradient(90deg, #7C3AED, #A78BFA, #2DD4BF);',
      crimson: 'background: linear-gradient(90deg, #E11D48, #FB7185, #FBBF24);',
      amber_gold: 'background: linear-gradient(90deg, #B45309, #F59E0B, #FDE68A);',
      celestial: 'background: linear-gradient(90deg, #2DD4BF, #FBBF24, #F8FAFC);',
      immortal: 'background: linear-gradient(90deg, #2DD4BF, #FBBF24, #FFFFFF, #2DD4BF);'
    };

    // 1. Hero Realm Section
    const elEmblem = $('#stats-cult-emblem');
    if (elEmblem) elEmblem.innerHTML = renderCultivationStatsEmblem(c.realm.id, c.realm.theme, dark);

    const elRealmName = $('#stats-cult-realm-name');
    if (elRealmName) elRealmName.textContent = c.realm.name;

    const elSub = $('#stats-cult-substage');
    if (elSub) elSub.textContent = c.subStageLabel;

    const elBottleneck = $('#stats-cult-bottleneck-pill');
    if (elBottleneck) {
      if (c.isReadyToAscend) {
        elBottleneck.textContent = `⚡ Sẵn sàng ${c.ascendShortLabel}`;
        elBottleneck.className = 'rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#FBBF24] border border-[#2DD4BF] dark:border-[#FBBF24]/60';
        elBottleneck.classList.remove('hidden');
      } else if (c.isBottleneck) {
        elBottleneck.textContent = 'Bình cảnh · Chờ Độ Kiếp';
        elBottleneck.className = 'rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60';
        elBottleneck.classList.remove('hidden');
      } else {
        elBottleneck.classList.add('hidden');
      }
    }

    const elTagline = $('#stats-cult-tagline');
    if (elTagline) elTagline.textContent = c.realm.tagline;

    const elTotalXp = $('#stats-cult-total-xp');
    if (elTotalXp) elTotalXp.textContent = c.totalXp.toLocaleString('vi-VN');

    const elTodayXp = $('#stats-cult-today-xp');
    if (elTodayXp) elTodayXp.textContent = `+${c.todayXp.toLocaleString('vi-VN')}`;

    const elStreakMul = $('#stats-cult-streak-mul');
    if (elStreakMul) elStreakMul.textContent = `×${c.streakMultiplier.toFixed(1)}`;

    const elGoalsCnt = $('#stats-cult-goals-count');
    if (elGoalsCnt) elGoalsCnt.textContent = String(c.stats.completedGoals);

    const elHardCnt = $('#stats-cult-hard-count');
    if (elHardCnt) elHardCnt.textContent = String(c.stats.hardTasks);

    const elBestStreak = $('#stats-cult-best-streak');
    if (elBestStreak) elBestStreak.textContent = `${c.stats.bestStreak}d`;

    const elNextLbl = $('#stats-cult-next-label');
    if (elNextLbl) elNextLbl.textContent = c.nextRealm ? `Tiến độ tới ${c.nextRealm.name}` : 'Cảnh giới tối cao Vườn Eden';

    const elProgTxt = $('#stats-cult-progress-text');
    if (elProgTxt) elProgTxt.textContent = c.xpProgressText;

    const elProgBar = $('#stats-cult-progress-bar');
    if (elProgBar) {
      elProgBar.setAttribute('style', `width: ${c.realmProgressPct}%; ${barStyleMap[c.realm.theme] || barStyleMap.mist}`);
    }

    const elBtBox = $('#stats-cult-breakthrough-box');
    if (elBtBox) {
      if (c.nextRealm) {
        const headingTxt = c.isReadyToAscend
          ? `✨ Sẵn sàng ${esc(c.ascendActionLabel)}!`
          : (c.isBottleneck ? `⚡ Bình cảnh · Chờ đột phá ${esc(c.nextRealm.name)}` : `Điều kiện đột phá → ${esc(c.nextRealm.name)}`);
        const headingCls = c.isReadyToAscend
          ? 'text-[#0F766E] dark:text-[#FBBF24]'
          : (c.isBottleneck ? 'text-[#92400E] dark:text-[#FBBF24]' : 'text-[#0D3B38] dark:text-[#F8FAFC]');
        const btnHtml = c.isReadyToAscend ? `
          <button type="button" id="btn-stats-ascend" data-act="stats-ascend-cultivation"
                  class="w-full mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-[#FDE68A] dark:bg-gradient-to-r dark:from-[#2DD4BF] dark:to-[#FBBF24] dark:text-[#121817] px-3.5 py-2 text-xs font-extrabold shadow-sm dark:shadow-none transition transform active:scale-95 cursor-pointer">
            <span>${c.nextRealm.id === 'chan_tien' ? '✨' : '⚡'}</span>
            <span>${esc(c.ascendActionLabel)}</span>
          </button>
        ` : '';

        elBtBox.innerHTML = `
          <div class="flex items-center justify-between gap-2 pb-1 border-b border-[#DCE5E2] dark:border-[#2A3B38]">
            <span class="font-bold text-[11px] uppercase tracking-[0.04em] ${headingCls}">
              ${headingTxt}
            </span>
            <span class="font-mono text-[10.5px] font-semibold text-[#52605D] dark:text-[#94A3B8]">
              ${c.breakthroughChecks.filter(ch => ch.met).length}/${c.breakthroughChecks.length}
            </span>
          </div>
          ${c.breakthroughChecks.map(ch => `
            <div class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-1.5 min-w-0 ${ch.met ? 'text-[#0F766E] dark:text-[#2DD4BF] font-semibold' : 'text-[#52605D] dark:text-[#94A3B8]'}">
                <span class="font-mono font-bold shrink-0">${ch.met ? '✓' : '○'}</span>
                <span class="truncate">${esc(ch.label)}</span>
              </span>
              <span class="font-mono text-[11px] font-semibold tabular-nums shrink-0 ${ch.met ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'}">${esc(ch.progressText)}</span>
            </div>
          `).join('')}
          ${btnHtml}
        `;
      } else {
        elBtBox.innerHTML = `<div class="text-center font-semibold text-[#0F766E] dark:text-[#2DD4BF] py-2">✨ Đã đột phá toàn bộ Cửu Trọng Thiên!</div>`;
      }
    }

    const elTrack = $('#stats-cult-realms-track');
    if (elTrack) {
      elTrack.innerHTML = realms.map((r, idx) => {
        const isPassed = idx < c.realmIndex;
        const isCurrent = idx === c.realmIndex;
        let cls = 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B]/80 text-[#94A3B8] dark:text-[#52605D]';
        if (isPassed) {
          cls = 'border-[#2DD4BF]/50 dark:border-[#2DD4BF]/35 bg-[#E6F0EC]/80 dark:bg-[#0D3B38]/60 text-[#0D3B38] dark:text-[#2DD4BF]';
        } else if (isCurrent) {
          cls = c.isBottleneck
            ? 'border-[#FBBF24] dark:border-[#FBBF24] bg-[#FEF3C7] dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24] ring-1 ring-[#FBBF24]/50'
            : 'border-[#0D3B38] dark:border-[#2DD4BF] bg-[#FFFFFF] dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#F8FAFC] ring-1 ring-[#2DD4BF]/40';
        }
        return `
          <div class="rounded-xl border px-2 py-2 text-center transition ${cls}" title="${esc(r.name)}: ${r.minXp.toLocaleString('vi-VN')} Tu Vi${r.req ? ` · ${esc(r.req.label)}` : ''}">
            <div class="text-[10px] font-mono font-bold">${isPassed ? '✓' : (isCurrent ? '★' : `${idx + 1}`)}</div>
            <div class="text-[11px] font-bold truncate mt-0.5">${esc(r.name)}</div>
            <div class="text-[10px] font-mono opacity-80">${r.minXp >= 1000 ? `${(r.minXp / 1000).toFixed(r.minXp % 1000 === 0 ? 0 : 1)}k` : r.minXp}</div>
          </div>
        `;
      }).join('');
    }

    // 2. Scope Sources & Timeline (Filtered Month vs All Time)
    const isAllTime = !effectiveYM;
    const scopeFocusXp = isAllTime ? c.focusXpTotal : (c.focusXpByYM?.[effectiveYM] || 0);
    const scopeTaskXp = isAllTime ? c.taskXpTotal : (c.taskXpByYM?.[effectiveYM] || 0);
    const scopeGoalXp = isAllTime ? c.goalXpTotal : (c.goalXpByYM?.[effectiveYM] || 0);
    const scopeHabitXp = isAllTime ? (c.habitXpTotal || 0) : (c.habitXpByYM?.[effectiveYM] || 0);
    const scopeTotalXp = scopeFocusXp + scopeTaskXp + scopeGoalXp + scopeHabitXp;

    const elScopeBadge = $('#stats-cult-scope-badge');
    if (elScopeBadge) {
      elScopeBadge.textContent = isAllTime ? 'Toàn bộ' : `T${effectiveYM.slice(5)}/${effectiveYM.slice(0, 4)}`;
    }

    const elSourcesEmpty = $('#stats-cult-sources-empty');
    if (elSourcesEmpty) elSourcesEmpty.classList.toggle('hidden', scopeTotalXp > 0);

    const elSourcesList = $('#stats-cult-sources-list');
    if (elSourcesList) {
      const pctOf = val => (scopeTotalXp > 0 ? Math.round((val / scopeTotalXp) * 100) : 0);
      if (scopeHabitXp > 0) {
        elSourcesList.className = 'grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs';
      } else {
        elSourcesList.className = 'grid grid-cols-3 gap-2 text-center text-xs';
      }
      elSourcesList.innerHTML = `
        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-2">
          <div class="text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF] uppercase">Bế quan</div>
          <div class="font-mono font-extrabold text-sm text-[#0D3B38] dark:text-[#F8FAFC]">${scopeFocusXp.toLocaleString('vi-VN')}</div>
          <div class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">${pctOf(scopeFocusXp)}%</div>
        </div>
        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-2">
          <div class="text-[10px] font-bold text-[#B45309] dark:text-[#FBBF24] uppercase">Task</div>
          <div class="font-mono font-extrabold text-sm text-[#0D3B38] dark:text-[#F8FAFC]">${scopeTaskXp.toLocaleString('vi-VN')}</div>
          <div class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">${pctOf(scopeTaskXp)}%</div>
        </div>
        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-2">
          <div class="text-[10px] font-bold text-[#6D28D9] dark:text-[#A78BFA] uppercase">Mục tiêu</div>
          <div class="font-mono font-extrabold text-sm text-[#0D3B38] dark:text-[#F8FAFC]">${scopeGoalXp.toLocaleString('vi-VN')}</div>
          <div class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">${pctOf(scopeGoalXp)}%</div>
        </div>
        ${scopeHabitXp > 0 ? `
          <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-2">
            <div class="text-[10px] font-bold text-[#059669] dark:text-[#34D399] uppercase">Công khóa</div>
            <div class="font-mono font-extrabold text-sm text-[#0D3B38] dark:text-[#F8FAFC]">${scopeHabitXp.toLocaleString('vi-VN')}</div>
            <div class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">${pctOf(scopeHabitXp)}%</div>
          </div>
        ` : ''}
      `;
    }

    try {
      const ctxSources = document.getElementById('chart-cultivation-sources');
      if (ctxSources) {
        if (chartCultivationSources) {
          try { chartCultivationSources.destroy(); } catch (e) {}
          chartCultivationSources = null;
        }
        const sourceLabels = scopeHabitXp > 0
          ? ['Bế quan (Timer)', 'Hoàn thành Task', 'Về đích Mục tiêu', 'Công khóa (Thói quen)']
          : ['Bế quan (Timer)', 'Hoàn thành Task', 'Về đích Mục tiêu'];
        const sourceValues = scopeTotalXp > 0
          ? (scopeHabitXp > 0 ? [scopeFocusXp, scopeTaskXp, scopeGoalXp, scopeHabitXp] : [scopeFocusXp, scopeTaskXp, scopeGoalXp])
          : (scopeHabitXp > 0 ? [0, 0, 0, 0] : [0, 0, 0]);
        const sourceColors = [
          cp.primaryLine,
          cp.gold,
          dark ? '#A78BFA' : '#7C3AED'
        ];
        if (scopeHabitXp > 0) sourceColors.push(dark ? '#34D399' : '#059669');
        chartCultivationSources = new Chart(ctxSources, {
          type: 'doughnut',
          data: {
            labels: sourceLabels,
            datasets: [{
              data: sourceValues,
              backgroundColor: sourceColors,
              borderWidth: 0,
              hoverOffset: 4
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: ctx => ` ${ctx.label}: ${Number(ctx.raw || 0).toLocaleString('vi-VN')} Tu Vi`
                }
              }
            }
          }
        });
      }
    } catch (err) {
      console.error('Error rendering cultivation sources chart:', err);
    }

    // Daily / Monthly Stacked Timeline Chart
    let timelineLabels = [];
    let focusSeries = [];
    let compSeries = [];

    if (!isAllTime) {
      const [yNum, mNum] = effectiveYM.split('-').map(Number);
      const daysCount = new Date(yNum, mNum, 0).getDate();
      for (let d = 1; d <= daysCount; d++) {
        const dStr = `${effectiveYM}-${String(d).padStart(2, '0')}`;
        timelineLabels.push(String(d).padStart(2, '0'));
        focusSeries.push(c.focusXpByDate?.[dStr] || 0);
        compSeries.push((c.taskXpByDate?.[dStr] || 0) + (c.goalXpByDate?.[dStr] || 0) + (c.habitXpByDate?.[dStr] || 0));
      }
    } else {
      const monthKeys = Object.keys(c.monthlyTotals || {}).sort((a, b) => a.localeCompare(b));
      if (monthKeys.length === 0) monthKeys.push(c.activeMonthYM);
      monthKeys.forEach(ymKey => {
        timelineLabels.push(`T${ymKey.slice(5)}/${ymKey.slice(2, 4)}`);
        focusSeries.push(c.focusXpByYM?.[ymKey] || 0);
        compSeries.push((c.taskXpByYM?.[ymKey] || 0) + (c.goalXpByYM?.[ymKey] || 0) + (c.habitXpByYM?.[ymKey] || 0));
      });
    }

    const totalTotalsPerBucket = timelineLabels.map((_, i) => focusSeries[i] + compSeries[i]);
    const activeBuckets = totalTotalsPerBucket.filter(v => v > 0).length;
    const peakBucketXp = Math.max(0, ...totalTotalsPerBucket);

    const elTlTitle = $('#stats-cult-timeline-title');
    if (elTlTitle) elTlTitle.textContent = isAllTime ? 'Nhịp độ Tu Vi Theo Tháng' : 'Nhịp độ Tu Vi Hàng ngày';
    const elTlBadge = $('#stats-cult-timeline-badge');
    if (elTlBadge) elTlBadge.textContent = `${scopeTotalXp.toLocaleString('vi-VN')} Tu Vi`;
    const elTlSummary = $('#stats-cult-timeline-summary');
    if (elTlSummary) {
      elTlSummary.textContent = `${activeBuckets} ${isAllTime ? 'tháng' : 'ngày'} có Tu Vi · Đỉnh: ${peakBucketXp.toLocaleString('vi-VN')} Tu Vi`;
    }

    try {
      const ctxTl = document.getElementById('chart-cultivation-timeline');
      if (ctxTl) {
        if (chartCultivationTimeline) {
          try { chartCultivationTimeline.destroy(); } catch (e) {}
          chartCultivationTimeline = null;
        }
        chartCultivationTimeline = new Chart(ctxTl, {
          type: 'bar',
          data: {
            labels: timelineLabels,
            datasets: [
              {
                label: 'Bế quan (Timer)',
                data: focusSeries,
                backgroundColor: cp.velocityBar,
                borderRadius: 4,
                maxBarThickness: 20
              },
              {
                label: 'Hoàn thành Task & Mục tiêu',
                data: compSeries,
                backgroundColor: cp.gold,
                borderRadius: 4,
                maxBarThickness: 20
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: items => (isAllTime ? items[0].label : `Ngày ${items[0].label}/${effectiveYM.slice(5)}`),
                  label: ctx => ` ${ctx.dataset.label}: +${Number(ctx.raw || 0).toLocaleString('vi-VN')} Tu Vi`
                }
              }
            },
            scales: {
              x: {
                stacked: true,
                grid: { display: false },
                ticks: { color: textColor, font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 } }
              },
              y: {
                stacked: true,
                beginAtZero: true,
                grid: { color: gridColor },
                ticks: { color: textColor, font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 } }
              }
            }
          }
        });
      }
    } catch (err) {
      console.error('Error rendering cultivation timeline chart:', err);
    }

    // 3. Monthly Trial Section
    const targetTrialYM = effectiveYM || c.activeMonthYM;
    const trialXp = c.monthlyTotals?.[targetTrialYM] || 0;
    const resolvedTrial = typeof store.resolveMonthlyTrialRank === 'function'
      ? store.resolveMonthlyTrialRank(trialXp)
      : c.monthlyTrial;

    const elTrialBadge = $('#stats-cult-trial-active-badge');
    if (elTrialBadge) {
      elTrialBadge.textContent = `Tháng ${targetTrialYM.slice(5)}/${targetTrialYM.slice(0, 4)} · ${resolvedTrial.currentRank.fullName}`;
    }

    const elTrialProg = $('#stats-cult-trial-progress');
    if (elTrialProg) {
      elTrialProg.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-semibold text-[#52605D] dark:text-[#94A3B8]">
            Công huân tháng: <b class="font-mono text-[#0D3B38] dark:text-[#F8FAFC]">${trialXp.toLocaleString('vi-VN')}</b>
          </span>
          <span class="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF]">
            ${resolvedTrial.nextRank ? `Còn ${(resolvedTrial.nextRank.minXp - trialXp).toLocaleString('vi-VN')} đ để lên ${esc(resolvedTrial.nextRank.name)}` : 'Đã đạt Đỉnh cao Tháng ✓'}
          </span>
        </div>
        <div class="h-2 w-full rounded-full bg-[#E6F0EC] dark:bg-[#141D1B] overflow-hidden">
          <div class="h-full rounded-full bg-[#2DD4BF] transition-all duration-300" style="width: ${resolvedTrial.progressPct}%"></div>
        </div>
        <div class="grid grid-cols-5 gap-1.5 pt-1 text-center text-[10px]">
          ${trialRanks.map(rk => {
            const reached = trialXp >= rk.minXp;
            return `
              <div class="rounded-lg border px-1.5 py-1 ${reached ? 'border-[#2DD4BF]/60 bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] font-bold' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] text-[#94A3B8] dark:text-[#52605D]'}">
                <div class="truncate">${esc(rk.name)}</div>
                <div class="font-mono opacity-80">${rk.minXp}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    const elTrialHist = $('#stats-cult-trial-history');
    if (elTrialHist) {
      const sortedMonths = Object.keys(c.monthlyTotals || {})
        .filter(ymKey => (c.monthlyTotals[ymKey] || 0) > 0 || ymKey === c.activeMonthYM)
        .sort((a, b) => b.localeCompare(a));

      if (sortedMonths.length === 0) {
        elTrialHist.innerHTML = `<div class="col-span-full text-center text-xs text-[#94A3B8] py-4">Chưa có dữ liệu thí luyện tháng nào.</div>`;
      } else {
        elTrialHist.innerHTML = sortedMonths.map(ymKey => {
          const mXp = c.monthlyTotals[ymKey] || 0;
          const mFocus = c.focusXpByYM?.[ymKey] || 0;
          const mTaskGoal = (c.taskXpByYM?.[ymKey] || 0) + (c.goalXpByYM?.[ymKey] || 0);
          const rk = (typeof store.resolveMonthlyTrialRank === 'function'
            ? store.resolveMonthlyTrialRank(mXp).currentRank
            : trialRanks[0]);
          const isSelected = ymKey === targetTrialYM;
          return `
            <div class="rounded-xl border ${isSelected ? 'border-[#2DD4BF] dark:border-[#2DD4BF]/60 bg-[#E6F0EC]/60 dark:bg-[#0D3B38]/50' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B]'} p-3 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC]">Tháng ${esc(ymKey.slice(5))}/${esc(ymKey.slice(0, 4))}</span>
                <span class="rounded-md border border-[#2DD4BF]/50 bg-[#FFFFFF] dark:bg-[#1A2422] px-2 py-0.5 text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">${esc(rk.name)}</span>
              </div>
              <div class="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#52605D] dark:text-[#94A3B8]">
                <span>Công huân: <b class="text-[#0D3B38] dark:text-[#F8FAFC]">${mXp.toLocaleString('vi-VN')}</b></span>
                <span>Bế quan ${mFocus} · Xong ${mTaskGoal}</span>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    refreshLucideIcons();
  }

  // --- SMART FORECAST & ACTIONABLE INSIGHTS ENGINE ---
  function renderSmartForecast({ effectiveYM, tasks, goals, totalActualMin, totalPlannedMin, doneTasksCount, totalTasksCount, mustTotal, mustDone, upcomingExams, globalStreak }) {
    const now = new Date();
    const [targetYear, targetMonth] = effectiveYM.split('-').map(Number);
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    const isCurrentMonth = now.getFullYear() === targetYear && (now.getMonth() + 1) === targetMonth;

    const currentDay = isCurrentMonth ? now.getDate() : daysInMonth;
    const pastDays = Math.max(1, currentDay);
    const remainingDays = isCurrentMonth ? Math.max(0, daysInMonth - currentDay) : 0;

    // --- 1. PHÂN ĐỊNH: MỤC TIÊU THÁNG CỐT LÕI (GOALS) VS VIỆC TỰ DO NGOÀI LỀ (FREE TASKS) ---
    const goalIds = new Set((goals || []).map(g => g.id));
    const goalTasks = tasks.filter(t => t.g && goalIds.has(t.g));
    const freeTasks = tasks.filter(t => !t.g || !goalIds.has(t.g));

    const goalTotalCount = goalTasks.length;
    const goalDoneTasks = goalTasks.filter(t => t.s === 'done');
    const goalDoneCount = goalDoneTasks.length;
    const goalDoingCount = goalTasks.filter(t => t.s === 'doing').length;
    const goalPendingTasks = goalTasks.filter(t => t.s !== 'done');
    const goalPendingCount = goalPendingTasks.length;

    // Thời gian của các task mục tiêu
    let goalActualMin = 0;
    let goalPlannedMin = 0;
    goalTasks.forEach(t => {
      let prio = t.priority;
      if (prio === 'MUST') prio = 'HARD';
      else if (prio === 'SHOULD') prio = 'MEDIUM';
      else if (prio === 'BONUS') prio = 'EASY';
      if (!['HARD', 'MEDIUM', 'EASY'].includes(prio)) prio = 'MEDIUM';

      const defaultMin = prio === 'HARD' ? 90 : (prio === 'EASY' ? 20 : 45);
      goalPlannedMin += Math.max(5, Number(t.min) || defaultMin);
      goalActualMin += getTaskActualMinInMonth(t, effectiveYM);
    });

    const goalPendingMinutes = goalPendingTasks.reduce((sum, t) => {
      let prio = t.priority;
      if (prio === 'MUST') prio = 'HARD';
      else if (prio === 'SHOULD') prio = 'MEDIUM';
      else if (prio === 'BONUS') prio = 'EASY';
      if (!['HARD', 'MEDIUM', 'EASY'].includes(prio)) prio = 'MEDIUM';

      const defaultMin = prio === 'HARD' ? 90 : (prio === 'EASY' ? 20 : 45);
      const est = Math.max(5, Number(t.min) || defaultMin);
      const act = Math.max(0, Number(t.actualMin) || 0);
      return sum + Math.max(10, est - act);
    }, 0);

    // Thời gian của các việc tự do ngoài mục tiêu
    const freeTotalCount = freeTasks.length;
    const freeDoneCount = freeTasks.filter(t => t.s === 'done').length;
    const freeActualMin = freeTasks.reduce((sum, t) => sum + getTaskActualMinInMonth(t, effectiveYM), 0);

    // Tỷ lệ tập trung (Focus Ratio) = thời gian mục tiêu / tổng thời gian thực tế
    const totalTimedMin = goalActualMin + freeActualMin;
    const focusRatio = totalTimedMin > 0
      ? Math.round((goalActualMin / totalTimedMin) * 100)
      : (goalTotalCount > 0 ? 100 : 0);

    // --- 2. THEO DÕI NHỊP ĐIỆU VÀ XU HƯỚNG GẦN ĐÂY (TREND & MOMENTUM) ---
    const dailyGoalMins = new Array(pastDays + 1).fill(0);
    const dailyGoalDone = new Array(pastDays + 1).fill(0);
    const dailyFreeMins = new Array(pastDays + 1).fill(0);

    tasks.forEach(t => {
      for (let dNum = 1; dNum <= pastDays; dNum++) {
        const dateStr = `${effectiveYM}-${String(dNum).padStart(2, '0')}`;
        const dayMins = getTaskActualMinOnDate(t, dateStr);
        if (dayMins > 0) {
          if (t.g && goalIds.has(t.g)) {
            dailyGoalMins[dNum] += dayMins;
          } else {
            dailyFreeMins[dNum] += dayMins;
          }
        }
      }
      if (t.d && t.d.startsWith(effectiveYM) && t.s === 'done') {
        const dNum = parseInt(t.d.split('-')[2], 10);
        if (dNum >= 1 && dNum <= pastDays && t.g && goalIds.has(t.g)) {
          dailyGoalDone[dNum]++;
        }
      }
    });

    let goalActiveDaysCount = 0;
    let lastGoalDay = 0;
    for (let d = 1; d <= pastDays; d++) {
      if (dailyGoalMins[d] > 0 || dailyGoalDone[d] > 0) {
        goalActiveDaysCount++;
        lastGoalDay = d;
      }
    }

    const daysSinceLastGoalActivity = lastGoalDay > 0 ? (currentDay - lastGoalDay) : pastDays;

    // Cửa sổ 7 ngày gần nhất (hoặc số ngày đã qua nếu < 7)
    const recentWindowSize = Math.min(7, pastDays);
    let recentGoalActiveDays = 0;
    let recentGoalMins = 0;
    let recentGoalDoneCount = 0;
    for (let d = currentDay - recentWindowSize + 1; d <= currentDay; d++) {
      if (d >= 1) {
        if (dailyGoalMins[d] > 0 || dailyGoalDone[d] > 0) recentGoalActiveDays++;
        recentGoalMins += dailyGoalMins[d];
        recentGoalDoneCount += dailyGoalDone[d];
      }
    }

    // --- 3. VẬN TỐC THỰC TẾ TRÊN MỤC TIÊU ---
    // Vận tốc chỉ đo trên goalActualMin, TUYỆT ĐỐI không bị việc tự do làm sai lệch
    const goalDailyVelocity = pastDays > 0 ? Math.round(goalActualMin / pastDays) : 0;
    if (elFcVelocityText) {
      if (goalTotalCount === 0) {
        elFcVelocityText.textContent = 'Chưa thiết lập mục tiêu tháng';
      } else if (goalActualMin === 0) {
        elFcVelocityText.textContent = freeActualMin > 0
          ? `Mục tiêu: 0m/ngày · Việc tự do: ${formatMinsToHours(freeActualMin)}`
          : 'Vận tốc: Chưa bấm giờ mục tiêu';
      } else {
        elFcVelocityText.textContent = `Vận tốc MT: ${goalDailyVelocity}m/ngày · Tập trung: ${focusRatio}%`;
      }
    }

    // --- 4. KHỐI LƯỢNG MỤC TIÊU CẦN DUY TRÌ HÀNG NGÀY ---
    const requiredGoalPace = remainingDays > 0 ? Math.round(goalPendingMinutes / remainingDays) : 0;
    const requiredGoalTaskPace = remainingDays > 0 ? (goalPendingCount / remainingDays).toFixed(1) : 0;
    if (elFcRequiredPace) elFcRequiredPace.textContent = formatMinsToHours(requiredGoalPace);

    if (elFcWorkloadFeasibility) {
      if (goalTotalCount === 0) {
        elFcWorkloadFeasibility.textContent = 'Chưa có mục tiêu cần hoàn thành';
        elFcWorkloadFeasibility.className = 'text-xs text-[#94A3B8] dark:text-[#52605D] font-medium';
      } else if (goalPendingCount === 0) {
        elFcWorkloadFeasibility.textContent = 'Đã hoàn thành toàn bộ mục tiêu';
        elFcWorkloadFeasibility.className = 'text-xs text-[#0F766E] dark:text-[#2DD4BF] font-bold';
      } else if (goalDoneCount === 0 && goalActualMin === 0 && freeActualMin > 0) {
        elFcWorkloadFeasibility.textContent = `Cần bắt đầu ${goalPendingCount} task mục tiêu cốt lõi`;
        elFcWorkloadFeasibility.className = 'text-xs text-[#E55353] dark:text-[#F87171] font-bold';
      } else if (requiredGoalPace <= 60) {
        elFcWorkloadFeasibility.textContent = `Rất vừa sức (≤ 1h / ngày) · ~${requiredGoalTaskPace} task/ngày`;
        elFcWorkloadFeasibility.className = 'text-xs text-[#0F766E] dark:text-[#2DD4BF] font-semibold';
      } else if (requiredGoalPace <= 120) {
        elFcWorkloadFeasibility.textContent = `Tiêu chuẩn tập trung (1 - 2h / ngày) · ~${requiredGoalTaskPace} task/ngày`;
        elFcWorkloadFeasibility.className = 'text-xs text-[#0D3B38] dark:text-[#FBBF24] font-semibold';
      } else {
        elFcWorkloadFeasibility.textContent = `Khối lượng cao (> 2h / ngày) · ~${requiredGoalTaskPace} task/ngày`;
        elFcWorkloadFeasibility.className = 'text-xs text-[#E55353] dark:text-[#F87171] font-bold';
      }
    }

    // --- 5. ĐỘ TẬP TRUNG & XU HƯỚNG LÀM VIỆC (KHỐI 3) ---
    if (elFcBiasText) {
      if (goalTotalCount === 0) {
        elFcBiasText.textContent = 'Chưa có MT';
        if (elFcBiasBadge) {
          elFcBiasBadge.textContent = 'Trống';
          elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E2E8F0] dark:bg-[#1A2422] text-[#94A3B8] dark:text-[#52605D] border border-[#DCE5E2] dark:border-[#2A3B38]';
        }
        if (elFcBiasSubtext) elFcBiasSubtext.textContent = 'Thêm mục tiêu để bắt đầu phân tích';
      } else if (totalTimedMin === 0) {
        elFcBiasText.textContent = 'Chưa bấm giờ';
        if (elFcBiasBadge) {
          elFcBiasBadge.textContent = 'Đang chờ';
          elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E2E8F0] dark:bg-[#1A2422] text-[#52605D] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38]';
        }
        if (elFcBiasSubtext) elFcBiasSubtext.textContent = 'Bấm giờ Pomodoro/Timer để đo độ tập trung';
      } else if (goalActualMin === 0 && freeActualMin > 0) {
        elFcBiasText.textContent = '0% Tập trung';
        if (elFcBiasBadge) {
          elFcBiasBadge.textContent = 'Lệch tâm';
          elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30';
        }
        if (elFcBiasSubtext) elFcBiasSubtext.textContent = `Toàn bộ ${formatMinsToHours(freeActualMin)} dành cho việc ngoài mục tiêu`;
      } else {
        elFcBiasText.textContent = `${focusRatio}% Tập trung`;
        if (elFcBiasBadge) {
          if (focusRatio < 40) {
            elFcBiasBadge.textContent = 'Phân tán';
            elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30';
          } else if (daysSinceLastGoalActivity >= 4) {
            elFcBiasBadge.textContent = `Đình trệ (${daysSinceLastGoalActivity}d)`;
            elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30';
          } else if (recentGoalActiveDays >= Math.ceil(recentWindowSize * 0.5)) {
            elFcBiasBadge.textContent = `Đều đặn (${recentGoalActiveDays}/${recentWindowSize}d)`;
            elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
          } else {
            elFcBiasBadge.textContent = `Tạm ổn (${recentGoalActiveDays}/${recentWindowSize}d)`;
            elFcBiasBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38]/70 dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-[#2A3B38]';
          }
        }
        if (elFcBiasSubtext) {
          elFcBiasSubtext.textContent = freeActualMin > 0
            ? `${formatMinsToHours(goalActualMin)} vào MT · ${formatMinsToHours(freeActualMin)} việc ngoài`
            : `100% thời lượng (${formatMinsToHours(goalActualMin)}) dành cho mục tiêu cốt lõi`;
        }
      }
    }

    // --- 6. DỰ BÁO NGÀY VỀ ĐÍCH KẾT HỢP SỐ TASK, THỜI GIAN & XU HƯỚNG ---
    let statusPillText = 'ĐANG PHÂN TÍCH';
    let statusPillClass = 'bg-[#E2E8F0] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38]';
    let finalDaysNeeded = 0;

    if (goalTotalCount === 0) {
      if (elFcCompletionDate) elFcCompletionDate.textContent = '--';
      if (elFcDiffDaysBadge) {
        elFcDiffDaysBadge.textContent = 'Chưa có MT';
        elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E2E8F0] dark:bg-[#1A2422] text-[#94A3B8] dark:text-[#52605D] border border-[#DCE5E2] dark:border-[#2A3B38]';
      }
      statusPillText = 'CHƯA CÓ MỤC TIÊU THÁNG';
      statusPillClass = 'bg-[#E2E8F0] dark:bg-[#141D1B] text-[#94A3B8] dark:text-[#52605D] border-[#DCE5E2] dark:border-[#2A3B38]';
    } else if (goalPendingCount === 0) {
      // 100% Hoàn thành mục tiêu
      if (elFcCompletionDate) elFcCompletionDate.textContent = 'Đã hoàn thành';
      if (elFcDiffDaysBadge) {
        elFcDiffDaysBadge.textContent = '✓ Về đích';
        elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
      }
      statusPillText = 'HOÀN THÀNH 100% MỤC TIÊU';
      statusPillClass = 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
    } else if (goalDoneCount === 0 && goalActualMin === 0) {
      // Mục tiêu chưa có tiến độ nào
      if (freeActualMin > 0) {
        // Chỉ làm việc tự do ngoài lề -> CẢNH BÁO LỆCH TÂM MỤC TIÊU
        if (elFcCompletionDate) elFcCompletionDate.textContent = 'Chưa kích hoạt';
        if (elFcDiffDaysBadge) {
          elFcDiffDaysBadge.textContent = '0% Tiến độ mục tiêu';
          elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30';
        }
        statusPillText = 'LỆCH TÂM MỤC TIÊU';
        statusPillClass = 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30';
      } else {
        // Chưa bắt đầu làm gì
        if (elFcCompletionDate) elFcCompletionDate.textContent = `${daysInMonth}/${targetMonth}`;
        if (elFcDiffDaysBadge) {
          elFcDiffDaysBadge.textContent = 'Theo kế hoạch';
          elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-[#2A3B38]';
        }
        statusPillText = 'CHƯA BẮT ĐẦU';
        statusPillClass = 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#DCE5E2] dark:border-[#2A3B38]';
      }
    } else {
      // Có tiến độ trên mục tiêu -> Tính ngày hoàn tất dự phóng
      // 1. Theo Thời gian
      const effectiveGoalPace = Math.max(15, goalDailyVelocity);
      const daysNeededByTime = Math.ceil(goalPendingMinutes / effectiveGoalPace);

      // 2. Theo Số lượng task
      const goalTaskDailyPace = goalDoneCount / pastDays;
      const effectiveTaskPace = Math.max(0.15, goalTaskDailyPace);
      const daysNeededByTasks = Math.ceil(goalPendingCount / effectiveTaskPace);

      // 3. Trọng số kết hợp
      let rawDaysNeeded;
      if (goalDoneCount > 0 && goalActualMin > 0) {
        rawDaysNeeded = Math.round(0.55 * daysNeededByTime + 0.45 * daysNeededByTasks);
      } else if (goalActualMin > 0) {
        rawDaysNeeded = Math.round(0.7 * daysNeededByTime + 0.3 * daysNeededByTasks);
      } else {
        rawDaysNeeded = daysNeededByTasks;
      }

      // 4. Hệ số ma sát phân tán & đình trệ (Penalties)
      let focusPenalty = 1.0;
      if (focusRatio < 40 && freeActualMin >= 30) {
        focusPenalty = 1 + ((40 - focusRatio) / 40) * 0.5; // Kéo dài thêm tới 1.5x do mất tập trung
      }
      let momentumPenalty = 1.0;
      if (daysSinceLastGoalActivity >= 4) {
        momentumPenalty = 1.3; // Bị đình trệ nhiều ngày
      } else if (daysSinceLastGoalActivity >= 2) {
        momentumPenalty = 1.1;
      }

      finalDaysNeeded = Math.ceil(rawDaysNeeded * focusPenalty * momentumPenalty);

      if (finalDaysNeeded > 90) {
        if (elFcCompletionDate) elFcCompletionDate.textContent = '> 3 tháng';
        if (elFcDiffDaysBadge) {
          elFcDiffDaysBadge.textContent = 'Cần tăng tốc gấp';
          elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30';
        }
        statusPillText = 'NGUY CƠ TRỄ HẠN';
        statusPillClass = 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30';
      } else {
        const projectedDate = new Date(now.getTime() + finalDaysNeeded * 24 * 3600 * 1000);
        const pDay = String(projectedDate.getDate()).padStart(2, '0');
        const pMonth = String(projectedDate.getMonth() + 1).padStart(2, '0');
        if (elFcCompletionDate) elFcCompletionDate.textContent = `${pDay}/${pMonth}`;

        const diffDays = daysInMonth - (currentDay + finalDaysNeeded);
        if (diffDays >= 0) {
          if (elFcDiffDaysBadge) {
            elFcDiffDaysBadge.textContent = diffDays === 0 ? 'Đúng hạn cuối tháng' : `Sớm ${diffDays} ngày`;
            elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
          }
          if (focusRatio < 40 && freeActualMin >= 45) {
            statusPillText = 'PHÂN TÁN NĂNG LƯỢNG';
            statusPillClass = 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#FBBF24]/60 dark:border-[#FBBF24]/30';
          } else if (daysSinceLastGoalActivity >= 4) {
            statusPillText = 'MỤC TIÊU ĐÌNH TRỆ';
            statusPillClass = 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#FBBF24]/60 dark:border-[#FBBF24]/30';
          } else if (diffDays >= 3 && recentGoalActiveDays >= 3 && focusRatio >= 60) {
            statusPillText = 'TIẾN ĐỘ RẤT TỐT';
            statusPillClass = 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
          } else {
            statusPillText = 'ĐÚNG TIẾN ĐỘ';
            statusPillClass = 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38]/70 dark:text-[#2DD4BF] border-[#DCE5E2] dark:border-[#2A3B38]';
          }
        } else {
          if (elFcDiffDaysBadge) {
            elFcDiffDaysBadge.textContent = `Cần thêm ${Math.abs(diffDays)} ngày`;
            elFcDiffDaysBadge.className = 'rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30';
          }
          if (focusRatio < 40 && freeActualMin >= 45) {
            statusPillText = 'PHÂN TÁN NĂNG LƯỢNG';
            statusPillClass = 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#FBBF24]/60 dark:border-[#FBBF24]/30';
          } else {
            statusPillText = 'NGUY CƠ TRỄ HẠN';
            statusPillClass = 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30';
          }
        }
      }
    }

    if (elFcStatusPill) {
      elFcStatusPill.textContent = statusPillText;
      elFcStatusPill.className = `rounded-full px-3 py-1 text-[11px] font-bold font-mono uppercase tracking-[0.05em] border ${statusPillClass}`;
    }

    refreshLucideIcons();

    // --- HARD-CALCULATED DATA FOR AI STRATEGIC ADVISOR (DETERMINISTIC) ---
    const timeOfDay = {
      morning: { label: 'Buổi sáng (05:00 - 11:59)', min: 0, count: 0 },
      afternoon: { label: 'Buổi chiều (12:00 - 17:59)', min: 0, count: 0 },
      evening: { label: 'Buổi tối (18:00 - 22:59)', min: 0, count: 0 },
      night: { label: 'Đêm / Khuya (23:00 - 04:59)', min: 0, count: 0 }
    };
    (tasks || []).forEach(t => {
      const act = getTaskActualMinInMonth(t, effectiveYM);
      if (t.startTime && typeof t.startTime === 'string' && t.startTime.includes(':')) {
        const [h, m] = t.startTime.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) {
          const sMin = h * 60 + m;
          if (sMin >= 300 && sMin < 720) {
            timeOfDay.morning.min += act;
            timeOfDay.morning.count++;
          } else if (sMin >= 720 && sMin < 1080) {
            timeOfDay.afternoon.min += act;
            timeOfDay.afternoon.count++;
          } else if (sMin >= 1080 && sMin < 1380) {
            timeOfDay.evening.min += act;
            timeOfDay.evening.count++;
          } else {
            timeOfDay.night.min += act;
            timeOfDay.night.count++;
          }
        }
      }
    });

    const priorityStats = {
      HARD: { label: 'HARD (Tập trung sâu)', min: 0, done: 0, total: 0 },
      MEDIUM: { label: 'MEDIUM (Cốt lõi)', min: 0, done: 0, total: 0 },
      EASY: { label: 'EASY (Nhẹ / Tự do)', min: 0, done: 0, total: 0 }
    };
    (tasks || []).forEach(t => {
      let p = t.priority;
      if (p === 'MUST') p = 'HARD';
      else if (p === 'SHOULD') p = 'MEDIUM';
      else if (p === 'BONUS') p = 'EASY';
      if (!priorityStats[p]) p = 'MEDIUM';
      priorityStats[p].total++;
      if (t.s === 'done') priorityStats[p].done++;
      priorityStats[p].min += getTaskActualMinInMonth(t, effectiveYM);
    });

    let hardCalculatedFinishDate = '';
    if (goalTotalCount === 0) {
      hardCalculatedFinishDate = 'Chưa có mục tiêu tháng';
    } else if (goalPendingCount === 0) {
      hardCalculatedFinishDate = 'Đã hoàn thành 100% mục tiêu';
    } else if (goalDoneCount === 0 && goalActualMin === 0) {
      hardCalculatedFinishDate = freeActualMin > 0 ? 'Chưa kích hoạt (Lệch tâm mục tiêu)' : `${daysInMonth}/${targetMonth} (Theo kế hoạch)`;
    } else if (finalDaysNeeded > 90) {
      hardCalculatedFinishDate = '> 3 tháng (Cần tăng tốc gấp)';
    } else {
      const projectedDate = new Date(now.getTime() + finalDaysNeeded * 24 * 3600 * 1000);
      const pDay = String(projectedDate.getDate()).padStart(2, '0');
      const pMonth = String(projectedDate.getMonth() + 1).padStart(2, '0');
      const diffDays = daysInMonth - (currentDay + finalDaysNeeded);
      hardCalculatedFinishDate = `${pDay}/${pMonth} (${diffDays >= 0 ? (diffDays === 0 ? 'Đúng hạn cuối tháng' : 'Sớm ' + diffDays + ' ngày') : 'Cần thêm ' + Math.abs(diffDays) + ' ngày'})`;
    }

    // Capture comprehensive context for AI Strategic Advisor
    latestForecastContext = {
      effectiveYM,
      targetMonth,
      targetYear,
      daysInMonth,
      currentDay,
      pastDays,
      remainingDays,
      totalActualMin,
      totalActualHours: formatMinsToHours(totalActualMin),
      totalPlannedMin,
      totalPlannedHours: formatMinsToHours(totalPlannedMin),
      totalTasksCount,
      doneTasksCount,
      overallDonePct: totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0,
      goalTotalCount,
      goalDoneCount,
      goalDonePct: goalTotalCount > 0 ? Math.round((goalDoneCount / goalTotalCount) * 100) : 0,
      hardCalculatedStatus: statusPillText,
      hardCalculatedFinishDate,
      timeOfDay,
      priorityStats,
      goals: (goals || []).map(g => {
        const gTasks = tasks.filter(t => t.g === g.id);
        const gDone = gTasks.filter(t => t.s === 'done').length;
        const gAct = gTasks.reduce((s, t) => s + (Number(t.actualMin) || 0), 0);
        const gPlan = gTasks.reduce((s, t) => s + (Number(t.min) || 45), 0);
        return {
          id: g.id,
          name: g.name,
          totalCount: gTasks.length,
          doneCount: gDone,
          pct: gTasks.length ? Math.round((gDone / gTasks.length) * 100) : 0,
          actualMin: gAct,
          plannedMin: gPlan,
          actualHours: formatMinsToHours(gAct),
          plannedHours: formatMinsToHours(gPlan)
        };
      }),
      goalPendingCount,
      goalPendingMinutes,
      pendingTasks: (tasks || [])
        .filter(t => t.s !== 'done')
        .slice(0, 30)
        .map(t => {
          const gName = (goals || []).find(g => g.id === t.g)?.name || (t.g === 'free' ? 'Việc tự do' : 'Chung');
          return {
            id: t.id,
            title: t.title,
            goal: gName,
            priority: t.priority || 'MEDIUM',
            min: Number(t.min) || (t.priority === 'HARD' ? 90 : (t.priority === 'EASY' ? 20 : 45)),
            deadline: t.deadline || t.d || '',
            isExam: !!t.isExam
          };
        }),
      goalActualMin,
      goalActualHours: formatMinsToHours(goalActualMin),
      freeActualMin,
      freeActualHours: formatMinsToHours(freeActualMin),
      focusRatio,
      goalDailyVelocity,
      requiredGoalPace,
      requiredGoalPaceHours: formatMinsToHours(requiredGoalPace),
      daysSinceLastGoalActivity,
      upcomingExams: (upcomingExams || []).map(t => {
        const targetDate = new Date((t.deadline || t.d) + 'T00:00:00');
        const diff = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 3600 * 24));
        return {
          title: t.title,
          deadline: t.deadline || t.d,
          daysLeft: Math.max(0, diff)
        };
      }),
      streak: globalStreak ? globalStreak.currentStreak : Number(elVelocityStreakBadge?.textContent?.replace(/\D+/g, '') || 0)
    };

    renderAIAdvisorPanel(latestForecastContext);
  }

  // --- DETERMINISTIC STATE HASH FOR AI ADVISOR CACHING ---
  function computeRoadmapStateHash(ctx, tasks, goals) {
    if (!ctx) return '';
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const taskTokens = (tasks || []).map(t =>
      `${t.id}:${t.s || ''}:${t.actualMin || 0}:${t.min || 0}:${t.d || ''}:${t.startTime || ''}:${t.priority || ''}:${t.g || ''}:${t.isExam ? 1 : 0}:${t.deadline || ''}:${JSON.stringify(t.dailyActualMin || {})}`
    ).sort().join(';');

    const goalTokens = (goals || []).map(g =>
      `${g.id}:${g.name || ''}:${g.ym || ''}`
    ).sort().join(';');

    const metricTokens = [
      ctx.effectiveYM || 'all',
      todayStr,
      ctx.totalActualMin || 0,
      ctx.totalPlannedMin || 0,
      ctx.doneTasksCount || 0,
      ctx.totalTasksCount || 0,
      ctx.goalActualMin || 0,
      ctx.freeActualMin || 0,
      ctx.focusRatio || 0,
      ctx.goalDailyVelocity || 0,
      ctx.requiredGoalPace || 0,
      ctx.goalPendingMinutes || 0,
      ctx.streak || 0,
      ctx.hardCalculatedStatus || '',
      ctx.hardCalculatedFinishDate || ''
    ].join('_');

    const rawStr = `${metricTokens}##${goalTokens}##${taskTokens}`;

    let h = 2166136261;
    for (let i = 0; i < rawStr.length; i++) {
      h ^= rawStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16) + '_' + rawStr.length;
  }

  // --- AI STRATEGIC ADVISOR & ADVANCED FORECAST ENGINE (GOOGLE GEMINI) ---
  function getGeminiApiKey() {
    return (typeof localStorage !== 'undefined' ? localStorage.getItem(AI_KEY_STORAGE) : '') || '';
  }

  function setGeminiApiKey(key) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AI_KEY_STORAGE, key.trim());
    }
  }

  function openAISettingsModal() {
    if (isEmbeddedSPA() && window.EdenApp && typeof window.EdenApp.openAISettingsModal === 'function') {
      window.EdenApp.openAISettingsModal();
      return;
    }
    if (!elModalAiSettings) return;
    const existingKey = getGeminiApiKey();
    if (elInputGeminiKey) {
      elInputGeminiKey.value = existingKey;
      elInputGeminiKey.type = 'password';
    }
    updateAIKeyStatusText(existingKey);
    elModalAiSettings.classList.remove('hidden');
    elModalAiSettings.classList.add('flex');
    requestAnimationFrame(() => {
      elModalAiSettings.classList.remove('opacity-0');
      const box = elModalAiSettings.querySelector('.modal-box');
      if (box) box.classList.remove('scale-95', 'opacity-0');
      if (elInputGeminiKey) elInputGeminiKey.focus();
    });
  }

  function closeAISettingsModal() {
    if (isEmbeddedSPA() && window.EdenUI && typeof window.EdenUI.closeModal === 'function') {
      window.EdenUI.closeModal('#modal-ai-settings');
      return;
    }
    if (!elModalAiSettings || elModalAiSettings.classList.contains('hidden')) return;
    elModalAiSettings.classList.add('opacity-0');
    const box = elModalAiSettings.querySelector('.modal-box');
    if (box) box.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
      elModalAiSettings.classList.add('hidden');
      elModalAiSettings.classList.remove('flex');
    }, 150);
  }

  function updateAIKeyStatusText(key) {
    if (!elAiKeyStatusText) return;
    if (key && key.trim().length > 10) {
      let modelNote = '';
      try {
        const m = localStorage.getItem(WORKING_MODEL_STORAGE);
        if (m) {
          const p = JSON.parse(m);
          if (p.model) modelNote = ` (${p.model})`;
        }
      } catch (e) {}
      elAiKeyStatusText.textContent = `✓ Đã cấu hình Key${modelNote}`;
      elAiKeyStatusText.className = 'font-bold text-[#0F766E] dark:text-[#2DD4BF]';
    } else {
      elAiKeyStatusText.textContent = 'Chưa cấu hình';
      elAiKeyStatusText.className = 'font-bold text-[#52605D] dark:text-[#94A3B8]';
    }
  }

  async function testGeminiConnection(key) {
    if (!key || !key.trim()) throw new Error('Vui lòng nhập API Key trước khi kiểm tra.');
    const apiKey = key.trim();

    // 1. Try Main Process via Electron IPC (@google/genai SDK)
    if (ipcRenderer && typeof ipcRenderer.invoke === 'function') {
      try {
        const res = await ipcRenderer.invoke('gemini-test-connection', apiKey);
        if (res && res.success) {
          try {
            localStorage.setItem(WORKING_MODEL_STORAGE, JSON.stringify({ model: res.model || GEMINI_MODEL }));
          } catch (e) {}
          return res;
        }
      } catch (ipcErr) {
        console.error('[Gemini Test IPC Error]:', ipcErr);
        const msg = ipcErr?.message || '';
        if (msg.toLowerCase().includes('api key') || msg.toLowerCase().includes('invalid')) {
          throw ipcErr;
        }
      }
    }

    // 2. Direct REST Fallback to gemini-3.1-flash-lite-preview
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: 'Return valid JSON: {"status":"OK"}' }]
        }],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (res.ok) {
      try {
        localStorage.setItem(WORKING_MODEL_STORAGE, JSON.stringify({ model: GEMINI_MODEL }));
      } catch (e) {}
      return { success: true, model: GEMINI_MODEL };
    }

    const errJson = await res.json().catch(() => ({}));
    const msg = errJson?.error?.message || `Lỗi HTTP ${res.status}`;
    console.error(`[Gemini REST Test Error]:`, errJson || msg);
    throw new Error(msg);
  }

  function formatAnalysisTime(isoStr) {
    if (!isoStr) return '';
    try {
      const dt = new Date(isoStr);
      const h = String(dt.getHours()).padStart(2, '0');
      const m = String(dt.getMinutes()).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      const mo = String(dt.getMonth() + 1).padStart(2, '0');
      return `${h}:${m} (${d}/${mo})`;
    } catch {
      return '';
    }
  }

  async function callGeminiAdvisor(apiKey, ctx) {
    const tod = ctx.timeOfDay || {};
    const todText = [
      `  - ${tod.morning?.label || 'Buổi sáng'}: ${formatMinsToHours(tod.morning?.min || 0)} (${tod.morning?.min || 0} phút, ${tod.morning?.count || 0} nhiệm vụ)`,
      `  - ${tod.afternoon?.label || 'Buổi chiều'}: ${formatMinsToHours(tod.afternoon?.min || 0)} (${tod.afternoon?.min || 0} phút, ${tod.afternoon?.count || 0} nhiệm vụ)`,
      `  - ${tod.evening?.label || 'Buổi tối'}: ${formatMinsToHours(tod.evening?.min || 0)} (${tod.evening?.min || 0} phút, ${tod.evening?.count || 0} nhiệm vụ)`,
      `  - ${tod.night?.label || 'Đêm / Khuya'}: ${formatMinsToHours(tod.night?.min || 0)} (${tod.night?.min || 0} phút, ${tod.night?.count || 0} nhiệm vụ)`
    ].join('\n');

    const prio = ctx.priorityStats || {};
    const prioText = [
      `  - HARD (Tập trung sâu): ${formatMinsToHours(prio.HARD?.min || 0)} (${prio.HARD?.done || 0}/${prio.HARD?.total || 0} xong)`,
      `  - MEDIUM (Cốt lõi): ${formatMinsToHours(prio.MEDIUM?.min || 0)} (${prio.MEDIUM?.done || 0}/${prio.MEDIUM?.total || 0} xong)`,
      `  - EASY (Nhẹ / Tự do): ${formatMinsToHours(prio.EASY?.min || 0)} (${prio.EASY?.done || 0}/${prio.EASY?.total || 0} xong)`
    ].join('\n');

    const prompt = `Bạn là một Cố vấn Hiệu suất và Quản trị Mục tiêu (Productivity & OKR Coach) xuất sắc trong ứng dụng Vườn Eden.
Dưới đây là BỘ DỮ LIỆU CỨNG ĐÃ TÍNH TOÁN CỐ ĐỊNH BẰNG THUẬT TOÁN (Deterministic Hard-Calculated Data) trong tháng ${ctx.effectiveYM}:

1. CHỈ SỐ TIẾN ĐỘ CỐT LÕI (DỮ LIỆU CỨNG ĐÃ TÍNH TOÁN BẰNG CODE):
- Ngày hiện tại: Ngày ${ctx.currentDay}/${ctx.daysInMonth} (Còn ${ctx.remainingDays} ngày trong tháng).
- Tổng thời gian thực tế đã học/làm: ${ctx.totalActualHours} (${ctx.totalActualMin} phút).
- Tổng thời gian kế hoạch ban đầu: ${ctx.totalPlannedHours} (${ctx.totalPlannedMin} phút).
- Tỷ lệ hoàn thành nhiệm vụ tổng thể: ${ctx.overallDonePct}% (${ctx.doneTasksCount}/${ctx.totalTasksCount} nhiệm vụ).
- Tỷ lệ hoàn thành bước mục tiêu cốt lõi: ${ctx.goalDonePct}% (${ctx.goalDoneCount}/${ctx.goalTotalCount} bước).
- Thời gian thực tế vào Mục tiêu cốt lõi: ${ctx.goalActualHours} (${ctx.goalActualMin} phút).
- Thời gian làm Việc tự do ngoài lề: ${ctx.freeActualHours} (${ctx.freeActualMin} phút).
- Tỷ lệ tập trung cốt lõi (Focus Ratio): ${ctx.focusRatio}% (Mục tiêu vs Việc tự do).
- Vận tốc thực tế hàng ngày trên mục tiêu: ${ctx.goalDailyVelocity} phút/ngày.
- Khối lượng mục tiêu cần duy trì mỗi ngày còn lại để kịp về đích: ${ctx.requiredGoalPaceHours}/ngày (~${ctx.requiredGoalPace} phút/ngày).
- Tổng thời lượng mục tiêu còn tồn đọng: ~${formatMinsToHours(ctx.goalPendingMinutes || 0)} (${ctx.goalPendingCount || 0} nhiệm vụ).
- Chuỗi ngày tập trung (Streak): ${ctx.streak} ngày liên tiếp.
- Số ngày gần nhất chưa có tiến độ mục tiêu: ${ctx.daysSinceLastGoalActivity} ngày.
- Dự kiến về đích theo thuật toán chuẩn: ${ctx.hardCalculatedFinishDate}.
- Trạng thái tiến độ theo thuật toán chuẩn: ${ctx.hardCalculatedStatus}.

2. PHÂN BỔ THỜI GIAN THEO KHUNG GIỜ VÀ MỨC ĐỘ ƯU TIÊN (DỮ LIỆU CỨNG):
Phân bổ theo khung giờ trong ngày:
${todText}
Phân bổ theo mức ưu tiên:
${prioText}

3. CÁC MỤC TIÊU CỐT LÕI (${ctx.goals.length} mục tiêu):
${ctx.goals.map((g, i) => `  ${i + 1}. "${g.name}": Hoàn thành ${g.doneCount}/${g.totalCount} bước (${g.pct}%), Thực tế: ${g.actualHours} / Kế hoạch: ${g.plannedHours}`).join('\n')}

4. CỘT MỐC / KỲ THI SẮP TỚI:
${ctx.upcomingExams.length ? ctx.upcomingExams.map(e => `  - "${e.title}": Hạn chót ${e.deadline} (còn ${e.daysLeft} ngày)`).join('\n') : '  - Không có kỳ thi sát nút.'}

5. CÁC NHIỆM VỤ ĐANG CHỜ ƯU TIÊN (PENDING TASKS):
${ctx.pendingTasks && ctx.pendingTasks.length ? ctx.pendingTasks.map((t, i) => `  - [ID:${t.id}] "${t.title}" (Mục tiêu: ${t.goal}, Mức: ${t.priority}, ${t.min} phút${t.isExam ? ', KỲ THI' : ''}${t.deadline ? ', hạn ' + t.deadline : ''})`).join('\n') : '  - Không có nhiệm vụ cụ thể.'}

NGUYÊN TẮC NHẤT QUÁN & YÊU CẦU ĐÁNH GIÁ (DETERMINISTIC RULES):
1. BẮT BUỘC sử dụng đúng các con số cứng đã tính toán ở trên. Tuyệt đối KHÔNG tự sáng tác, ước lượng sai lệch hoặc thay đổi các con số thống kê (thời gian, tỷ lệ %, ngày dự kiến về đích, trạng thái).
2. Khi xác định "projectedFinishDate" và "status", hãy bám sát kết quả tính toán chuẩn (${ctx.hardCalculatedFinishDate} - Trạng thái: ${ctx.hardCalculatedStatus}).
3. Phân tích thực chất nguyên nhân, điểm nghẽn dựa trên phân bổ khung giờ và phân bổ mức độ ưu tiên ở Mục 2.
4. LẬP KẾ HOẠCH TÁC CHIẾN CỤ THỂ 3 NGÀY TỚI (Next 3 Days Tactical Action Plan):
   - Ngày 1 (Hôm nay): Đích danh 1-2 nhiệm vụ cụ thể cần giải quyết ngay hôm nay (chọn từ danh sách nhiệm vụ đang chờ ở trên), chỉ rõ thời lượng, lý do ưu tiên chiến lược.
   - Ngày 2 (Ngày mai): Đích danh 1-2 nhiệm vụ tiếp theo để duy trì đà.
   - Ngày 3 & Tinh giản (Ngày mốt & Tinh giản): 1 nhiệm vụ trọng tâm + Nêu rõ những việc phụ/việc tự do/bài dễ nào NÊN TẠM HOÃN lại để dồn năng lượng cho kỳ thi hoặc hoàn thành mục tiêu cốt lõi.
5. Lời khuyên ngắn truyền cảm hứng từ Cố vấn (1-2 câu sâu sắc).

BẮT BUỘC trả về đúng định dạng JSON hợp lệ (không kèm markdown ngoài) theo cấu trúc:
{
  "verdict": {
    "status": "EXCELLENT" | "ON_TRACK" | "AT_RISK" | "BEHIND",
    "statusBadge": "Nhãn ngắn (ví dụ: TIẾN ĐỘ RẤT TỐT, CẦN BỨT PHÁ, NGUY CƠ TRỄ HẠN, LỆCH TÂM MỤC TIÊU)",
    "probabilityPct": 85,
    "projectedFinishDate": "${ctx.hardCalculatedFinishDate}",
    "evaluationText": "Đoạn văn nhận định 3-4 câu sắc sảo, chỉ rõ thực trạng và nguyên nhân cốt lõi...",
    "bottlenecks": ["Điểm nghẽn 1...", "Điểm nghẽn 2..."]
  },
  "tacticalPlan": {
    "today": {
      "dayLabel": "Hôm nay (Day 1)",
      "focusTheme": "Gỡ nghẽn & Đột phá",
      "tasks": [
        {
          "taskId": 2,
          "title": "Tên nhiệm vụ cụ thể",
          "goal": "Tên môn/mục tiêu",
          "priority": "HARD",
          "estMin": 90,
          "reason": "Lý do ưu tiên chiến lược..."
        }
      ],
      "advice": "Ghi chú ngắn cho hôm nay..."
    },
    "tomorrow": {
      "dayLabel": "Ngày mai (Day 2)",
      "focusTheme": "Giữ nhịp & Mở rộng",
      "tasks": [
        {
          "taskId": 4,
          "title": "Tên nhiệm vụ cụ thể",
          "goal": "Tên môn/mục tiêu",
          "priority": "MEDIUM",
          "estMin": 45,
          "reason": "Lý do..."
        }
      ],
      "advice": "Ghi chú ngắn cho ngày mai..."
    },
    "nextDays": {
      "dayLabel": "Ngày mốt & Tinh giản (Day 3)",
      "focusTheme": "Bảo toàn năng lượng & Ôn thi",
      "tasks": [
        {
          "taskId": 3,
          "title": "Tên nhiệm vụ cụ thể",
          "goal": "Tên môn/mục tiêu",
          "priority": "HARD",
          "estMin": 90,
          "reason": "Lý do..."
        }
      ],
      "postponedAdvice": "Nêu rõ việc phụ/việc tự do nào nên tạm hoãn để bảo toàn năng lượng...",
      "advice": "Ghi chú định hướng..."
    }
  },
  "coachQuote": "Lời khuyên truyền cảm hứng ngắn gọn..."
}`;

    // 1. Try Main Process via Electron IPC (@google/genai SDK)
    if (ipcRenderer && typeof ipcRenderer.invoke === 'function') {
      try {
        const res = await ipcRenderer.invoke('gemini-generate-advisor', { apiKey, prompt });
        if (res && res.data) {
          const badge = document.getElementById('ai-model-badge');
          if (badge) badge.textContent = res.model || GEMINI_MODEL;
          return res.data;
        }
      } catch (ipcErr) {
        console.error('[Gemini Generate Advisor IPC Error]:', ipcErr);
      }
    }

    // 2. Direct REST Fallback to gemini-3.1-flash-lite-preview (Deterministic)
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0,
          topP: 0.01,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = errJson?.error?.message || `Lỗi máy chủ Google (HTTP ${res.status})`;
      console.error('[Gemini REST Advisor Error]:', errJson || msg);
      throw new Error(msg);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Không nhận được nội dung trả về từ Gemini API.');

    const cleaned = rawText.replace(/```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned);

    const badge = document.getElementById('ai-model-badge');
    if (badge) badge.textContent = GEMINI_MODEL;

    return parsed;
  }

  function renderAIAdvisorPanel(context) {
    if (!elAiAdvisorContent) return;
    const apiKey = getGeminiApiKey();

    if (!apiKey) {
      if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Cài đặt AI Key';
      if (elAiLastAnalyzed) elAiLastAnalyzed.textContent = '';
      elAiAdvisorContent.innerHTML = `
        <div class="rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2DD4BF]/40 bg-[#E6F0EC]/70 dark:bg-[#121817]/40 p-6 text-center space-y-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D3B38] dark:bg-gradient-to-br dark:from-[#2DD4BF] dark:to-[#14B8A6] text-[#2DD4BF] dark:text-[#121817] mx-auto shadow-sm dark:shadow-none">
            <i data-lucide="sparkles" class="w-6 h-6"></i>
          </div>
          <div class="space-y-1">
            <h4 class="text-sm font-bold tracking-[-0.02em] text-[#0D3B38] dark:text-[#F8FAFC]">Kích hoạt Trợ lý AI Đánh giá Chiến lược</h4>
            <p class="text-xs font-medium text-[#52605D] dark:text-[#94A3B8] max-w-lg mx-auto">
              Kết nối Google Gemini API (Miễn phí 100%) để nhận dự báo khách quan về ngày về đích, phân tích các điểm nghẽn và nhận 3 kịch bản cải tiến tối ưu nhịp độ hoàn thành mục tiêu.
            </p>
          </div>
          <button id="btn-activate-ai-prompt" class="inline-flex items-center gap-1.5 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-4 py-2 text-xs font-bold shadow-sm dark:shadow-none transition">
            <i data-lucide="key" class="w-3.5 h-3.5"></i>
            <span>Dán API Key (1 lần dùng mãi mãi)</span>
          </button>
        </div>
      `;
      refreshLucideIcons();
      const btnPrompt = $('#btn-activate-ai-prompt');
      if (btnPrompt) btnPrompt.addEventListener('click', openAISettingsModal);
      return;
    }

    // Key exists: check cache
    try {
      const cachedRaw = localStorage.getItem(AI_ANALYSIS_CACHE);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.data && cached.effectiveYM === context.effectiveYM) {
          lastAIAnalysisResult = cached.data;
          const currentHash = computeRoadmapStateHash(context, lastTasks, lastGoalStats?.map(gs => gs.goal));
          const isUpToDate = cached.stateHash && cached.stateHash === currentHash;
          const statusSuffix = isUpToDate ? ' (Dữ liệu nhất quán)' : '';
          if (elAiLastAnalyzed) elAiLastAnalyzed.textContent = 'Đã phân tích: ' + formatAnalysisTime(cached.timestamp) + statusSuffix;
          if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Phân tích lại';
          renderAIResult(cached.data);
          return;
        }
      }
    } catch (e) {
      console.warn('Lỗi đọc cache AI:', e);
    }

    // Has key but no cached analysis yet
    if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Phân tích bằng AI';
    if (elAiLastAnalyzed) elAiLastAnalyzed.textContent = '';
    elAiAdvisorContent.innerHTML = `
      <div class="rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2DD4BF]/40 bg-[#E6F0EC]/70 dark:bg-[#121817]/40 p-6 text-center space-y-3">
        <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D3B38] dark:bg-gradient-to-br dark:from-[#2DD4BF] dark:to-[#14B8A6] text-[#2DD4BF] dark:text-[#121817] mx-auto shadow-sm dark:shadow-none">
          <i data-lucide="bot" class="w-6 h-6"></i>
        </div>
        <div class="space-y-1">
          <h4 class="text-sm font-bold tracking-[-0.02em] text-[#0D3B38] dark:text-[#F8FAFC]">AI đã sẵn sàng phân tích dữ liệu hiệu suất của bạn</h4>
          <p class="text-xs font-medium text-[#52605D] dark:text-[#94A3B8] max-w-lg mx-auto">
            Nhấn nút bên dưới để Gemini AI tính toán các kịch bản về đích và đề xuất chiến lược bứt phá.
          </p>
        </div>
        <button id="btn-start-ai-analysis-banner" class="inline-flex items-center gap-1.5 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-4 py-2 text-xs font-bold shadow-sm dark:shadow-none transition">
          <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
          <span>Bắt đầu Phân tích Chiến lược bằng AI</span>
        </button>
      </div>
    `;
    refreshLucideIcons();
    const btnStart = $('#btn-start-ai-analysis-banner');
    if (btnStart) btnStart.addEventListener('click', triggerAIAnalysis);
  }

  async function triggerAIAnalysis() {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      openAISettingsModal();
      showToast('Vui lòng dán Gemini API Key để kích hoạt AI!');
      return;
    }
    if (!latestForecastContext) {
      showToast('Chưa tải xong dữ liệu thống kê.');
      return;
    }

    const currentHash = computeRoadmapStateHash(latestForecastContext, lastTasks, lastGoalStats?.map(gs => gs.goal));

    // Mechanisim Caching / State check:
    // If state hash hasn't changed compared to previous analysis, reuse old analysis immediately!
    try {
      const cachedRaw = localStorage.getItem(AI_ANALYSIS_CACHE);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.data && cached.stateHash === currentHash && cached.effectiveYM === latestForecastContext.effectiveYM) {
          lastAIAnalysisResult = cached.data;
          if (elAiLastAnalyzed) elAiLastAnalyzed.textContent = 'Đã phân tích: ' + formatAnalysisTime(cached.timestamp) + ' (Dữ liệu không đổi)';
          if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Phân tích lại';
          renderAIResult(cached.data);
          showToast('⚡ Dữ liệu công việc chưa có thay đổi — Đã áp dụng ngay kết quả phân tích cũ nhất quán!');
          return;
        }
      }
    } catch (e) {
      console.warn('Lỗi đọc cache AI:', e);
    }

    if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Đang phân tích...';
    if (elAiAdvisorContent) {
      elAiAdvisorContent.innerHTML = `
        <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] p-6 text-center space-y-3 shadow-sm dark:shadow-none">
          <div class="inline-flex items-center justify-center relative">
            <span class="animate-ping absolute inline-flex h-12 w-12 rounded-full bg-[#2DD4BF] opacity-40"></span>
            <span class="relative inline-flex rounded-full h-12 w-12 bg-[#0D3B38] dark:bg-gradient-to-br dark:from-[#2DD4BF] dark:to-[#14B8A6] items-center justify-center text-[#2DD4BF] dark:text-[#121817] shadow-sm dark:shadow-none">
              <i data-lucide="sparkles" class="w-6 h-6 animate-pulse"></i>
            </span>
          </div>
          <div class="space-y-1">
            <h4 class="text-sm font-bold tracking-[-0.02em] text-[#0D3B38] dark:text-[#F8FAFC]">Gemini đang phân tích dữ liệu hiệu suất...</h4>
            <p class="text-xs font-medium text-[#52605D] dark:text-[#94A3B8]">Đang đo lường nhịp độ, phân tích độ tập trung và lập kế hoạch tác chiến 3 ngày tới...</p>
          </div>
        </div>
      `;
      refreshLucideIcons();
    }

    try {
      const result = await callGeminiAdvisor(apiKey, latestForecastContext);
      lastAIAnalysisResult = result;
      const timestamp = new Date().toISOString();
      try {
        localStorage.setItem(AI_ANALYSIS_CACHE, JSON.stringify({
          timestamp,
          stateHash: currentHash,
          effectiveYM: latestForecastContext.effectiveYM,
          data: result
        }));
      } catch (e) {}

      if (elAiLastAnalyzed) elAiLastAnalyzed.textContent = 'Đã phân tích: ' + formatAnalysisTime(timestamp);
      if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Phân tích lại';
      renderAIResult(result);
      showToast('✨ Đã hoàn thành đánh giá AI và lập kế hoạch tác chiến 3 ngày!');
    } catch (err) {
      console.error('Lỗi gọi Gemini AI:', err);
      if (elBtnTriggerAiText) elBtnTriggerAiText.textContent = 'Thử lại';
      if (elAiAdvisorContent) {
        elAiAdvisorContent.innerHTML = `
          <div class="rounded-2xl border border-[#E55353]/40 dark:border-[#F87171]/40 bg-[#FFFFFF] dark:bg-[#1A2422] p-6 text-center space-y-3 shadow-sm dark:shadow-none">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEE2E2] dark:bg-[#F87171]/15 text-[#B91C1C] dark:text-[#F87171] mx-auto">
              <i data-lucide="alert-circle" class="w-5 h-5"></i>
            </div>
            <div class="space-y-1">
              <h4 class="text-xs sm:text-sm font-bold text-[#B91C1C] dark:text-[#F87171]">Không thể kết nối đến Gemini AI</h4>
              <p class="text-xs text-[#52605D] dark:text-[#94A3B8] max-w-md mx-auto">${esc(err.message || 'Lỗi không xác định')}</p>
            </div>
            <div class="flex items-center justify-center gap-2">
              <button id="btn-retry-ai" class="rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-3.5 py-2 text-xs font-bold shadow-sm dark:shadow-none transition">Thử lại</button>
              <button id="btn-change-ai-key" class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC] dark:bg-[#141D1B] hover:bg-[#DCE5E2] dark:hover:bg-[#0D3B38] px-3.5 py-2 text-xs font-semibold text-[#0D3B38] dark:text-[#F8FAFC] transition">Đổi API Key</button>
            </div>
          </div>
        `;
        refreshLucideIcons();
        const btnRetry = $('#btn-retry-ai');
        if (btnRetry) btnRetry.addEventListener('click', triggerAIAnalysis);
        const btnChange = $('#btn-change-ai-key');
        if (btnChange) btnChange.addEventListener('click', openAISettingsModal);
      }
    }
  }

  function getDailyTargetPace() {
    if (typeof localStorage === 'undefined') return 60;
    const v = parseInt(localStorage.getItem(DAILY_TARGET_PACE_STORAGE), 10);
    return isNaN(v) || v <= 0 ? (latestForecastContext?.requiredGoalPace || 60) : v;
  }

  function setDailyTargetPace(pace) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DAILY_TARGET_PACE_STORAGE, String(pace));
    }
  }

  function calculateWhatIf(pace, ctx) {
    const p = Math.max(15, Number(pace) || 60);
    const pendingMin = ctx?.goalPendingMinutes || 0;
    const daysInMonth = ctx?.daysInMonth || 30;
    const currentDay = ctx?.currentDay || 1;
    const daysLeftInMonth = Math.max(0, daysInMonth - currentDay);
    const now = new Date();

    const daysNeeded = pendingMin > 0 ? Math.ceil(pendingMin / p) : 0;
    const diffDays = daysLeftInMonth - daysNeeded;

    let finishDateStr = '--';
    if (pendingMin === 0) {
      finishDateStr = 'Đã hoàn thành';
    } else if (daysNeeded > 90) {
      finishDateStr = '> 3 tháng';
    } else {
      const pDate = new Date(now.getTime() + daysNeeded * 24 * 3600 * 1000);
      const d = String(pDate.getDate()).padStart(2, '0');
      const m = String(pDate.getMonth() + 1).padStart(2, '0');
      finishDateStr = `${d}/${m}`;
    }

    let examNote = '';
    let examSafe = true;
    if (ctx?.upcomingExams?.length) {
      const nextExam = ctx.upcomingExams[0];
      const examDays = nextExam.daysLeft;
      if (daysNeeded <= examDays) {
        const margin = examDays - daysNeeded;
        examNote = `Kịp ôn trước "${nextExam.title}" (dự phòng ${margin} ngày)`;
        examSafe = true;
      } else {
        const late = daysNeeded - examDays;
        examNote = `Nguy cơ: Có thể trễ ${late} ngày so với mốc thi "${nextExam.title}"`;
        examSafe = false;
      }
    } else {
      examNote = 'Không có kỳ thi sát nút';
      examSafe = true;
    }

    let feasibility = '';
    let feasibilityCls = '';
    if (p <= 45) {
      feasibility = 'Thực tế & Rất vừa sức';
      feasibilityCls = 'text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
    } else if (p <= 75) {
      feasibility = 'Cân bằng & Tối ưu';
      feasibilityCls = 'text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38]/70 border-[#DCE5E2] dark:border-[#2A3B38]';
    } else if (p <= 100) {
      feasibility = 'Cần tập trung cao độ';
      feasibilityCls = 'text-[#92400E] dark:text-[#FBBF24] bg-[#FEF3C7] dark:bg-[#FBBF24]/15 border-[#FBBF24]/60 dark:border-[#FBBF24]/30';
    } else {
      feasibility = 'Áp lực nước rút cao';
      feasibilityCls = 'text-[#B91C1C] dark:text-[#F87171] bg-[#FEE2E2] dark:bg-[#F87171]/15 border-[#E55353]/40 dark:border-[#F87171]/30';
    }

    return {
      pace: p,
      daysNeeded,
      diffDays,
      finishDateStr,
      examNote,
      examSafe,
      feasibility,
      feasibilityCls
    };
  }

  function copyTacticalPlan(plan, ctx) {
    if (!plan) return;
    const effectiveYM = ctx?.effectiveYM || '';
    let text = `🎯 KẾ HOẠCH TÁC CHIẾN 3 NGÀY TỚI (${effectiveYM})\n\n`;

    if (plan.today) {
      text += `🟦 HÔM NAY - ${plan.today.focusTheme || ''}\n`;
      (plan.today.tasks || []).forEach(t => {
        text += `• [${t.priority || 'MEDIUM'}] ${t.title} (${t.goal || ''}, ${t.estMin || 45}′) - ${t.reason || ''}\n`;
      });
      if (plan.today.advice) text += `  👉 Lời khuyên: ${plan.today.advice}\n`;
      text += '\n';
    }

    if (plan.tomorrow) {
      text += `🟨 NGÀY MAI - ${plan.tomorrow.focusTheme || ''}\n`;
      (plan.tomorrow.tasks || []).forEach(t => {
        text += `• [${t.priority || 'MEDIUM'}] ${t.title} (${t.goal || ''}, ${t.estMin || 45}′) - ${t.reason || ''}\n`;
      });
      if (plan.tomorrow.advice) text += `  👉 Lời khuyên: ${plan.tomorrow.advice}\n`;
      text += '\n';
    }

    if (plan.nextDays) {
      text += `🟩 NGÀY MỐT & TINH GIẢN - ${plan.nextDays.focusTheme || ''}\n`;
      (plan.nextDays.tasks || []).forEach(t => {
        text += `• [${t.priority || 'MEDIUM'}] ${t.title} (${t.goal || ''}, ${t.estMin || 45}′) - ${t.reason || ''}\n`;
      });
      if (plan.nextDays.postponedAdvice) text += `  ⛔ Tinh giản: ${plan.nextDays.postponedAdvice}\n`;
      if (plan.nextDays.advice) text += `  👉 Lời khuyên: ${plan.nextDays.advice}\n`;
    }

    navigator.clipboard.writeText(text).then(() => {
      showToast('📋 Đã sao chép Kế hoạch Tác chiến 3 ngày vào Clipboard!');
    }).catch(() => {
      showToast('Không thể sao chép!', '⚠️');
    });
  }

  function renderAIResult(res) {
    if (!elAiAdvisorContent || !res) return;
    const v = res.verdict || {};
    const plan = res.tacticalPlan || null;
    const quote = res.coachQuote || '';

    const currentTargetPace = getDailyTargetPace();
    let currentSimPace = currentTargetPace;
    let sim = calculateWhatIf(currentSimPace, latestForecastContext);

    let statusCls = 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38]/70 dark:text-[#2DD4BF] border-[#DCE5E2] dark:border-[#2A3B38]';
    if (v.status === 'EXCELLENT' || v.status === 'ON_TRACK') {
      statusCls = 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35';
    } else if (v.status === 'AT_RISK') {
      statusCls = 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#FBBF24]/60 dark:border-[#FBBF24]/30';
    } else if (v.status === 'BEHIND') {
      statusCls = 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30';
    }

    const prob = Math.min(100, Math.max(0, Number(v.probabilityPct) || 0));

    elAiAdvisorContent.innerHTML = `
      <!-- 1. THẺ NHẬN ĐỊNH TỔNG QUAN & DỰ BÁO QUỸ ĐẠO -->
      <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] p-5 space-y-3 shadow-sm dark:shadow-none">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE5E2] dark:border-[#2A3B38] pb-3">
          <div class="flex items-center gap-2">
            <span class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] border ${statusCls}">
              ${esc(v.statusBadge || 'Đánh giá AI')}
            </span>
            <span class="text-xs font-semibold text-[#52605D] dark:text-[#94A3B8]">
              Dự kiến về đích: <strong class="text-[#0D3B38] dark:text-[#F8FAFC] font-mono">${esc(v.projectedFinishDate || '--')}</strong>
            </span>
          </div>

          <div class="flex items-center gap-2">
            <span class="text-xs text-[#52605D] dark:text-[#94A3B8] font-medium">Xác suất về đích:</span>
            <span class="font-mono font-extrabold text-sm ${prob >= 75 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : (prob >= 50 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#E55353] dark:text-[#F87171]')}">${prob}%</span>
            <div class="w-16 h-2 rounded-full bg-[#E6F0EC] dark:bg-[#141D1B] overflow-hidden">
              <div class="h-full rounded-full ${prob >= 75 ? 'bg-[#2DD4BF] dark:bg-[#2DD4BF]' : (prob >= 50 ? 'bg-[#FBBF24] dark:bg-[#FBBF24]' : 'bg-[#E55353] dark:bg-[#F87171]')}" style="width: ${prob}%"></div>
            </div>
          </div>
        </div>

        <p class="text-xs leading-relaxed text-[#0D3B38] dark:text-[#F8FAFC] font-medium">
          ${esc(v.evaluationText || '')}
        </p>

        ${v.bottlenecks?.length ? `
          <div class="pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38] space-y-1.5">
            <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#E55353] dark:text-[#F87171] flex items-center gap-1">
              <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> Điểm nghẽn cần lưu ý:
            </span>
            <div class="flex flex-wrap gap-2 text-xs text-[#52605D] dark:text-[#94A3B8]">
              ${v.bottlenecks.map(b => `<span class="inline-flex items-center gap-1.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] px-2.5 py-0.5 text-[11px] font-medium border border-[#E55353]/40 dark:border-[#F87171]/30"><span class="w-1.5 h-1.5 rounded-full bg-[#E55353] dark:bg-[#F87171]"></span>${esc(b)}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <!-- 2. BỘ MÔ PHỎNG QUỸ ĐẠO & ĐẶT MỤC TIÊU NGÀY (WHAT-IF SIMULATOR) -->
      <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/70 dark:bg-[#1A2422] p-5 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE5E2] dark:border-[#2A3B38] pb-3">
          <div class="flex items-center gap-2.5">
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D3B38] text-[#2DD4BF] dark:bg-[#0D3B38] dark:text-[#2DD4BF]">
              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
            </span>
            <div>
              <h4 class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] uppercase tracking-[0.05em]">Mô phỏng Quỹ đạo & Đặt Mục tiêu Ngày</h4>
              <p class="text-[11px] text-[#52605D] dark:text-[#94A3B8]">Kéo thử nhịp độ học/làm mỗi ngày để xem ngay ngày về đích và độ an toàn kỳ thi</p>
            </div>
          </div>

          <!-- Presets -->
          <div class="flex flex-wrap items-center gap-1 text-[11px]">
            <span class="text-[#52605D] dark:text-[#94A3B8] mr-1 text-[10px] font-semibold">Mức sẵn có:</span>
            ${[30, 45, 60, 75, 90, 120].map(val => `
              <button data-act="sim-preset" data-val="${val}" class="rounded-lg px-2 py-0.5 text-[11px] font-mono font-bold transition border ${val === currentSimPace ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] shadow-sm dark:shadow-none' : 'bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#2DD4BF] hover:text-[#0D3B38] dark:hover:border-[#2DD4BF]/50'}">
                ${val}′
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Slider Bar -->
        <div class="space-y-1.5 pt-1">
          <div class="flex items-center justify-between text-xs">
            <span class="text-[#52605D] dark:text-[#94A3B8] font-medium">Nhịp độ cam kết mỗi ngày:</span>
            <span id="sim-pace-display" class="font-mono font-extrabold text-[#0D3B38] dark:text-[#2DD4BF] text-sm">
              ${sim.pace} phút/ngày (~${(sim.pace / 45).toFixed(1)} task/ngày)
            </span>
          </div>
          <input type="range" id="sim-pace-slider" min="15" max="180" step="5" value="${sim.pace}"
                 class="w-full h-1.5 bg-[#FFFFFF] dark:bg-[#141D1B] rounded-lg appearance-none cursor-pointer accent-[#0D3B38] dark:accent-[#2DD4BF]">
          <div class="flex justify-between text-[10px] font-mono text-[#52605D] dark:text-[#52605D] px-0.5">
            <span>15′ (Tối thiểu)</span>
            <span>60′ (Tiêu chuẩn)</span>
            <span>120′ (Tập trung cao)</span>
            <span>180′ (Nước rút)</span>
          </div>
        </div>

        <!-- Simulation Output Box -->
        <div id="sim-output-box" class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div class="p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] space-y-1 shadow-sm dark:shadow-none">
            <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">Dự phóng Về đích</span>
            <div id="sim-finish-val" class="text-sm font-extrabold font-mono text-[#0D3B38] dark:text-[#F8FAFC]">
              ${sim.finishDateStr}
            </div>
            <div id="sim-diff-badge" class="text-[11px] font-semibold ${sim.diffDays >= 0 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#E55353] dark:text-[#F87171]'}">
              ${sim.diffDays >= 0 ? (sim.diffDays === 0 ? 'Đúng ngày cuối tháng' : 'Sớm ' + sim.diffDays + ' ngày') : 'Cần thêm ' + Math.abs(sim.diffDays) + ' ngày'}
            </div>
          </div>

          <div class="p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] space-y-1 shadow-sm dark:shadow-none">
            <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">An toàn Kỳ thi & Cột mốc</span>
            <div id="sim-exam-val" class="text-xs font-semibold leading-snug ${sim.examSafe ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#E55353] dark:text-[#F87171]'}">
              ${sim.examNote}
            </div>
          </div>

          <div class="p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] space-y-1 shadow-sm dark:shadow-none">
            <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">Độ khả thi Nhịp độ</span>
            <div>
              <span id="sim-feasibility-badge" class="inline-block rounded-md px-2 py-0.5 text-[11px] font-bold border ${sim.feasibilityCls}">
                ${sim.feasibility}
              </span>
            </div>
          </div>
        </div>

        <!-- Action: Set Target -->
        <div class="flex items-center justify-between pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38]">
          <span class="text-[11px] text-[#52605D] dark:text-[#94A3B8]">
            Mục tiêu đang áp dụng: <strong id="sim-current-target-label" class="text-[#0D3B38] dark:text-[#F8FAFC] font-mono">${currentTargetPace} phút/ngày</strong>
          </span>
          <button id="btn-set-daily-target" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm dark:shadow-none ${currentSimPace === currentTargetPace ? 'bg-[#0F766E] text-white dark:bg-[#0D3B38] dark:text-[#2DD4BF] dark:border dark:border-[#2DD4BF]/40' : 'bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817]'}">
            <i data-lucide="${currentSimPace === currentTargetPace ? 'check' : 'target'}" class="w-3.5 h-3.5"></i>
            <span id="btn-set-daily-target-text">${currentSimPace === currentTargetPace ? 'Đang áp dụng mức này' : `Đặt ${currentSimPace}′/ngày làm Mục tiêu`}</span>
          </button>
        </div>
      </div>

      <!-- 3. KẾ HOẠCH TÁC CHIẾN CỤ THỂ 3 NGÀY TỚI -->
      ${plan ? `
        <div class="space-y-3 pt-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D3B38] text-[#2DD4BF] dark:bg-[#141D1B] dark:text-[#2DD4BF]">
                <i data-lucide="calendar-check" class="w-3.5 h-3.5"></i>
              </span>
              <div>
                <h4 class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] uppercase tracking-[0.05em]">Kế hoạch Tác chiến Cụ thể 3 Ngày Tới</h4>
                <p class="text-[11px] text-[#52605D] dark:text-[#94A3B8]">Nhiệm vụ cụ thể từng ngày được AI chọn lọc nhằm gỡ nghẽn và tạo đà về đích</p>
              </div>
            </div>
            <button id="btn-copy-tactical-plan" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-[#FFFFFF] dark:bg-[#1A2422] text-[#0D3B38] dark:text-[#F8FAFC] border border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#2DD4BF] dark:hover:border-[#2DD4BF] transition shadow-sm dark:shadow-none">
              <i data-lucide="clipboard-copy" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i>
              <span>Sao chép Kế hoạch 3 Ngày</span>
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <!-- CỘT 1: HÔM NAY -->
            <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2DD4BF]/35 bg-[#E6F0EC]/70 dark:bg-[#1A2422] p-4 flex flex-col justify-between space-y-3 shadow-sm dark:shadow-none">
              <div class="space-y-2.5">
                <div class="flex items-center justify-between border-b border-[#DCE5E2] dark:border-[#2A3B38] pb-2.5">
                  <span class="text-xs font-bold text-[#0D3B38] dark:text-[#2DD4BF] uppercase tracking-[0.05em] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-[#2DD4BF] dark:bg-[#2DD4BF]"></span> ${esc(plan.today?.dayLabel || 'Hôm nay (Day 1)')}
                  </span>
                  <span class="text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5 rounded-md bg-[#0D3B38] dark:bg-[#0D3B38] text-[#FFFFFF] dark:text-[#2DD4BF] border border-[#0D3B38] dark:border-[#2A3B38]">
                    ${esc(plan.today?.focusTheme || 'Gỡ nghẽn')}
                  </span>
                </div>

                <div class="space-y-2.5">
                  ${(plan.today?.tasks || []).map(t => `
                    <div class="p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] space-y-1.5 shadow-sm dark:shadow-none">
                      <div class="flex items-center justify-between gap-1">
                        <span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] ${t.priority === 'HARD' ? 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30' : (t.priority === 'EASY' ? 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2A3B38]' : 'bg-[#F5F6F2] text-[#52605D] dark:bg-[#1A2422] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38]')}">
                          ${esc(t.priority || 'MEDIUM')} · ${t.estMin || 45}′
                        </span>
                        <span class="text-[10px] text-[#52605D] dark:text-[#94A3B8] truncate max-w-[120px]">${esc(t.goal || '')}</span>
                      </div>
                      <div class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] leading-snug">${esc(t.title)}</div>
                      ${t.reason ? `<div class="text-[11px] text-[#52605D] dark:text-[#94A3B8] leading-tight">👉 ${esc(t.reason)}</div>` : ''}
                      <div class="pt-1 flex justify-end">
                        <button data-act="copy-task-title" data-title="${esc(t.title)}" class="inline-flex items-center gap-1 text-[10px] font-medium text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#2DD4BF] transition">
                          <i data-lucide="copy" class="w-3 h-3"></i> <span>Chép tên</span>
                        </button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>

              ${plan.today?.advice ? `
                <div class="pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38] text-[11px] italic text-[#52605D] dark:text-[#94A3B8]">
                  💡 ${esc(plan.today.advice)}
                </div>
              ` : ''}
            </div>

            <!-- CỘT 2: NGÀY MAI -->
            <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/50 dark:bg-[#1A2422] p-4 flex flex-col justify-between space-y-3 shadow-sm dark:shadow-none">
              <div class="space-y-2.5">
                <div class="flex items-center justify-between border-b border-[#DCE5E2] dark:border-[#2A3B38] pb-2.5">
                  <span class="text-xs font-bold text-[#0D3B38] dark:text-[#2DD4BF] uppercase tracking-[0.05em] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF]"></span> ${esc(plan.tomorrow?.dayLabel || 'Ngày mai (Day 2)')}
                  </span>
                  <span class="text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5 rounded-md bg-[#FFFFFF] dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-[#2A3B38]">
                    ${esc(plan.tomorrow?.focusTheme || 'Giữ nhịp')}
                  </span>
                </div>

                <div class="space-y-2.5">
                  ${(plan.tomorrow?.tasks || []).map(t => `
                    <div class="p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] space-y-1.5 shadow-sm dark:shadow-none">
                      <div class="flex items-center justify-between gap-1">
                        <span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] ${t.priority === 'HARD' ? 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30' : (t.priority === 'EASY' ? 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2A3B38]' : 'bg-[#F5F6F2] text-[#52605D] dark:bg-[#1A2422] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38]')}">
                          ${esc(t.priority || 'MEDIUM')} · ${t.estMin || 45}′
                        </span>
                        <span class="text-[10px] text-[#52605D] dark:text-[#94A3B8] truncate max-w-[120px]">${esc(t.goal || '')}</span>
                      </div>
                      <div class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] leading-snug">${esc(t.title)}</div>
                      ${t.reason ? `<div class="text-[11px] text-[#52605D] dark:text-[#94A3B8] leading-tight">👉 ${esc(t.reason)}</div>` : ''}
                      <div class="pt-1 flex justify-end">
                        <button data-act="copy-task-title" data-title="${esc(t.title)}" class="inline-flex items-center gap-1 text-[10px] font-medium text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#2DD4BF] transition">
                          <i data-lucide="copy" class="w-3 h-3"></i> <span>Chép tên</span>
                        </button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>

              ${plan.tomorrow?.advice ? `
                <div class="pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38] text-[11px] italic text-[#52605D] dark:text-[#94A3B8]">
                  💡 ${esc(plan.tomorrow.advice)}
                </div>
              ` : ''}
            </div>

            <!-- CỘT 3: NGÀY MỐT & TINH GIẢN -->
            <div class="rounded-2xl border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 bg-[#FEF3C7]/45 dark:bg-[#1A2422] p-4 flex flex-col justify-between space-y-3 shadow-sm dark:shadow-none">
              <div class="space-y-2.5">
                <div class="flex items-center justify-between border-b border-[#FBBF24]/35 dark:border-[#2A3B38] pb-2.5">
                  <span class="text-xs font-bold text-[#92400E] dark:text-[#FBBF24] uppercase tracking-[0.05em] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-[#FBBF24] dark:bg-[#FBBF24]"></span> ${esc(plan.nextDays?.dayLabel || 'Ngày mốt (Day 3)')}
                  </span>
                  <span class="text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5 rounded-md bg-[#FEF3C7] dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30">
                    ${esc(plan.nextDays?.focusTheme || 'Bảo toàn năng lượng')}
                  </span>
                </div>

                <div class="space-y-2.5">
                  ${(plan.nextDays?.tasks || []).map(t => `
                    <div class="p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] space-y-1.5 shadow-sm dark:shadow-none">
                      <div class="flex items-center justify-between gap-1">
                        <span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] ${t.priority === 'HARD' ? 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30' : (t.priority === 'EASY' ? 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2A3B38]' : 'bg-[#F5F6F2] text-[#52605D] dark:bg-[#1A2422] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38]')}">
                          ${esc(t.priority || 'MEDIUM')} · ${t.estMin || 45}′
                        </span>
                        <span class="text-[10px] text-[#52605D] dark:text-[#94A3B8] truncate max-w-[120px]">${esc(t.goal || '')}</span>
                      </div>
                      <div class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] leading-snug">${esc(t.title)}</div>
                      ${t.reason ? `<div class="text-[11px] text-[#52605D] dark:text-[#94A3B8] leading-tight">👉 ${esc(t.reason)}</div>` : ''}
                      <div class="pt-1 flex justify-end">
                        <button data-act="copy-task-title" data-title="${esc(t.title)}" class="inline-flex items-center gap-1 text-[10px] font-medium text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#2DD4BF] transition">
                          <i data-lucide="copy" class="w-3 h-3"></i> <span>Chép tên</span>
                        </button>
                      </div>
                    </div>
                  `).join('')}

                  ${plan.nextDays?.postponedAdvice ? `
                    <div class="p-3 rounded-xl bg-[#FEF3C7] dark:bg-[#141D1B] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 text-[#92400E] dark:text-[#FBBF24] text-[11px] space-y-1">
                      <div class="font-bold flex items-center gap-1 text-[#92400E] dark:text-[#FBBF24]">
                        <i data-lucide="pause-circle" class="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24] shrink-0"></i>
                        <span>Việc cần tinh giản / tạm gác:</span>
                      </div>
                      <p class="leading-relaxed">${esc(plan.nextDays.postponedAdvice)}</p>
                    </div>
                  ` : ''}
                </div>
              </div>

              ${plan.nextDays?.advice ? `
                <div class="pt-2 border-t border-[#FBBF24]/35 dark:border-[#2A3B38] text-[11px] italic text-[#92400E] dark:text-[#94A3B8]">
                  💡 ${esc(plan.nextDays.advice)}
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      ` : (res.strategies?.length ? `
        <div class="p-4 rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2DD4BF]/35 text-center text-xs text-[#52605D] dark:text-[#94A3B8] space-y-2">
          <p>Kế hoạch tác chiến 3 ngày đã sẵn sàng nâng cấp.</p>
          <button id="btn-re-analyze-tactical" class="px-3.5 py-1.5 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] text-xs font-bold shadow-sm dark:shadow-none">Phân tích lại ngay</button>
        </div>
      ` : '')}

      <!-- 4. LỜI KHUYÊN ĐỘNG LỰC TỪ CỐ VẤN -->
      ${quote ? `
        <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/70 dark:bg-[#141D1B] p-3.5 text-xs italic text-[#0D3B38] dark:text-[#94A3B8] flex items-center gap-2">
          <i data-lucide="quote" class="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0"></i>
          <span>"${esc(quote)}"</span>
        </div>
      ` : ''}
    `;

    refreshLucideIcons();

    // Event listeners for What-If Simulator:
    const slider = $('#sim-pace-slider');
    const simPaceDisplay = $('#sim-pace-display');
    const simFinishVal = $('#sim-finish-val');
    const simDiffBadge = $('#sim-diff-badge');
    const simExamVal = $('#sim-exam-val');
    const simFeasibilityBadge = $('#sim-feasibility-badge');
    const btnSetTarget = $('#btn-set-daily-target');
    const btnSetTargetText = $('#btn-set-daily-target-text');
    const simCurrentTargetLabel = $('#sim-current-target-label');

    function applySimulationPace(newPace) {
      currentSimPace = newPace;
      if (slider) slider.value = newPace;
      sim = calculateWhatIf(newPace, latestForecastContext);

      if (simPaceDisplay) simPaceDisplay.textContent = `${sim.pace} phút/ngày (~${(sim.pace / 45).toFixed(1)} task/ngày)`;
      if (simFinishVal) simFinishVal.textContent = sim.finishDateStr;
      if (simDiffBadge) {
        simDiffBadge.textContent = sim.diffDays >= 0 ? (sim.diffDays === 0 ? 'Đúng ngày cuối tháng' : `Sớm ${sim.diffDays} ngày`) : `Cần thêm ${Math.abs(sim.diffDays)} ngày`;
        simDiffBadge.className = `text-[11px] font-semibold ${sim.diffDays >= 0 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#E55353] dark:text-[#F87171]'}`;
      }
      if (simExamVal) {
        simExamVal.textContent = sim.examNote;
        simExamVal.className = `text-xs font-semibold leading-snug ${sim.examSafe ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#E55353] dark:text-[#F87171]'}`;
      }
      if (simFeasibilityBadge) {
        simFeasibilityBadge.textContent = sim.feasibility;
        simFeasibilityBadge.className = `inline-block rounded-md px-2 py-0.5 text-[11px] font-bold border ${sim.feasibilityCls}`;
      }

      // Update preset buttons styling
      $$('[data-act="sim-preset"]').forEach(b => {
        const val = Number(b.dataset.val);
        if (val === newPace) {
          b.className = 'rounded-lg px-2 py-0.5 text-[11px] font-mono font-bold transition border bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] shadow-sm dark:shadow-none';
        } else {
          b.className = 'rounded-lg px-2 py-0.5 text-[11px] font-mono font-bold transition border bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#2DD4BF] hover:text-[#0D3B38] dark:hover:border-[#2DD4BF]/50';
        }
      });

      // Update button state
      const targetPace = getDailyTargetPace();
      if (btnSetTarget && btnSetTargetText) {
        if (newPace === targetPace) {
          btnSetTarget.className = 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm dark:shadow-none bg-[#0F766E] text-white dark:bg-[#0D3B38] dark:text-[#2DD4BF] dark:border dark:border-[#2DD4BF]/40';
          btnSetTargetText.textContent = 'Đang áp dụng mức này';
        } else {
          btnSetTarget.className = 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm dark:shadow-none bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817]';
          btnSetTargetText.textContent = `Đặt ${newPace}′/ngày làm Mục tiêu`;
        }
      }
    }

    if (slider) {
      slider.addEventListener('input', e => {
        applySimulationPace(Number(e.target.value));
      });
    }

    $$('[data-act="sim-preset"]').forEach(btn => {
      btn.addEventListener('click', () => {
        applySimulationPace(Number(btn.dataset.val));
      });
    });

    if (btnSetTarget) {
      btnSetTarget.addEventListener('click', () => {
        setDailyTargetPace(currentSimPace);
        if (simCurrentTargetLabel) simCurrentTargetLabel.textContent = `${currentSimPace} phút/ngày`;
        applySimulationPace(currentSimPace);
        showToast(`🎯 Đã lưu mục tiêu ${currentSimPace} phút/ngày làm kim chỉ nam hàng ngày!`);
      });
    }

    // Copy entire 3-Day Plan
    const btnCopyPlan = $('#btn-copy-tactical-plan');
    if (btnCopyPlan && plan) {
      btnCopyPlan.addEventListener('click', () => {
        copyTacticalPlan(plan, latestForecastContext);
      });
    }

    // Copy individual task title
    $$('[data-act="copy-task-title"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const title = btn.dataset.title;
        if (title) {
          navigator.clipboard.writeText(title).then(() => {
            showToast(`📋 Đã chép: "${title}"`);
          });
        }
      });
    });

    // Re-analyze tactical plan fallback
    const btnReAnalyze = $('#btn-re-analyze-tactical');
    if (btnReAnalyze) {
      btnReAnalyze.addEventListener('click', triggerAIAnalysis);
    }
  }

  // --- RENDER BẢNG BÁO CÁO NĂNG SUẤT (DRILL-DOWN ACCORDION) ---
  function renderStatsTable(goalStats) {
    if (!elStatsTableBody) return;

    if (goalStats.length === 0) {
      elStatsTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="py-8 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
            Chưa có mục tiêu hoặc nhiệm vụ nào trong khoảng thời gian đã chọn.
          </td>
        </tr>
      `;
      if (elTableSummaryTag) elTableSummaryTag.textContent = 'Chưa có dữ liệu';
      return;
    }

    let completedGoals = 0;
    elStatsTableBody.innerHTML = goalStats.map(gs => {
      const g = gs.goal;
      const isExpanded = expandedGoalIds.has(g.id);
      if (gs.pct === 100 && gs.totalCount > 0) completedGoals++;

      // Trạng thái mục tiêu
      let statusHtml = '';
      if (gs.pct === 100 && gs.totalCount > 0) {
        statusHtml = `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35"><i data-lucide="check" class="w-3 h-3"></i> Hoàn thành</span>`;
      } else if (gs.actualMin > 0 || gs.doneCount > 0) {
        statusHtml = `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] bg-[#FEF3C7] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30"><i data-lucide="play" class="w-3 h-3 fill-current"></i> Đang học</span>`;
      } else {
        statusHtml = `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-[#94A3B8] dark:text-[#52605D] bg-[#E2E8F0] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38]">Chưa bắt đầu</span>`;
      }

      // Sub-rows for tasks (Drill-down Accordion)
      let tasksSubRowsHtml = '';
      if (isExpanded && gs.tasks && gs.tasks.length > 0) {
        tasksSubRowsHtml = gs.tasks.map(t => {
          const isDone = t.s === 'done';
          const isDoing = t.s === 'doing';
          const tAct = getTaskActualMinInMonth(t, lastEffectiveYM);
          const defaultMin = t.priority === 'HARD' ? 90 : (t.priority === 'EASY' ? 20 : 45);
          const tEst = Number(t.min) || defaultMin;

          let statusIcon = '<i data-lucide="circle" class="w-3.5 h-3.5 text-[#94A3B8] dark:text-[#52605D]"></i>';
          let statusText = '<span class="text-[#94A3B8] dark:text-[#52605D] font-medium">Chờ làm</span>';
          if (isDone) {
            statusIcon = '<i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i>';
            statusText = '<span class="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">Đã xong</span>';
          } else if (isDoing) {
            statusIcon = '<i data-lucide="play" class="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24] fill-current"></i>';
            statusText = '<span class="text-[#B45309] dark:text-[#FBBF24] font-semibold animate-pulse">Đang học</span>';
          }

          let prioBadge = `<span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] bg-[#F5F6F2] text-[#52605D] dark:bg-[#1A2422] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38]">MEDIUM</span>`;
          if (t.priority === 'HARD' || t.priority === 'MUST') prioBadge = `<span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#E55353]/40 dark:border-[#F87171]/30">HARD</span>`;
          if (t.priority === 'EASY' || t.priority === 'BONUS') prioBadge = `<span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2A3B38]">EASY</span>`;

          const dateLabel = t.d
            ? `<span class="font-mono text-[#52605D] dark:text-[#94A3B8] flex items-center gap-1"><i data-lucide="calendar" class="w-3 h-3"></i> ${t.d.slice(5)}</span>`
            : `<span class="text-[#94A3B8] dark:text-[#52605D]">Chưa lên lịch</span>`;

          return `
            <tr class="bg-[#E6F0EC]/45 dark:bg-[#141D1B] border-b border-[#DCE5E2] dark:border-[#2A3B38]/60">
              <td class="py-2.5 px-3 pl-8 text-[#0D3B38] dark:text-[#94A3B8]">
                <div class="flex items-center gap-2">
                  ${statusIcon}
                  <span class="truncate max-w-[280px] font-medium ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'}">${esc(t.title)}</span>
                  ${prioBadge}
                  ${t.isExam ? '<span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.05em] text-[#92400E] dark:text-[#FBBF24] bg-[#FEF3C7] dark:bg-[#FBBF24]/15 border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-1.5 py-0.5 rounded-md"><i data-lucide="award" class="w-2.5 h-2.5"></i> Thi mốc</span>' : ''}
                </div>
              </td>
              <td class="py-2.5 px-3 text-center text-xs">${statusText}</td>
              <td class="py-2.5 px-3 text-center text-xs">${dateLabel}</td>
              <td class="py-2.5 px-3 text-right font-mono text-[#52605D] dark:text-[#94A3B8]">${tEst}m</td>
              <td class="py-2.5 px-3 text-right font-mono font-bold ${tAct > 0 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#94A3B8] dark:text-[#52605D]'}">
                ${tAct > 0 ? `${tAct}m` : '0m'}
              </td>
              <td class="py-2.5 px-3 text-center text-xs">
                ${tAct > 0 ? (isDone ? '<span class="text-[#0F766E] dark:text-[#2DD4BF] font-semibold font-mono">Đã ghi nhận</span>' : '<span class="text-[#B45309] dark:text-[#FBBF24] font-semibold font-mono">Đang tích lũy</span>') : '<span class="text-[#94A3B8] dark:text-[#52605D]">Chưa bấm giờ</span>'}
              </td>
            </tr>
          `;
        }).join('');
      }

      return `
        <tr data-goal-row="${g.id}" class="hover:bg-[#E6F0EC]/50 dark:hover:bg-[#141D1B] transition-colors cursor-pointer border-b border-[#DCE5E2] dark:border-[#2A3B38]">
          <td class="py-3 px-3 font-semibold text-[#0D3B38] dark:text-[#F8FAFC]">
            <div class="flex items-center gap-2.5">
              <i data-lucide="${isExpanded ? 'chevron-down' : 'chevron-right'}" class="w-4 h-4 text-[#52605D] dark:text-[#94A3B8] shrink-0 transition-transform"></i>
              <span class="h-3 w-3 rounded-full shrink-0 shadow-sm dark:shadow-none" style="background-color:${g.c || '#2DD4BF'}"></span>
              <span class="truncate max-w-[240px] font-bold text-[#0D3B38] dark:text-[#F8FAFC]">${esc(g.name)}</span>
              <span class="text-[11px] text-[#52605D] dark:text-[#94A3B8] font-mono">(${gs.totalCount} bước)</span>
            </div>
          </td>
          <td class="py-3 px-3 text-center font-bold font-mono tabular-nums text-[#0D3B38] dark:text-[#F8FAFC]">
            ${gs.doneCount}/${gs.totalCount}
          </td>
          <td class="py-3 px-3 text-center">
            <div class="flex items-center justify-center gap-2 font-mono tabular-nums">
              <span class="font-bold text-xs ${gs.pct === 100 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#52605D] dark:text-[#94A3B8]'}">${gs.pct}%</span>
              <div class="h-1.5 w-14 rounded-full bg-[#E6F0EC] dark:bg-[#141D1B] overflow-hidden hidden sm:block">
                <div class="h-full rounded-full bg-[#2DD4BF] dark:bg-[#2DD4BF] transition-all duration-300" style="width:${gs.pct}%"></div>
              </div>
            </div>
          </td>
          <td class="py-3 px-3 text-right font-mono tabular-nums text-[#52605D] dark:text-[#94A3B8]">
            ${formatMinsToHours(gs.plannedMin)}
          </td>
          <td class="py-3 px-3 text-right font-mono tabular-nums font-extrabold text-[#0D3B38] dark:text-[#F8FAFC]">
            ${formatMinsToHours(gs.actualMin)}
          </td>
          <td class="py-3 px-3 text-center">
            ${statusHtml}
          </td>
        </tr>
        ${tasksSubRowsHtml}
      `;
    }).join('');

    if (elTableSummaryTag) {
      elTableSummaryTag.textContent = `${completedGoals}/${goalStats.length} Mục tiêu hoàn thành`;
    }

    refreshLucideIcons();
  }

  // --- CHUẨN HÓA ĐỊNH DẠNG TRỤC THỜI GIAN (HOURS / MINUTES) ---
  function getTimeAxisConfig(maxMinutes) {
    const max = Math.max(Number(maxMinutes) || 0, 60);
    let step = 60; // 1 giờ mặc định
    if (max <= 90) step = 15;        // 15m, 30m, 45m, 1h, 1h 15m, 1h 30m
    else if (max <= 180) step = 30;   // 30m, 1h, 1h 30m, 2h, 2h 30m, 3h
    else if (max <= 480) step = 60;   // 1h, 2h, 3h, 4h, 5h, 6h, 7h, 8h
    else if (max <= 960) step = 120;  // 2h, 4h, 6h, 8h, 10h, 12h, 14h, 16h
    else if (max <= 1800) step = 240; // 4h, 8h, 12h, 16h, 20h, 24h, 28h, 30h
    else if (max <= 3600) step = 360; // 6h, 12h, 18h, 24h, 30h, 36h...
    else if (max <= 7200) step = 720; // 12h, 24h, 36h...
    else step = 1440;                 // 24h, 48h...

    const suggestedMax = Math.ceil(max / step) * step;
    return { step, suggestedMax };
  }

  function formatCleanTimeTick(val) {
    const num = Number(val) || 0;
    if (num === 0) return '0h';
    if (num % 60 === 0) return `${num / 60}h`;
    const h = Math.floor(num / 60);
    const m = num % 60;
    return h === 0 ? `${m}m` : `${h}h ${m}m`;
  }

  // --- RENDER BIỂU ĐỒ PHỤ: PHÂN BỔ TUẦN HIỆN TẠI VS NHỊP ĐỘ LỊCH SỬ ---
  function renderSubChart(goalStats, tasks, effectiveYM) {
    if (typeof Chart === 'undefined') return;

    const dark = isDarkMode();
    const cp = getChartColors(dark);
    const textColor = cp.tickColor;
    const gridColor = cp.gridColor;
    const ctxSubMetric = document.getElementById('chart-sub-metric');
    if (!ctxSubMetric) return;

    // Update buttons styling (So sánh | Tuần này | TB Lịch sử)
    const activeBtnClass = 'rounded-lg px-2.5 py-1 transition bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 font-bold dark:shadow-none';
    const inactiveBtnClass = 'rounded-lg px-2.5 py-1 transition text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';

    if (elBtnSubchartCompare) elBtnSubchartCompare.className = subchartMode === 'compare' ? activeBtnClass : inactiveBtnClass;
    if (elBtnSubchartFocus) elBtnSubchartFocus.className = subchartMode === 'focus' ? activeBtnClass : inactiveBtnClass;
    if (elBtnSubchartDow) elBtnSubchartDow.className = subchartMode === 'dow' ? activeBtnClass : inactiveBtnClass;

    // Luôn giải phóng biểu đồ trước đó trên canvas để chuyển đổi mượt mà không xung đột
    if (chartSubMetric) {
      try {
        chartSubMetric.destroy();
      } catch (e) {}
      chartSubMetric = null;
    }
    ctxSubMetric.removeAttribute('width');
    ctxSubMetric.removeAttribute('height');
    ctxSubMetric.style.width = '100%';
    ctxSubMetric.style.height = '100%';

    try {
      // 1. Tính toán dải ngày tuần hiện tại (Thứ 2 đến Chủ Nhật)
      const baseNow = new Date();
      const dCopy = new Date(baseNow);
      dCopy.setHours(0, 0, 0, 0);
      const dayOfWeek = dCopy.getDay(); // 0: Sun, 1: Mon ... 6: Sat
      const diffToMon = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
      const mon = new Date(dCopy);
      mon.setDate(dCopy.getDate() + diffToMon);

      const dowNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
      const thisWeekDates = [];
      for (let i = 0; i < 7; i++) {
        const cur = new Date(mon);
        cur.setDate(mon.getDate() + i);
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const dt = String(cur.getDate()).padStart(2, '0');
        thisWeekDates.push(`${y}-${m}-${dt}`);
      }
      const thisWeekMonStr = thisWeekDates[0];

      // 2. Dữ liệu tuần hiện tại (This Week)
      const thisWeekMinutes = [0, 0, 0, 0, 0, 0, 0];
      const thisWeekTasksDone = [0, 0, 0, 0, 0, 0, 0];

      const state = getRoadmapState() || {};
      const allTasksList = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t && t.id !== undefined && t.id !== null);
      const allHabitsList = Array.isArray(state.habits) ? state.habits : [];

      allTasksList.forEach(t => {
        for (let dIdx = 0; dIdx < 7; dIdx++) {
          const dateStr = thisWeekDates[dIdx];
          const act = getTaskActualMinOnDate(t, dateStr);
          if (act > 0) {
            thisWeekMinutes[dIdx] += act;
          }
        }
        if (t.s === 'done' && t.d) {
          const dIdx = thisWeekDates.indexOf(t.d);
          if (dIdx !== -1) {
            thisWeekTasksDone[dIdx]++;
          }
        }
      });

      allHabitsList.forEach(h => {
        if (!h || !h.logs || typeof h.logs !== 'object') return;
        for (let dIdx = 0; dIdx < 7; dIdx++) {
          const dateStr = thisWeekDates[dIdx];
          const log = h.logs[dateStr];
          const act = log ? Math.max(0, Number(log.min) || 0) : 0;
          if (act > 0) {
            thisWeekMinutes[dIdx] += act;
          }
        }
      });

      const totalThisWeekMin = thisWeekMinutes.reduce((a, b) => a + b, 0);
      let thisWeekPeakIdx = 0;
      let thisWeekPeakMin = 0;
      thisWeekMinutes.forEach((m, i) => {
        if (m > thisWeekPeakMin) {
          thisWeekPeakMin = m;
          thisWeekPeakIdx = i;
        }
      });

      // 3. Dữ liệu nhịp độ lịch sử của các tuần đã qua (Historical Baseline)
      const histDowMinutes = [0, 0, 0, 0, 0, 0, 0];
      const histDowTasksDone = [0, 0, 0, 0, 0, 0, 0];
      const pastWeeksSet = new Set();

      allTasksList.forEach(t => {
        if (t.dailyActualMin && typeof t.dailyActualMin === 'object' && Object.keys(t.dailyActualMin).length > 0) {
          Object.entries(t.dailyActualMin).forEach(([dStr, m]) => {
            const act = Number(m) || 0;
            if (act > 0 && dStr < thisWeekMonStr && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
              const dt = new Date(dStr + 'T00:00:00');
              if (!isNaN(dt.getTime())) {
                const dowIdx = (dt.getDay() + 6) % 7; // Mon=0 .. Sun=6
                histDowMinutes[dowIdx] += act;

                const taskMon = new Date(dt);
                const tDay = taskMon.getDay();
                const tDiff = (tDay === 0 ? -6 : 1) - tDay;
                taskMon.setDate(taskMon.getDate() + tDiff);
                const wStr = `${taskMon.getFullYear()}-${String(taskMon.getMonth() + 1).padStart(2, '0')}-${String(taskMon.getDate()).padStart(2, '0')}`;
                pastWeeksSet.add(wStr);
              }
            }
          });
        } else if (t.d && t.d < thisWeekMonStr && /^\d{4}-\d{2}-\d{2}$/.test(t.d)) {
          // Fallback dữ liệu legacy
          const dt = new Date(t.d + 'T00:00:00');
          if (!isNaN(dt.getTime())) {
            const dowIdx = (dt.getDay() + 6) % 7; // Mon=0 .. Sun=6
            const act = Math.max(0, Number(t.actualMin) || 0);
            histDowMinutes[dowIdx] += act;

            const taskMon = new Date(dt);
            const tDay = taskMon.getDay();
            const tDiff = (tDay === 0 ? -6 : 1) - tDay;
            taskMon.setDate(taskMon.getDate() + tDiff);
            const wStr = `${taskMon.getFullYear()}-${String(taskMon.getMonth() + 1).padStart(2, '0')}-${String(taskMon.getDate()).padStart(2, '0')}`;
            pastWeeksSet.add(wStr);
          }
        }
        if (t.s === 'done' && t.d && t.d < thisWeekMonStr && /^\d{4}-\d{2}-\d{2}$/.test(t.d)) {
          const dt = new Date(t.d + 'T00:00:00');
          if (!isNaN(dt.getTime())) {
            const dowIdx = (dt.getDay() + 6) % 7;
            histDowTasksDone[dowIdx]++;
          }
        }
      });

      allHabitsList.forEach(h => {
        if (!h || !h.logs || typeof h.logs !== 'object') return;
        Object.entries(h.logs).forEach(([dStr, log]) => {
          const act = log ? Math.max(0, Number(log.min) || 0) : 0;
          if (act > 0 && dStr < thisWeekMonStr && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
            const dt = new Date(dStr + 'T00:00:00');
            if (!isNaN(dt.getTime())) {
              const dowIdx = (dt.getDay() + 6) % 7;
              histDowMinutes[dowIdx] += act;
              const taskMon = new Date(dt);
              const tDay = taskMon.getDay();
              const tDiff = (tDay === 0 ? -6 : 1) - tDay;
              taskMon.setDate(taskMon.getDate() + tDiff);
              const wStr = `${taskMon.getFullYear()}-${String(taskMon.getMonth() + 1).padStart(2, '0')}-${String(taskMon.getDate()).padStart(2, '0')}`;
              pastWeeksSet.add(wStr);
            }
          }
        });
      });

      const pastWeeksCount = pastWeeksSet.size;
      const histDowAvgMinutes = histDowMinutes.map(m => pastWeeksCount > 0 ? Math.round(m / pastWeeksCount) : m);
      const totalHistAvgMin = pastWeeksCount > 0 ? Math.round(histDowMinutes.reduce((a, b) => a + b, 0) / pastWeeksCount) : 0;
      let histPeakIdx = 0;
      let histPeakMin = 0;
      histDowAvgMinutes.forEach((m, i) => {
        if (m > histPeakMin) {
          histPeakMin = m;
          histPeakIdx = i;
        }
      });

      // 4. Cập nhật 2 khối thông số đặt cạnh nhau (Side-by-side cards)
      if (elSubchartThisWeekTotal) {
        elSubchartThisWeekTotal.textContent = formatMinsToHours(totalThisWeekMin);
      }
      if (elSubchartThisWeekPeak) {
        elSubchartThisWeekPeak.innerHTML = thisWeekPeakMin > 0
          ? `Đỉnh: <b class="text-[#0D3B38] dark:text-[#2DD4BF]">${dowNames[thisWeekPeakIdx]}</b> (${formatMinsToHours(thisWeekPeakMin)}) · ${thisWeekTasksDone[thisWeekPeakIdx]} xong`
          : `Chưa có thời gian tuần này`;
      }

      if (elSubchartHistTotal) {
        elSubchartHistTotal.textContent = pastWeeksCount > 0
          ? `${formatMinsToHours(totalHistAvgMin)}/tuần`
          : (histDowMinutes.reduce((a, b) => a + b, 0) > 0 ? `${formatMinsToHours(histDowMinutes.reduce((a, b) => a + b, 0))}` : '0h 00m');
      }
      if (elSubchartHistPeak) {
        elSubchartHistPeak.innerHTML = (histPeakMin > 0 && pastWeeksCount > 0)
          ? `Đỉnh: <b class="text-[#B45309] dark:text-[#FBBF24]">${dowNames[histPeakIdx]}</b> (~${formatMinsToHours(histPeakMin)}/tuần)`
          : (pastWeeksCount > 0 ? `Đều các ngày` : `Chưa có tuần trước`);
      }

      // 5. Cập nhật chân thẻ so sánh (Subchart Footer)
      if (elSubchartFooterLeft) {
        if (pastWeeksCount > 0 && totalHistAvgMin > 0) {
          const diffPct = Math.round(((totalThisWeekMin - totalHistAvgMin) / totalHistAvgMin) * 100);
          if (diffPct >= 0) {
            elSubchartFooterLeft.innerHTML = `⚡ Hiệu suất tuần này: <b class="text-[#0F766E] dark:text-[#2DD4BF] font-bold">▲ +${diffPct}%</b> so với nhịp độ TB các tuần trước`;
          } else {
            elSubchartFooterLeft.innerHTML = `⚠️ Hiệu suất tuần này: <b class="text-[#B45309] dark:text-[#FBBF24] font-bold">▼ ${Math.abs(diffPct)}%</b> so với nhịp độ TB các tuần trước`;
          }
        } else {
          elSubchartFooterLeft.innerHTML = `📅 Tuần này: <b class="text-[#0D3B38] dark:text-[#2DD4BF] font-bold">${formatMinsToHours(totalThisWeekMin)}</b> · ${thisWeekTasksDone.reduce((a, b) => a + b, 0)} nhiệm vụ xong`;
        }
      }

      if (elSubchartFooterRight) {
        const weekdayThisWeek = thisWeekMinutes.slice(0, 5).reduce((a, b) => a + b, 0);
        const weekendThisWeek = thisWeekMinutes.slice(5).reduce((a, b) => a + b, 0);
        elSubchartFooterRight.innerHTML = `T2-T6: <b>${formatMinsToHours(weekdayThisWeek)}</b> · T7-CN: <b>${formatMinsToHours(weekendThisWeek)}</b>`;
      }

      // 6. Kiểm tra trạng thái trống (Empty state)
      const hasAnyData = totalThisWeekMin > 0 || histDowMinutes.reduce((a, b) => a + b, 0) > 0;
      if (!hasAnyData) {
        if (elSubchartEmptyState) elSubchartEmptyState.classList.remove('hidden');
        ctxSubMetric.style.display = 'none';
        return;
      } else {
        if (elSubchartEmptyState) elSubchartEmptyState.classList.add('hidden');
        ctxSubMetric.style.display = 'block';
      }

      // 7. Khởi tạo cấu hình biểu đồ theo mode
      let chartDatasets = [];
      let chartLegendDisplay = false;

      const maxVal = Math.max(
        Math.max(...thisWeekMinutes),
        Math.max(...histDowAvgMinutes),
        60
      );
      const timeConfig = getTimeAxisConfig(maxVal);

      if (subchartMode === 'compare') {
        // MODE: SO SÁNH SONG SONG (TUẦN HIỆN TẠI VS TRUNG BÌNH LỊCH SỬ)
        if (elSubchartTitle) elSubchartTitle.textContent = 'So sánh Nhịp độ: Tuần này vs TB Lịch sử';
        if (elSubchartDesc) elSubchartDesc.textContent = 'Phân bổ thời gian tuần này (T2 - CN) đặt cạnh xu hướng trung bình các tuần đã qua';
        if (elSubchartIcon) {
          elSubchartIcon.setAttribute('data-lucide', 'bar-chart-2');
          elSubchartIcon.className = 'w-4 h-4 text-[#0D3B38] dark:text-[#2DD4BF]';
        }

        chartLegendDisplay = true;
        chartDatasets = [
          {
            label: 'Tuần này',
            data: thisWeekMinutes,
            backgroundColor: cp.velocityBar,
            borderRadius: 4,
            maxBarThickness: 16
          },
          {
            label: pastWeeksCount > 0 ? `TB ${pastWeeksCount} tuần trước` : 'Lịch sử',
            data: histDowAvgMinutes,
            backgroundColor: dark ? 'rgba(251, 191, 36, 0.78)' : '#FBBF24',
            borderRadius: 4,
            maxBarThickness: 16
          }
        ];
      } else if (subchartMode === 'focus') {
        // MODE: PHÂN BỔ THỜI GIAN TUẦN HIỆN TẠI (THỨ 2 ĐẾN CHỦ NHẬT)
        if (elSubchartTitle) elSubchartTitle.textContent = 'Phân bổ Thời gian Tuần hiện tại';
        if (elSubchartDesc) elSubchartDesc.textContent = `Thứ 2 đến Chủ Nhật (${thisWeekDates[0].slice(5)} - ${thisWeekDates[6].slice(5)}) · Khám phá ngày tập trung cao nhất`;
        if (elSubchartIcon) {
          elSubchartIcon.setAttribute('data-lucide', 'calendar');
          elSubchartIcon.className = 'w-4 h-4 text-[#0D3B38] dark:text-[#2DD4BF]';
        }

        const barColors = thisWeekMinutes.map((m, i) => {
          if (m === 0) return cp.velocityTrack;
          return i === thisWeekPeakIdx ? cp.velocityBar : cp.velocityBarHover;
        });

        chartLegendDisplay = false;
        chartDatasets = [
          {
            label: 'Tuần này',
            data: thisWeekMinutes,
            backgroundColor: barColors,
            borderRadius: 6,
            maxBarThickness: 24
          }
        ];
      } else {
        // MODE: NHỊP ĐỘ THỨ TRONG TUẦN DỰA TRÊN LỊCH SỬ CÁC TUẦN ĐÃ QUA
        if (elSubchartTitle) elSubchartTitle.textContent = 'Nhịp độ Thứ trong Tuần (Lịch sử)';
        if (elSubchartDesc) elSubchartDesc.textContent = pastWeeksCount > 0
          ? `Xu hướng trung bình mỗi thứ dựa trên dữ liệu ${pastWeeksCount} tuần đã qua`
          : `Xu hướng tổng hợp thời gian theo từng thứ trong tuần`;
        if (elSubchartIcon) {
          elSubchartIcon.setAttribute('data-lucide', 'calendar-days');
          elSubchartIcon.className = 'w-4 h-4 text-[#FBBF24] dark:text-[#FBBF24]';
        }

        const barColors = histDowAvgMinutes.map((m, i) => {
          if (m === 0) return cp.velocityTrack;
          return i === histPeakIdx ? cp.gold : (dark ? 'rgba(251, 191, 36, 0.65)' : '#FBBF24');
        });

        chartLegendDisplay = false;
        chartDatasets = [
          {
            label: 'TB Lịch sử',
            data: histDowAvgMinutes,
            backgroundColor: barColors,
            borderRadius: 6,
            maxBarThickness: 24
          }
        ];
      }

      chartSubMetric = new Chart(ctxSubMetric, {
        type: 'bar',
        data: {
          labels: dowNames,
          datasets: chartDatasets
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: chartLegendDisplay,
              position: 'top',
              align: 'end',
              labels: {
                color: textColor,
                boxWidth: 10,
                boxHeight: 10,
                padding: 8,
                font: { family: '"Plus Jakarta Sans", sans-serif', size: 10, weight: '600' }
              }
            },
            tooltip: {
              callbacks: {
                label: ctx => {
                  const val = ctx.raw || 0;
                  const dIdx = ctx.dataIndex;
                  if (subchartMode === 'compare') {
                    if (ctx.datasetIndex === 0) {
                      return ` Tuần này: ${formatMinsToHours(val)} (${val}m) · ${thisWeekTasksDone[dIdx]} task xong`;
                    } else {
                      const totalPast = histDowMinutes[dIdx];
                      return ` TB Lịch sử: ${formatMinsToHours(val)}/thứ (${val}m) · Tổng qua ${pastWeeksCount} tuần: ${formatMinsToHours(totalPast)}`;
                    }
                  } else if (subchartMode === 'focus') {
                    return ` Tuần này: ${formatMinsToHours(val)} (${val}m) · ${thisWeekTasksDone[dIdx]} task xong`;
                  } else {
                    const totalPast = histDowMinutes[dIdx];
                    return ` TB Lịch sử: ${formatMinsToHours(val)}/thứ (${val}m) · Tổng: ${formatMinsToHours(totalPast)} (${histDowTasksDone[dIdx]} task)`;
                  }
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: textColor, font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 } }
            },
            y: {
              beginAtZero: true,
              suggestedMax: timeConfig.suggestedMax,
              grid: { color: gridColor },
              ticks: {
                color: textColor,
                font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 },
                stepSize: timeConfig.step,
                callback: function(val) {
                  return formatCleanTimeTick(val);
                }
              }
            }
          }
        }
      });

    } catch (err) {
      console.error('Error rendering subchart:', err);
    }

    refreshLucideIcons();
  }

  // --- RENDER HỆ THỐNG BIỂU ĐỒ (CHART.JS) ---
  function renderCharts(goalStats, actualByPriority, estByPriority, countByPriority, tasks, effectiveYM) {
    if (typeof Chart === 'undefined') return;

    lastGoalStats = goalStats;
    lastTasks = tasks;
    lastEffectiveYM = effectiveYM;

    const dark = isDarkMode();
    const cp = getChartColors(dark);
    const textColor = cp.tickColor;
    const gridColor = cp.gridColor;

    // --- CHART 1: DAILY VELOCITY ACTIVITY BAR ---
    try {
      const ctx0 = document.getElementById('chart-daily-velocity');
      if (ctx0) {
        if (chartDailyVelocity) {
          try { chartDailyVelocity.destroy(); } catch (e) {}
          chartDailyVelocity = null;
        }

        const now = new Date();
        const [targetYear, targetMonth] = effectiveYM.split('-').map(Number);
        const daysCount = new Date(targetYear, targetMonth, 0).getDate();
        const isCurrentMonth = now.getFullYear() === targetYear && (now.getMonth() + 1) === targetMonth;
        const currentDay = isCurrentMonth ? now.getDate() : daysCount;
        const dailyMinutes = new Array(daysCount).fill(0);

        (tasks || []).forEach(t => {
          for (let dayNum = 1; dayNum <= daysCount; dayNum++) {
            const dateStr = `${effectiveYM}-${String(dayNum).padStart(2, '0')}`;
            const m = getTaskActualMinOnDate(t, dateStr);
            if (m > 0) {
              dailyMinutes[dayNum - 1] += m;
            }
          }
        });

        const globalState = getRoadmapState();
        const allHabitsGlobal = Array.isArray(globalState?.habits) ? globalState.habits : [];
        allHabitsGlobal.forEach(h => {
          if (!h || !h.logs || typeof h.logs !== 'object') return;
          for (let dayNum = 1; dayNum <= daysCount; dayNum++) {
            const dateStr = `${effectiveYM}-${String(dayNum).padStart(2, '0')}`;
            const log = h.logs[dateStr];
            const m = log ? Math.max(0, Number(log.min) || 0) : 0;
            if (m > 0) {
              dailyMinutes[dayNum - 1] += m;
            }
          }
        });

        // Tính streak và metrics chuẩn xác (dùng global cross-month streak)
        const streakSummary = computeGlobalStreakSummary(globalState?.tasks || tasks, globalState?.streakSettings, allHabitsGlobal);
        const streak = streakSummary.currentStreak;
        let activeDaysCount = 0;
        let totalMins = 0;
        let peakMin = 0;

        dailyMinutes.forEach(m => {
          if (m > 0) {
            activeDaysCount++;
            totalMins += m;
            if (m > peakMin) peakMin = m;
          }
        });

        const avgDailyMin = activeDaysCount > 0 ? Math.round(totalMins / activeDaysCount) : 0;

        if (elVelocityStreakBadge) {
          elVelocityStreakBadge.innerHTML = `<i data-lucide="zap" class="w-3.5 h-3.5 text-[#FBBF24] fill-[#FBBF24] dark:text-[#FBBF24] dark:fill-[#FBBF24]"></i> Streak: ${streak} ngày`;
          const top3WinStats = (typeof window !== 'undefined' && window.EdenStore && typeof window.EdenStore.computeTop3StreakSummary === 'function')
            ? window.EdenStore.computeTop3StreakSummary()
            : null;
          const top3Note = top3WinStats && top3WinStats.perfectDaysTotal > 0
            ? ` · Top 3 Toàn Thắng (3/3): ${top3WinStats.perfectDaysTotal} ngày (Chuỗi 3/3: ${top3WinStats.currentWinStreak}d)`
            : '';
          elVelocityStreakBadge.title = `Chuỗi xuyên tháng (Mục tiêu ${streakSummary.dailyGoalMin}p/ngày) · Kỷ lục: ${streakSummary.bestStreak} ngày · Khiên: ${streakSummary.freezesAvailable}/${streakSummary.maxFreezes}${top3Note}`;
        }
        if (elVelocityAvgBadge) {
          elVelocityAvgBadge.textContent = `TB: ${formatMinsToHours(avgDailyMin)}/ngày`;
        }
        if (elVelocityPeakBadge) {
          elVelocityPeakBadge.textContent = `Đỉnh: ${formatMinsToHours(peakMin)}`;
        }

        const dayLabels = Array.from({ length: daysCount }, (_, i) => `${i + 1}`);
        const maxVelocity = Math.max(peakMin, 60);
        const velocityTimeConfig = getTimeAxisConfig(maxVelocity);

        chartDailyVelocity = new Chart(ctx0, {
          type: 'bar',
          data: {
            labels: dayLabels,
            datasets: [{
              label: 'Thời gian tập trung',
              data: dailyMinutes,
              backgroundColor: dailyMinutes.map(m => m > 0 ? cp.velocityBar : cp.velocityTrack),
              hoverBackgroundColor: cp.velocityBarHover,
              borderRadius: 5,
              maxBarThickness: 18
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: items => `Ngày ${items[0].label}/${targetMonth}`,
                  label: ctx => ` Thời gian: ${formatMinsToHours(ctx.raw)} (${ctx.raw}m)`
                }
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: { color: textColor, font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 } }
              },
              y: {
                beginAtZero: true,
                suggestedMax: velocityTimeConfig.suggestedMax,
                grid: { color: gridColor },
                ticks: {
                  color: textColor,
                  font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 },
                  stepSize: velocityTimeConfig.step,
                  callback: function(val) {
                    return formatCleanTimeTick(val);
                  }
                }
              }
            }
          }
        });
      }
    } catch (err) {
      console.error('Error rendering daily velocity chart:', err);
    }

    // --- CHART 1B: ACTIVITY & STREAK HEATMAP (TRONG CÙNG SECTION NHỊP ĐỘ HÀNG NGÀY) ---
    renderVelocityHeatmapSection(effectiveYM);

    // --- CHART 2: QUỸ ĐẠO VỀ ĐÍCH & TIẾN ĐỘ TÍCH LŨY (BURNUP TRAJECTORY) ---
    try {
      const ctxBurnup = document.getElementById('chart-burnup-trajectory');
      if (ctxBurnup) {
        if (chartBurnupTrajectory) {
          try { chartBurnupTrajectory.destroy(); } catch (e) {}
          chartBurnupTrajectory = null;
        }

        const now = new Date();
        const [targetYear, targetMonth] = effectiveYM.split('-').map(Number);
        const daysCount = new Date(targetYear, targetMonth, 0).getDate();
        const isCurrentMonth = now.getFullYear() === targetYear && (now.getMonth() + 1) === targetMonth;
        const currentDay = isCurrentMonth ? now.getDate() : daysCount;

        const dayLabels = Array.from({ length: daysCount }, (_, i) => String(i + 1).padStart(2, '0'));

        const coreGoalStats = (goalStats || []).filter(gs => gs.goal.id !== 'free');
        const goalIds = new Set(coreGoalStats.map(gs => gs.goal.id));
        const goalTasks = (tasks || []).filter(t => t.g && goalIds.has(t.g));
        const goalTotalCount = goalTasks.length;
        const goalDoneCount = goalTasks.filter(t => t.s === 'done').length;
        const allGoalsCompleted = goalTotalCount > 0 && goalDoneCount === goalTotalCount;

        const goalPlannedMin = coreGoalStats.reduce((sum, gs) => sum + gs.plannedMin, 0);
        const targetMin = goalTotalCount > 0 ? Math.max(5, goalPlannedMin) : 120;

        // Plot 100% actual timed minutes per day for goal tasks (never padded with est/t.min)
        const dailyGoalMins = new Array(daysCount + 1).fill(0);
        goalTasks.forEach(t => {
          for (let d = 1; d <= currentDay; d++) {
            const dateStr = `${effectiveYM}-${String(d).padStart(2, '0')}`;
            const m = getTaskActualMinOnDate(t, dateStr);
            if (m > 0) {
              dailyGoalMins[d] += m;
            }
          }
        });

        const idealPace = [];
        const actualCum = [];
        const projectedPace = [];
        let cum = 0;

        for (let d = 1; d <= currentDay; d++) {
          cum += dailyGoalMins[d];
          actualCum.push(Math.round(cum));
        }
        while (actualCum.length < daysCount) {
          actualCum.push(null);
        }

        const activeDayIdx = Math.min(currentDay, daysCount) - 1;
        const actualToday = actualCum[activeDayIdx] || 0;
        const idealToday = Math.round(((activeDayIdx + 1) / daysCount) * targetMin);
        const delta = actualToday - idealToday;
        const savedMin = goalPlannedMin - actualToday;
        const goalDailyVelocity = actualToday / Math.max(1, currentDay);

        for (let d = 1; d <= daysCount; d++) {
          idealPace.push(Math.round((d / daysCount) * targetMin));
          if (allGoalsCompleted || !isCurrentMonth || actualToday <= 0) {
            projectedPace.push(null);
          } else if (d < currentDay) {
            projectedPace.push(null);
          } else if (d === currentDay) {
            projectedPace.push(actualToday);
          } else {
            const daysAfter = d - currentDay;
            projectedPace.push(Math.round(actualToday + daysAfter * goalDailyVelocity));
          }
        }

        const paceTolerance = Math.max(15, Math.min(90, Math.round(targetMin * 0.05)));

        if (elTrajectoryStatusBadge) {
          if (goalTotalCount === 0) {
            elTrajectoryStatusBadge.textContent = 'Chưa có MT';
            elTrajectoryStatusBadge.className = 'text-[11px] font-bold uppercase tracking-[0.05em] text-[#94A3B8] dark:text-[#52605D] bg-[#E2E8F0] dark:bg-[#141D1B] border border-transparent dark:border-[#2A3B38] px-2.5 py-0.5 rounded-lg';
          } else if (allGoalsCompleted) {
            elTrajectoryStatusBadge.innerHTML = '<i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i> Đã về đích (100%)';
            elTrajectoryStatusBadge.className = 'text-[11px] font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2.5 py-0.5 rounded-lg flex items-center gap-1';
          } else if (delta >= paceTolerance) {
            elTrajectoryStatusBadge.innerHTML = '<i data-lucide="trending-up" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i> Vượt tiến độ';
            elTrajectoryStatusBadge.className = 'text-[11px] font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2.5 py-0.5 rounded-lg flex items-center gap-1';
          } else if (delta >= -paceTolerance) {
            elTrajectoryStatusBadge.innerHTML = '<i data-lucide="check" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i> Bám sát kế hoạch';
            elTrajectoryStatusBadge.className = 'text-[11px] font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38]/70 border border-[#DCE5E2] dark:border-[#2A3B38] px-2.5 py-0.5 rounded-lg flex items-center gap-1';
          } else {
            elTrajectoryStatusBadge.innerHTML = '<i data-lucide="alert-triangle" class="w-3.5 h-3.5 text-[#E55353] dark:text-[#F87171]"></i> Chậm tiến độ';
            elTrajectoryStatusBadge.className = 'text-[11px] font-bold uppercase tracking-[0.05em] text-[#B91C1C] dark:text-[#F87171] bg-[#FEE2E2] dark:bg-[#F87171]/15 border border-[#E55353]/40 dark:border-[#F87171]/30 px-2.5 py-0.5 rounded-lg flex items-center gap-1';
          }
        }

        if (elTrajectoryDeltaBadge) {
          if (goalTotalCount === 0) {
            elTrajectoryDeltaBadge.textContent = '--';
            elTrajectoryDeltaBadge.className = 'font-mono text-xs font-semibold text-[#94A3B8] dark:text-[#52605D] bg-[#E2E8F0] dark:bg-[#141D1B] border border-transparent dark:border-[#2A3B38] px-2.5 py-0.5 rounded-lg';
          } else if (allGoalsCompleted) {
            if (actualToday === 0) {
              elTrajectoryDeltaBadge.textContent = 'Chưa ghi nhận giờ bấm';
            } else if (savedMin > 0) {
              elTrajectoryDeltaBadge.textContent = `Tiết kiệm ${formatMinsToHours(savedMin)} so với dự kiến`;
            } else if (savedMin === 0) {
              elTrajectoryDeltaBadge.textContent = '✓ Đúng quỹ giờ dự kiến';
            } else {
              elTrajectoryDeltaBadge.textContent = `Thực tế +${formatMinsToHours(Math.abs(savedMin))} so với dự kiến`;
            }
            elTrajectoryDeltaBadge.className = 'font-mono text-xs font-bold text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] px-2.5 py-0.5 rounded-lg';
          } else if (delta >= 0) {
            elTrajectoryDeltaBadge.textContent = `+${formatMinsToHours(delta)} so với chuẩn`;
            elTrajectoryDeltaBadge.className = 'font-mono text-xs font-bold text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] px-2.5 py-0.5 rounded-lg';
          } else {
            elTrajectoryDeltaBadge.textContent = `-${formatMinsToHours(Math.abs(delta))} so với chuẩn`;
            elTrajectoryDeltaBadge.className = 'font-mono text-xs font-bold text-[#B91C1C] dark:text-[#F87171] bg-[#FEE2E2] dark:bg-[#F87171]/15 px-2.5 py-0.5 rounded-lg';
          }
        }

        if (elTrajectorySummaryText) {
          if (goalTotalCount === 0) {
            elTrajectorySummaryText.textContent = 'Chưa có dữ liệu mục tiêu';
          } else {
            const timePct = targetMin > 0 ? Math.round((actualToday / targetMin) * 100) : 0;
            elTrajectorySummaryText.textContent = `Bấm giờ thật: ${formatMinsToHours(actualToday)} / ${formatMinsToHours(goalPlannedMin)} (${timePct}%) · Xong ${goalDoneCount}/${goalTotalCount} việc`;
          }
        }

        const validProjected = projectedPace.filter(v => typeof v === 'number');
        const maxBurnupVal = Math.max(targetMin, actualToday, ...validProjected, 60);
        const burnupTimeConfig = getTimeAxisConfig(maxBurnupVal);

        chartBurnupTrajectory = new Chart(ctxBurnup, {
          type: 'line',
          data: {
            labels: dayLabels,
            datasets: [
              {
                label: 'Thực tế tích lũy',
                data: actualCum,
                borderColor: cp.primaryLine,
                backgroundColor: cp.primaryFill,
                fill: true,
                tension: 0.25,
                borderWidth: 2.5,
                pointBackgroundColor: cp.velocityBarHover,
                pointBorderColor: cp.primaryLine,
                pointBorderWidth: 1.5,
                pointRadius: (ctx) => (ctx.dataIndex === currentDay - 1 ? 4 : (ctx.raw > 0 ? 1.5 : 0)),
                spanGaps: false
              },
              {
                label: 'Dự phóng xu hướng',
                data: projectedPace,
                borderColor: cp.gold,
                borderDash: [5, 4],
                borderWidth: 2,
                pointRadius: (ctx) => (ctx.dataIndex === daysCount - 1 ? 4 : 0),
                pointBackgroundColor: cp.gold,
                fill: false,
                tension: 0.1,
                spanGaps: false
              },
              {
                label: 'Lộ trình chuẩn lý tưởng',
                data: idealPace,
                borderColor: cp.targetLine,
                borderDash: [3, 3],
                borderWidth: 1.5,
                pointRadius: 0,
                fill: false,
                tension: 0
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
              padding: { top: 8, right: 8, bottom: 4, left: 4 }
            },
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: items => `Ngày ${items[0].label}/${targetMonth}`,
                  label: ctx => {
                    if (ctx.raw === null || ctx.raw === undefined) return null;
                    return ` ${ctx.dataset.label}: ${formatMinsToHours(ctx.raw)} (${ctx.raw}m)`;
                  }
                }
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: { color: textColor, font: { family: '"Plus Jakarta Sans", sans-serif', size: 10 } }
              },
              y: {
                beginAtZero: true,
                suggestedMax: burnupTimeConfig.suggestedMax,
                grid: { color: gridColor },
                ticks: {
                  color: textColor,
                  font: { family: '"Plus Jakarta Sans", sans-serif', size: 10, weight: '500' },
                  stepSize: burnupTimeConfig.step,
                  padding: 6,
                  callback: function(val) {
                    return formatCleanTimeTick(val);
                  }
                }
              }
            }
          }
        });
      }
    } catch (err) {
      console.error('Error rendering burnup trajectory chart:', err);
    }

    // --- CHART 3: CHIỀU SÂU TẬP TRUNG (DEEP WORK) & NHỊP ĐIỆU TUẦN ---
    renderSubChart(goalStats, tasks, effectiveYM);
  }

  // --- ACTIVITY & STREAK HEATMAP ENGINE (NHỊP ĐỘ TẬP TRUNG HÀNG NGÀY) ---
  function formatIsoLocal(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getEffectiveTodayLocal(stateOverride = null) {
    const srcState = stateOverride || getRoadmapState() || {};
    const rawCut = Number(srcState && srcState.streakSettings && srcState.streakSettings.dayCutoffHour);
    const cutoff = Number.isFinite(rawCut) ? Math.max(0, Math.min(6, Math.round(rawCut))) : 0;
    const dt = new Date();
    if (cutoff > 0) {
      dt.setHours(dt.getHours() - cutoff);
    }
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  }

  function formatDisplayDateVi(dateIso) {
    const parts = (dateIso || '').split('-').map(Number);
    if (parts.length !== 3) return dateIso;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const dowNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return `${dowNames[d.getDay()]}, ${String(parts[2]).padStart(2, '0')}/${String(parts[1]).padStart(2, '0')}/${parts[0]}`;
  }

  function applyVelocityViewMode(mode) {
    if (mode && ['both', 'bar', 'heatmap'].includes(mode)) {
      velocityViewMode = mode;
      try {
        localStorage.setItem(VELOCITY_VIEW_MODE_STORAGE, velocityViewMode);
      } catch (e) {}
    }

    const activeCls = 'rounded-lg px-2 py-1 transition bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 font-bold';
    const inactiveCls = 'rounded-lg px-2 py-1 transition text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';

    if (elBtnVelModeBoth) elBtnVelModeBoth.className = velocityViewMode === 'both' ? activeCls : inactiveCls;
    if (elBtnVelModeBar) elBtnVelModeBar.className = velocityViewMode === 'bar' ? activeCls : inactiveCls;
    if (elBtnVelModeHeatmap) elBtnVelModeHeatmap.className = velocityViewMode === 'heatmap' ? activeCls : inactiveCls;

    if (elVelocityBarWrap) {
      elVelocityBarWrap.classList.toggle('hidden', velocityViewMode === 'heatmap');
    }
    if (elVelocityHeatmapWrap) {
      elVelocityHeatmapWrap.classList.toggle('hidden', velocityViewMode === 'bar');
      if (velocityViewMode === 'heatmap') {
        elVelocityHeatmapWrap.classList.remove('pt-4', 'border-t', 'border-[#DCE5E2]', 'dark:border-[#2A3B38]');
      } else {
        elVelocityHeatmapWrap.classList.add('pt-4', 'border-t', 'border-[#DCE5E2]', 'dark:border-[#2A3B38]');
      }
    }

    if (velocityViewMode !== 'heatmap' && chartDailyVelocity && typeof chartDailyVelocity.resize === 'function') {
      requestAnimationFrame(() => {
        try { chartDailyVelocity.resize(); } catch (e) {}
      });
    }
  }

  function applyHeatmapRangeButtons(targetYear) {
    const activeCls = 'rounded-md px-2 py-0.5 transition bg-[#FFFFFF] text-[#0D3B38] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] font-bold';
    const inactiveCls = 'rounded-md px-2 py-0.5 transition text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';
    if (elBtnHmRange6m) elBtnHmRange6m.className = heatmapRange === '6m' ? activeCls : inactiveCls;
    if (elBtnHmRange12m) elBtnHmRange12m.className = heatmapRange === '12m' ? activeCls : inactiveCls;
    if (elBtnHmRangeYear) {
      elBtnHmRangeYear.textContent = `Năm ${targetYear}`;
      elBtnHmRangeYear.className = heatmapRange === 'year' ? activeCls : inactiveCls;
    }
  }

  function buildDailyActivityIndex(allTasks, allGoals, allHabits = []) {
    const goalMap = new Map();
    (allGoals || []).forEach(g => {
      if (g && g.id) goalMap.set(g.id, g);
    });

    const minsByDate = {};
    const tasksByDate = {};

    const addEntry = (dateIso, task, mins) => {
      if (!dateIso || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || mins <= 0) return;
      minsByDate[dateIso] = (minsByDate[dateIso] || 0) + mins;
      if (!tasksByDate[dateIso]) tasksByDate[dateIso] = [];
      const goal = task.g ? goalMap.get(task.g) : null;
      tasksByDate[dateIso].push({
        id: task.id,
        title: task.title || 'Nhiệm vụ không tên',
        mins,
        priority: task.priority || 'MEDIUM',
        goalName: goal ? goal.name : 'Việc tự do',
        goalColor: goal && goal.c ? goal.c : '#52605D'
      });
    };

    (allTasks || []).forEach(t => {
      if (!t) return;
      if (t.dailyActualMin && typeof t.dailyActualMin === 'object' && Object.keys(t.dailyActualMin).length > 0) {
        Object.entries(t.dailyActualMin).forEach(([dStr, val]) => {
          const m = Math.max(0, Number(val) || 0);
          if (m > 0) addEntry(dStr, t, m);
        });
      } else if (t.d && /^\d{4}-\d{2}-\d{2}$/.test(t.d)) {
        const m = Math.max(0, Number(t.actualMin) || 0);
        if (m > 0) addEntry(t.d, t, m);
      }
    });

    (allHabits || []).forEach(h => {
      if (!h || !h.logs || typeof h.logs !== 'object') return;
      Object.entries(h.logs).forEach(([dStr, log]) => {
        if (!log || typeof log !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return;
        const m = Math.max(0, Number(log.min) || 0);
        if (m > 0) {
          minsByDate[dStr] = (minsByDate[dStr] || 0) + m;
          if (!tasksByDate[dStr]) tasksByDate[dStr] = [];
          tasksByDate[dStr].push({
            id: `habit:${h.id}`,
            title: `🔄 ${h.title || 'Thói quen'}`,
            mins: m,
            priority: 'MEDIUM',
            goalName: 'Thói quen Hằng ngày',
            goalColor: h.color || '#10b981'
          });
        }
      });
    });

    Object.values(tasksByDate).forEach(list => list.sort((a, b) => b.mins - a.mins));
    return { minsByDate, tasksByDate };
  }

  function getHeatmapCellLevelClass(mins, status, isFuture) {
    if (isFuture) return 'hm-l0 hm-future';
    if (status === 'frozen') return 'hm-frozen';
    if (mins <= 0 && status === 'rest') return 'hm-rest';
    if (mins <= 0) return 'hm-l0';
    if (mins < 30) return 'hm-l1';
    if (mins < 60) return 'hm-l2';
    if (mins < 120) return 'hm-l3';
    return 'hm-l4';
  }

  function describeHeatmapDayStatus(entry) {
    if (!entry) return '';
    if (entry.isFuture) return 'Chưa tới';
    if (entry.status === 'kept') {
      return `Đạt mục tiêu chuỗi (${entry.mins}/${entry.goalMin}p)`;
    }
    if (entry.status === 'frozen') {
      return `Đã dùng Khiên giữ chuỗi (mục tiêu ${entry.goalMin}p)`;
    }
    if (entry.status === 'rest') {
      return entry.mins > 0
        ? `Ngày nghỉ cố định · Đã học ${entry.mins}p`
        : 'Ngày nghỉ cố định';
    }
    if (entry.mins > 0) {
      return `Chưa đủ ngưỡng (${entry.mins}/${entry.goalMin}p)`;
    }
    return `Chưa ghi nhận (mục tiêu ${entry.goalMin}p)`;
  }

  function hideHeatmapTooltip() {
    if (elHeatmapTooltip) {
      elHeatmapTooltip.classList.add('hidden');
    }
  }

  function showHeatmapTooltip(cellEl) {
    if (!elHeatmapTooltip || !cellEl) return;
    const dateIso = cellEl.dataset.hmDate;
    const entry = dateIso ? heatmapLookupMap[dateIso] : null;
    if (!entry || entry.isFuture) {
      hideHeatmapTooltip();
      return;
    }

    const statusText = describeHeatmapDayStatus(entry);
    let statusBadgeCls = 'text-[#94A3B8]';
    let statusIcon = '·';
    if (entry.status === 'kept') {
      statusBadgeCls = 'text-[#2DD4BF] font-semibold';
      statusIcon = '🔥';
    } else if (entry.status === 'frozen') {
      statusBadgeCls = 'text-[#2DD4BF] font-semibold';
      statusIcon = '🛡️';
    } else if (entry.status === 'rest') {
      statusBadgeCls = 'text-[#FBBF24] font-semibold';
      statusIcon = '☕';
    } else if (entry.mins > 0) {
      statusBadgeCls = 'text-[#FBBF24] font-semibold';
      statusIcon = '⏳';
    }

    const previewTasks = (entry.tasks || []).slice(0, 2);
    const extraCount = Math.max(0, (entry.tasks || []).length - previewTasks.length);
    const top3Html = entry.top3 && entry.top3.totalCount > 0
      ? `<div class="mt-0.5 text-[10px] font-semibold ${entry.top3.isWin ? 'text-[#FBBF24]' : 'text-[#E6F0EC]'}">${entry.top3.isWin ? '🏆 Top 3: 3/3 Toàn thắng' : `🎯 Top 3: ${entry.top3.doneCount}/${entry.top3.totalCount}`}</div>`
      : '';
    const tasksPreviewHtml = previewTasks.length > 0
      ? `<div class="mt-1.5 pt-1.5 border-t border-white/15 space-y-0.5 text-[10px] text-[#E6F0EC]/90">
           ${previewTasks.map(t => `<div class="flex items-center justify-between gap-2"><span class="truncate">• ${esc(t.title)}</span><span class="font-mono shrink-0 text-[#2DD4BF]">${t.mins}p</span></div>`).join('')}
           ${extraCount > 0 ? `<div class="text-[#94A3B8]">+${extraCount} việc khác (bấm để xem)</div>` : ''}
         </div>`
      : '';

    elHeatmapTooltip.innerHTML = `
      <div class="flex items-center justify-between gap-2 font-bold text-[#F8FAFC]">
        <span>${formatDisplayDateVi(entry.dateIso)}</span>
        ${entry.isToday ? '<span class="rounded bg-[#FBBF24] px-1 py-0.5 text-[9px] font-bold uppercase text-[#121817]">Hôm nay</span>' : ''}
      </div>
      <div class="mt-0.5 font-mono text-xs font-bold text-[#2DD4BF]">
        ${entry.mins > 0 ? `${formatMinsToHours(entry.mins)} (${entry.mins} phút)` : '0 phút'}
      </div>
      <div class="mt-0.5 text-[10px] ${statusBadgeCls}">
        ${statusIcon} ${statusText}
      </div>
      ${top3Html}
      ${tasksPreviewHtml}
    `;

    elHeatmapTooltip.classList.remove('hidden');
    const rect = cellEl.getBoundingClientRect();
    const tipRect = elHeatmapTooltip.getBoundingClientRect();
    let left = rect.left + (rect.width / 2) - (tipRect.width / 2);
    let top = rect.top - tipRect.height - 8;

    left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
    if (top < 8) {
      top = rect.bottom + 8;
    }

    elHeatmapTooltip.style.left = `${Math.round(left)}px`;
    elHeatmapTooltip.style.top = `${Math.round(top)}px`;
  }

  function renderHeatmapDayDetail() {
    if (!elHeatmapDayDetail) return;
    const entry = selectedHeatmapDate ? heatmapLookupMap[selectedHeatmapDate] : null;
    if (!entry || entry.isFuture) {
      elHeatmapDayDetail.classList.add('hidden');
      elHeatmapDayDetail.innerHTML = '';
      return;
    }

    const statusText = describeHeatmapDayStatus(entry);
    const tasksHtml = (entry.tasks && entry.tasks.length > 0)
      ? `<div class="grid gap-1.5 sm:grid-cols-2">
           ${entry.tasks.map(t => `
             <div class="flex items-center justify-between gap-2 rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] px-2.5 py-1.5 text-xs">
               <div class="flex items-center gap-2 min-w-0">
                 <span class="w-2 h-2 rounded-full shrink-0" style="background-color: ${esc(t.goalColor)};"></span>
                 <div class="min-w-0">
                   <p class="font-semibold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(t.title)}</p>
                   <p class="text-[10px] text-[#52605D] dark:text-[#94A3B8] truncate">${esc(t.goalName)}</p>
                 </div>
               </div>
               <span class="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] shrink-0">${formatMinsToHours(t.mins)}</span>
             </div>
           `).join('')}
         </div>`
      : `<p class="text-[11px] text-[#52605D] dark:text-[#94A3B8]">Không có phiên bấm giờ nào được ghi nhận trong ngày này.</p>`;

    elHeatmapDayDetail.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC]">${formatDisplayDateVi(entry.dateIso)}</span>
          <span class="rounded-md bg-[#FFFFFF] dark:bg-[#1A2422] border border-[#DCE5E2] dark:border-[#2A3B38] px-2 py-0.5 text-[11px] font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF]">
            ${formatMinsToHours(entry.mins)}
          </span>
          <span class="text-[11px] font-medium text-[#52605D] dark:text-[#94A3B8]">${statusText}</span>
        </div>
        <button type="button" data-hm-close-detail="1" class="rounded-lg p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#FFFFFF] dark:hover:bg-[#1A2422] transition" title="Đóng chi tiết ngày">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>
      ${tasksHtml}
    `;
    elHeatmapDayDetail.classList.remove('hidden');
    refreshLucideIcons();
  }

  function shiftYearMonth(ymStr, deltaMonths) {
    const parts = (ymStr || '').split('-').map(Number);
    if (parts.length !== 2 || !parts[0] || !parts[1]) return ymStr;
    const d = new Date(parts[0], parts[1] - 1 + deltaMonths, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function buildHeatmapMonthList(baseYM, rangeMode, targetYear) {
    if (rangeMode === 'year') {
      return Array.from({ length: 12 }, (_, idx) => `${targetYear}-${String(idx + 1).padStart(2, '0')}`);
    }
    const count = rangeMode === '6m' ? 6 : 12;
    const list = [];
    for (let i = count - 1; i >= 0; i--) {
      list.push(shiftYearMonth(baseYM, -i));
    }
    return list;
  }

  function buildHeatmapMonthWeeks(ymStr, ctx, nextLookup) {
    const [year, month] = ymStr.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const startOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const numCols = Math.ceil((startOffset + daysInMonth) / 7);

    const weekCols = [];
    let activeDays = 0;
    let totalMin = 0;

    for (let w = 0; w < numCols; w++) {
      const cells = [];
      for (let r = 0; r < 7; r++) {
        const dayNum = w * 7 + r - startOffset + 1;
        if (dayNum < 1 || dayNum > daysInMonth) {
          cells.push(null);
          continue;
        }

        const d = new Date(year, month - 1, dayNum);
        const dIso = formatIsoLocal(d);
        const isFuture = dIso > ctx.todayIso;
        const mins = isFuture ? 0 : (ctx.minsByDate[dIso] || 0);
        const dow = d.getDay();
        const goalMin = ctx.resolveGoalSafe(dIso);

        let status = ctx.dayStatusByDate[dIso];
        if (!status) {
          if (isFuture) status = 'future';
          else if (ctx.restDays.includes(dow)) status = 'rest';
          else status = mins >= goalMin ? 'kept' : (mins > 0 ? 'partial' : 'empty');
        }

        if (!isFuture && mins > 0) {
          activeDays++;
          totalMin += mins;
        }

        const rawTop3Ids = (ctx.dailyTop3ByDate && Array.isArray(ctx.dailyTop3ByDate[dIso])) ? ctx.dailyTop3ByDate[dIso] : null;
        const top3DayRec = rawTop3Ids
          ? (() => {
              const items = rawTop3Ids.map(id => ctx.top3TaskMap.get(Number(id))).filter(Boolean);
              const done = items.filter(tk => tk.s === 'done').length;
              return items.length > 0 ? { totalCount: items.length, doneCount: done, isWin: items.length === 3 && done === 3 } : null;
            })()
          : null;

        const entry = {
          dateIso: dIso,
          mins,
          goalMin,
          status,
          isToday: dIso === ctx.todayIso,
          isFuture,
          isSelected: selectedHeatmapDate === dIso,
          tasks: isFuture ? [] : (ctx.tasksByDate[dIso] || []),
          top3: isFuture ? null : top3DayRec
        };
        nextLookup[dIso] = entry;
        cells.push(entry);
      }
      weekCols.push(cells);
    }

    return { ym: ymStr, year, month, daysInMonth, weekCols, activeDays, totalMin };
  }

  function renderVelocityHeatmapSection(effectiveYM) {
    if (!elHeatmapGridWrap) return;

    const state = getRoadmapState() || {};
    const allTasks = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t && t.id !== undefined && t.id !== null);
    const allGoals = Array.isArray(state.goals) ? state.goals : [];
    const allHabits = Array.isArray(state.habits) ? state.habits : [];
    const streakSettings = state.streakSettings || {};

    const today = getEffectiveTodayLocal(state);
    const todayIso = formatIsoLocal(today);
    const todayYM = todayIso.slice(0, 7);
    const targetYear = effectiveYM ? Number(effectiveYM.slice(0, 4)) : today.getFullYear();

    applyHeatmapRangeButtons(targetYear);
    applyVelocityViewMode(velocityViewMode);

    const { minsByDate, tasksByDate } = buildDailyActivityIndex(allTasks, allGoals, allHabits);
    const streakSummary = computeGlobalStreakSummary(allTasks, streakSettings, allHabits);
    const dayStatusByDate = streakSummary.dayStatusByDate || {};
    const dayGoalByDate = streakSummary.dayGoalByDate || {};
    const restDays = Array.isArray(streakSummary.restDays) ? streakSummary.restDays : [];

    const resolveGoalSafe = dIso => {
      if (dayGoalByDate[dIso]) return dayGoalByDate[dIso];
      if (typeof window !== 'undefined' && window.EdenStore && typeof window.EdenStore.getStreakGoalForDate === 'function') {
        return window.EdenStore.getStreakGoalForDate(dIso, streakSettings);
      }
      return streakSummary.dailyGoalMin || 15;
    };

    const top3TaskMap = new Map(allTasks.map(tk => [Number(tk.id), tk]));
    const ctx = {
      todayIso,
      minsByDate,
      tasksByDate,
      dayStatusByDate,
      resolveGoalSafe,
      restDays,
      top3TaskMap,
      dailyTop3ByDate: state.dailyTop3ByDate || null
    };

    const nextLookup = {};
    const monthList = buildHeatmapMonthList(todayYM, heatmapRange, targetYear);
    const monthBlocks = monthList.map(ym => buildHeatmapMonthWeeks(ym, ctx, nextLookup));
    heatmapLookupMap = nextLookup;

    const activeDaysInRange = monthBlocks.reduce((sum, blk) => sum + blk.activeDays, 0);
    const totalMinInRange = monthBlocks.reduce((sum, blk) => sum + blk.totalMin, 0);

    if (elHeatmapSummaryText) {
      elHeatmapSummaryText.textContent = `${activeDaysInRange} ngày có học · ${formatMinsToHours(totalMinInRange)} · Kỷ lục: ${streakSummary.bestStreak} ngày`;
    }

    const isSixMonths = heatmapRange === '6m';
    const cellSizeCls = isSixMonths ? 'w-[15px] h-[15px]' : 'w-3 h-3';
    const dowHeightCls = isSixMonths ? 'h-[15px] leading-[15px]' : 'h-3 leading-3';
    const colGapCls = isSixMonths ? 'gap-[3px]' : 'gap-[2px]';
    const monthGapCls = isSixMonths ? 'gap-2.5' : 'gap-1.5';
    const spansYears = monthBlocks.length > 1 && monthBlocks[0].year !== monthBlocks[monthBlocks.length - 1].year;

    const monthsHtml = monthBlocks.map((blk, blkIdx) => {
      const monthLabel = (spansYears && (blkIdx === 0 || blk.month === 1))
        ? `Th${blk.month}/${String(blk.year).slice(2)}`
        : `Th${blk.month}`;

      const weekColsHtml = blk.weekCols.map(cells => {
        const cellsHtml = cells.map(entry => {
          if (!entry) {
            return `<div class="${cellSizeCls}"></div>`;
          }
          const levelCls = getHeatmapCellLevelClass(entry.mins, entry.status, entry.isFuture);
          const interactiveCls = entry.isFuture ? '' : 'hm-cell-interactive';
          let ringCls = '';
          if (entry.isSelected) {
            ringCls = 'ring-2 ring-[#0D3B38] dark:ring-[#F8FAFC] ring-offset-1 ring-offset-[#FFFFFF] dark:ring-offset-[#1A2422]';
          } else if (entry.isToday) {
            ringCls = 'ring-2 ring-[#FBBF24] ring-offset-1 ring-offset-[#FFFFFF] dark:ring-offset-[#1A2422]';
          }
          return `<button type="button" data-hm-date="${entry.dateIso}" class="${cellSizeCls} rounded-[3px] hm-cell ${levelCls} ${interactiveCls} ${ringCls} focus:outline-none"></button>`;
        }).join('');
        return `<div class="flex flex-col ${colGapCls}">${cellsHtml}</div>`;
      }).join('');

      return `
        <div data-hm-month-group="${blk.ym}" class="flex flex-col ${colGapCls} shrink-0">
          <div class="h-3.5 text-[10px] font-mono leading-none text-[#52605D] dark:text-[#94A3B8] whitespace-nowrap">${monthLabel}</div>
          <div class="flex ${colGapCls}">
            ${weekColsHtml}
          </div>
        </div>
      `;
    }).join('');

    elHeatmapGridWrap.innerHTML = `
      <div class="flex items-start ${monthGapCls}">
        <div class="flex flex-col ${colGapCls} pr-1 text-[9px] font-mono text-[#52605D] dark:text-[#94A3B8] shrink-0">
          <div class="h-3.5"></div>
          <div class="${dowHeightCls}">T2</div>
          <div class="${dowHeightCls}"></div>
          <div class="${dowHeightCls}">T4</div>
          <div class="${dowHeightCls}"></div>
          <div class="${dowHeightCls}">T6</div>
          <div class="${dowHeightCls}"></div>
          <div class="${dowHeightCls}">CN</div>
        </div>
        ${monthsHtml}
      </div>
    `;

    hideHeatmapTooltip();
    if (!heatmapLookupMap[selectedHeatmapDate]) selectedHeatmapDate = null;
    renderHeatmapDayDetail();
  }

  // --- COPY MARKDOWN SUMMARY ---
  function copyMarkdownSummary() {
    const state = getRoadmapState();
    if (!state) return;

    const filterVal = elMonthFilter ? elMonthFilter.value : 'current';
    const now = new Date();
    const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const ym = filterVal === 'current' ? currentYM : filterVal;

    let md = `# 📊 Báo cáo Hiệu suất Vườn Eden - ${ym}\n\n`;
    md += `* **Thời gian tập trung:** ${elKpiActualTime ? elKpiActualTime.textContent : '0h 00m'} (Kế hoạch: ${elKpiPlannedTime ? elKpiPlannedTime.textContent : '0h 00m'})\n`;
    md += `* **Nhiệm vụ hoàn thành:** ${elKpiTasksDone ? elKpiTasksDone.textContent : '0/0'} (${elKpiTasksPct ? elKpiTasksPct.textContent : '0%'})\n`;
    md += `* **Nhiệm vụ khó (HARD):** ${elKpiMustCount ? elKpiMustCount.textContent : '0/0'} (${elKpiMustPct ? elKpiMustPct.textContent : '0%'})\n`;
    md += `* **Cột mốc & Kỳ thi:** ${elKpiMilestonesDone ? elKpiMilestonesDone.textContent : '0/0'}\n`;
    md += `* **Dự báo Ngày về đích:** ${elFcCompletionDate ? elFcCompletionDate.textContent : '--'} (${elFcDiffDaysBadge ? elFcDiffDaysBadge.textContent : '--'})\n`;
    const cultStore = getCultivationStoreRef();
    if (cultStore) {
      const c = cultStore.getCultivationSummary();
      md += `* **Tu luyện & Cảnh giới:** ${c.realm.name} · ${c.subStageLabel} (${c.totalXp.toLocaleString('vi-VN')} Tu Vi · ${c.monthlyTrial.currentRank.fullName})\n`;
    }
    if (Array.isArray(state.habits) && state.habits.length > 0) {
      const todayIso = formatIsoLocal(getEffectiveTodayLocal(state));
      const doneToday = state.habits.filter(h => h && h.logs && h.logs[todayIso] && h.logs[todayIso].done).length;
      md += `* **Thói quen hằng ngày:** ${doneToday}/${state.habits.length} xong hôm nay\n`;
    }
    if (typeof window !== 'undefined' && window.EdenStore && typeof window.EdenStore.computeTop3StreakSummary === 'function') {
      const t3w = window.EdenStore.computeTop3StreakSummary();
      if (t3w.todayTotalCount > 0 || t3w.perfectDaysTotal > 0) {
        md += `* **Top 3 Việc Quan Trọng Nhất:** ${t3w.todayDoneCount}/${t3w.todayTotalCount}/3 hôm nay · Toàn thắng 3/3: ${t3w.perfectDaysTotal} ngày (Chuỗi 3/3: ${t3w.currentWinStreak} ngày)\n`;
      }
    }
    md += `\n`;

    md += `## Chi tiết theo Mục tiêu:\n`;
    (state.goals || []).forEach(g => {
      const gTasks = (state.tasks || []).filter(t => t.g === g.id);
      const done = gTasks.filter(t => t.s === 'done').length;
      const pct = gTasks.length ? Math.round((done / gTasks.length) * 100) : 0;
      let actual = 0;
      let planned = 0;
      gTasks.forEach(t => {
        const defaultMin = t.priority === 'HARD' ? 90 : (t.priority === 'EASY' ? 20 : 45);
        actual += getTaskActualMinInMonth(t, ym);
        planned += Number(t.min) || defaultMin;
      });
      md += `- **${g.name}**: ${done}/${gTasks.length} bước (${pct}%) | Thực tế: ${formatMinsToHours(actual)} / Kế hoạch: ${formatMinsToHours(planned)}\n`;
    });

    navigator.clipboard.writeText(md).then(() => {
      showToast('Đã sao chép báo cáo Markdown vào Clipboard!');
    }).catch(() => {
      showToast('Không thể sao chép!', '⚠️');
    });
  }

  // --- EVENT LISTENERS ---
  function bindEvents() {
    if (elMonthFilter) elMonthFilter.addEventListener('change', renderDashboard);
    if (elBtnRefresh) elBtnRefresh.addEventListener('click', () => {
      renderDashboard();
      showToast('Đã làm mới dữ liệu!');
    });
    if (elThemeToggle && !isEmbeddedSPA()) elThemeToggle.addEventListener('click', toggleTheme);
    if (elBtnCopyMd) elBtnCopyMd.addEventListener('click', copyMarkdownSummary);

    const elCultBtBox = $('#stats-cult-breakthrough-box');
    if (elCultBtBox) {
      elCultBtBox.addEventListener('click', e => {
        const target = e.target;
        const ascendBtn = target && ((typeof target.closest === 'function' && target.closest('[data-act="stats-ascend-cultivation"]')) || (typeof target.getAttribute === 'function' && target.getAttribute('data-act') === 'stats-ascend-cultivation' ? target : null));
        if (!ascendBtn) return;
        const cultStore = getCultivationStoreRef();
        if (!cultStore || typeof cultStore.ascendCultivationRealm !== 'function') return;
        const res = cultStore.ascendCultivationRealm();
        if (res && res.success) {
          const verb = res.summary.realm.id === 'chan_tien' ? 'Phi Thăng' : 'Độ Kiếp';
          showToast(`✨ Chúc mừng Đạo hữu ${verb} thành công lên ${res.summary.realm.name} · ${res.summary.subStageLabel}!`);
          renderDashboard();
        }
      });
    }

    // Toggle Accordion Click on Table Row
    if (elStatsTableBody) {
      elStatsTableBody.addEventListener('click', e => {
        const row = e.target.closest('[data-goal-row]');
        if (row) {
          const goalId = row.dataset.goalRow;
          if (expandedGoalIds.has(goalId)) {
            expandedGoalIds.delete(goalId);
          } else {
            expandedGoalIds.add(goalId);
          }
          renderDashboard();
        }
      });
    }

    // Toggle Compare vs This Week vs Historical Rhythm in Subchart
    if (elBtnSubchartCompare) {
      elBtnSubchartCompare.addEventListener('click', () => {
        subchartMode = 'compare';
        renderSubChart(lastGoalStats, lastTasks, lastEffectiveYM);
      });
    }
    if (elBtnSubchartFocus) {
      elBtnSubchartFocus.addEventListener('click', () => {
        subchartMode = 'focus';
        renderSubChart(lastGoalStats, lastTasks, lastEffectiveYM);
      });
    }
    if (elBtnSubchartDow) {
      elBtnSubchartDow.addEventListener('click', () => {
        subchartMode = 'dow';
        renderSubChart(lastGoalStats, lastTasks, lastEffectiveYM);
      });
    }

    // Velocity View Mode Toggle (Both | Bar | Heatmap)
    [elBtnVelModeBoth, elBtnVelModeBar, elBtnVelModeHeatmap].forEach(btn => {
      if (btn) {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-vel-mode');
          if (mode) applyVelocityViewMode(mode);
        });
      }
    });

    // Heatmap Range Selector (Month | 6m | 12m | Year)
    // Heatmap Range Selector (6m | 12m | Year)
    [elBtnHmRange6m, elBtnHmRange12m, elBtnHmRangeYear].forEach(btn => {
      if (btn) {
        btn.addEventListener('click', () => {
          const range = btn.getAttribute('data-hm-range');
          if (range && ['6m', '12m', 'year'].includes(range)) {
            heatmapRange = range;
            try {
              localStorage.setItem(HEATMAP_RANGE_STORAGE, heatmapRange);
            } catch (e) {}
            renderVelocityHeatmapSection(lastEffectiveYM);
          }
        });
      }
    });

    // Heatmap Hover Tooltip & Click Day Detail (Event Delegation)
    if (elHeatmapGridWrap) {
      elHeatmapGridWrap.addEventListener('mouseover', e => {
        const cell = e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-hm-date]') : null;
        if (cell) {
          showHeatmapTooltip(cell);
        } else {
          hideHeatmapTooltip();
        }
      });
      elHeatmapGridWrap.addEventListener('mouseleave', hideHeatmapTooltip);
      elHeatmapGridWrap.addEventListener('click', e => {
        const cell = e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-hm-date]') : null;
        if (!cell) return;
        const dateIso = cell.dataset.hmDate;
        const entry = dateIso ? heatmapLookupMap[dateIso] : null;
        if (!entry || entry.isFuture) return;
        selectedHeatmapDate = selectedHeatmapDate === dateIso ? null : dateIso;
        renderVelocityHeatmapSection(lastEffectiveYM);
      });
    }

    if (elHeatmapGridScroll) {
      elHeatmapGridScroll.addEventListener('scroll', hideHeatmapTooltip, { passive: true });
    }

    if (elHeatmapDayDetail) {
      elHeatmapDayDetail.addEventListener('click', e => {
        if (e.target.closest('[data-hm-close-detail]')) {
          selectedHeatmapDate = null;
          renderVelocityHeatmapSection(lastEffectiveYM);
        }
      });
    }

    // Toggle Actual vs Estimated in Priority Chart (Compatibility)
    if (elBtnPrioActual && elBtnPrioEst) {
      elBtnPrioActual.addEventListener('click', () => {
        priorityMetric = 'actual';
        elBtnPrioActual.className = 'rounded-lg px-2.5 py-0.5 transition bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 font-bold dark:shadow-none';
        elBtnPrioEst.className = 'rounded-lg px-2.5 py-0.5 transition text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';
        renderDashboard();
      });

      elBtnPrioEst.addEventListener('click', () => {
        priorityMetric = 'est';
        elBtnPrioEst.className = 'rounded-lg px-2.5 py-0.5 transition bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 font-bold dark:shadow-none';
        elBtnPrioActual.className = 'rounded-lg px-2.5 py-0.5 transition text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';
        renderDashboard();
      });
    }

    // Stats Tab Switcher clicks
    const tabBtns = $$('.stats-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-stats-tab');
        if (tab) switchStatsTab(tab);
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (elViewStats && !isStatsViewActive()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEmbeddedSPA() && typeof document !== 'undefined') {
        const palette = document.getElementById('modal-command-palette');
        if (palette && !palette.classList.contains('hidden')) return;
        const otherModal = document.querySelector && document.querySelector('.modal-backdrop:not(.hidden)');
        if (otherModal && otherModal.id !== 'modal-ai-settings') return;
      }

      if (!['input', 'textarea', 'select'].includes(document.activeElement?.tagName?.toLowerCase())) {
        if (e.key === '1') {
          e.preventDefault();
          switchStatsTab('overview');
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          switchStatsTab('velocity');
          return;
        }
        if (e.key === '3') {
          e.preventDefault();
          switchStatsTab('ai');
          return;
        }
        if (e.key === '4') {
          e.preventDefault();
          switchStatsTab('cultivation');
          return;
        }
        if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          renderDashboard();
          showToast('Đã làm mới dữ liệu!');
          return;
        }
      }
      if (e.key === 'Escape') {
        if (elModalAiSettings && !elModalAiSettings.classList.contains('hidden')) {
          e.preventDefault();
          if (isEmbeddedSPA() && window.EdenUI?.closeModal) {
            window.EdenUI.closeModal('#modal-ai-settings');
          } else {
            closeAISettingsModal();
          }
          return;
        }
        if (isEmbeddedSPA() && window.EdenApp && typeof window.EdenApp.switchMainView === 'function') {
          e.preventDefault();
          window.EdenApp.switchMainView('workspace');
          return;
        }
        if (window.require) {
          try {
            const { ipcRenderer } = window.require('electron');
            ipcRenderer.send('close-stats-window');
          } catch (err) {
            window.close();
          }
        } else {
          window.close();
        }
      }
    });

    // Cross-window storage sync (standalone mode; SPA sync goes through EdenStore -> app.js)
    if (!isEmbeddedSPA()) {
      window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEY) {
          syncDashboardFromExternal('auto');
        }
        if (e.key === AI_KEY_STORAGE) {
          if (latestForecastContext) {
            renderAIAdvisorPanel(latestForecastContext);
          }
        }
      });
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && pendingStatsRefreshOnVisible && isStatsViewActive()) {
          renderDashboard();
        }
      });
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('focus', () => {
        if (pendingStatsRefreshOnVisible && isStatsViewActive()) {
          renderDashboard();
        }
      });
    }

    // IPC sync from Electron (standalone fallback only)
    if (ipcRenderer && !isEmbeddedSPA()) {
      ipcRenderer.on('task-updated', () => {
        syncDashboardFromExternal('full');
      });
      ipcRenderer.on('timer-progress', () => {
        syncDashboardFromExternal('timer_progress');
      });
      ipcRenderer.on('theme-changed', () => {
        renderDashboard();
      });
    }
  }

  function bindAIEvents() {
    if (elBtnTriggerAi) elBtnTriggerAi.addEventListener('click', () => {
      const apiKey = getGeminiApiKey();
      if (!apiKey) {
        if (isEmbeddedSPA() && window.EdenApp && typeof window.EdenApp.openAISettingsModal === 'function') {
          window.EdenApp.openAISettingsModal();
        } else {
          openAISettingsModal();
        }
      } else {
        triggerAIAnalysis();
      }
    });

    if (isEmbeddedSPA()) {
      return;
    }

    if (elBtnOpenAiSettings) elBtnOpenAiSettings.addEventListener('click', openAISettingsModal);
    if (elBtnCloseAiSettings) elBtnCloseAiSettings.addEventListener('click', closeAISettingsModal);

    if (elBtnToggleKeyVis && elInputGeminiKey) {
      elBtnToggleKeyVis.addEventListener('click', () => {
        elInputGeminiKey.type = elInputGeminiKey.type === 'password' ? 'text' : 'password';
      });
    }

    if (elBtnSaveAiKey && elInputGeminiKey) {
      elBtnSaveAiKey.addEventListener('click', () => {
        const val = elInputGeminiKey.value.trim();
        if (!val) {
          showToast('Vui lòng nhập API Key!');
          return;
        }
        setGeminiApiKey(val);
        updateAIKeyStatusText(val);
        closeAISettingsModal();
        showToast('✨ Đã lưu Gemini API Key thành công!');
        if (latestForecastContext) {
          renderAIAdvisorPanel(latestForecastContext);
        }
      });
    }

    if (elBtnClearAiKey && elInputGeminiKey) {
      elBtnClearAiKey.addEventListener('click', () => {
        setGeminiApiKey('');
        elInputGeminiKey.value = '';
        updateAIKeyStatusText('');
        showToast('Đã xóa API Key');
        if (latestForecastContext) {
          renderAIAdvisorPanel(latestForecastContext);
        }
      });
    }

    if (elBtnTestAiKey && elInputGeminiKey) {
      elBtnTestAiKey.addEventListener('click', async () => {
        const val = elInputGeminiKey.value.trim();
        if (!val) {
          showToast('Vui lòng nhập Key để kiểm tra!');
          return;
        }
        elBtnTestAiKey.disabled = true;
        elBtnTestAiKey.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i> Đang test...`;
        refreshLucideIcons();
        try {
          const testRes = await testGeminiConnection(val);
          const modelName = testRes?.model || 'Gemini';
          showToast(`🎉 Kết nối Google Gemini API thành công! (Mô hình: ${modelName})`);
          updateAIKeyStatusText(val);
          const badge = document.getElementById('ai-model-badge');
          if (badge) badge.textContent = modelName;
        } catch (err) {
          showToast(`❌ Kết nối thất bại: ${err.message}`);
        } finally {
          elBtnTestAiKey.disabled = false;
          elBtnTestAiKey.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i> Kiểm tra kết nối`;
          refreshLucideIcons();
        }
      });
    }

    if (elModalAiSettings) {
      elModalAiSettings.addEventListener('click', e => {
        if (e.target === elModalAiSettings) closeAISettingsModal();
      });
    }
  }

  // --- BOOTSTRAP & SPA API ---
  function init() {
    try {
      const savedTab = localStorage.getItem('eden_stats_active_tab');
      if (savedTab && ['overview', 'velocity', 'cultivation', 'ai'].includes(savedTab)) {
        currentStatsTab = savedTab;
      }
    } catch (e) {}

    const state = getRoadmapState();
    if (state) {
      populateMonthFilter(state, 'current');
    }

    if (isStatsViewActive()) {
      if (state) {
        renderDashboard();
      } else if (!isEmbeddedSPA()) {
        applyTheme('dark');
      }
    } else {
      statsNeedsRefresh = true;
    }

    switchStatsTab(currentStatsTab);
    bindEvents();
    bindAIEvents();
  }

  const EdenStats = {
    refresh: () => renderDashboard(),
    markDirty: () => {
      statsNeedsRefresh = true;
      pendingStatsRefreshOnVisible = true;
    },
    isActive: () => isStatsViewActive(),
    switchTab: tabId => switchStatsTab(tabId),
    onViewShown: tabId => {
      if (tabId) switchStatsTab(tabId);
      const state = getRoadmapState();
      if (state) {
        populateMonthFilter(state, (elMonthFilter && elMonthFilter.value) || 'current');
      }
      if (statsNeedsRefresh || pendingStatsRefreshOnVisible || !lastRenderedStorageRaw) {
        renderDashboard();
      } else {
        switchStatsTab(currentStatsTab);
      }
    },
    handleStoreUpdate: changeType => {
      if (changeType === 'AI_KEY_CHANGED') {
        if (isStatsViewActive() && latestForecastContext) {
          renderAIAdvisorPanel(latestForecastContext);
        } else {
          statsNeedsRefresh = true;
        }
        return;
      }
      if (changeType === 'THEME_CHANGE') {
        if (isStatsViewActive()) {
          renderDashboard();
        } else {
          statsNeedsRefresh = true;
        }
        return;
      }
      if (!isStatsViewActive() || (typeof document !== 'undefined' && document.hidden)) {
        statsNeedsRefresh = true;
        pendingStatsRefreshOnVisible = true;
        return;
      }
      if (changeType === 'TIMER_PROGRESS') {
        const nowMs = Date.now();
        if (nowMs - lastLiveTimerRenderMs < 4000) {
          statsNeedsRefresh = true;
          pendingStatsRefreshOnVisible = true;
          return;
        }
        lastLiveTimerRenderMs = nowMs;
      }
      const state = getRoadmapState();
      if (state) {
        populateMonthFilter(state, (elMonthFilter && elMonthFilter.value) || 'current');
      }
      renderDashboard();
    }
  };

  if (typeof window !== 'undefined') {
    window.EdenStats = EdenStats;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = EdenStats;
  }

  init();
})();
