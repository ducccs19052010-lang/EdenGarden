/**
 * Eden Garden – Reactive State Store (Single Source of Truth)
 * Standard: Linear, Raycast, Notion
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'eden-roadmap-v4-state';
  const LEGACY_STORAGE_KEY = 'eden-roadmap-v3-state';
  const ACTIVE_TASK_KEY = 'activeTaskId';
  const SYNC_META_KEY = 'eden_last_sync_meta';
  let lastSyncedStorageRaw = null;

  function normalizePriority(prio) {
    if (prio === 'HARD' || prio === 'MUST') return 'HARD';
    if (prio === 'EASY' || prio === 'BONUS') return 'EASY';
    return 'MEDIUM';
  }

  const PRIORITIES = {
    HARD:   { label: 'HARD',   meaning: 'Khó',  defaultMin: 90, rank: 0, cls: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30' },
    MEDIUM: { label: 'MEDIUM', meaning: 'Vừa',  defaultMin: 45, rank: 1, cls: 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#141D1B] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38]' },
    EASY:   { label: 'EASY',   meaning: 'Dễ',   defaultMin: 20, rank: 2, cls: 'bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/60 dark:border-[#2A3B38]' }
  };
  // Aliases for backward compatibility
  PRIORITIES.MUST = PRIORITIES.HARD;
  PRIORITIES.SHOULD = PRIORITIES.MEDIUM;
  PRIORITIES.BONUS = PRIORITIES.EASY;

  const NEXT_STATUS = {
    todo: 'doing',
    doing: 'done',
    done: 'todo',
    PAUSED: 'doing'
  };

  // Safely import Electron IPC
  let ipcRenderer = null;
  try {
    if (typeof window !== 'undefined' && window.require) {
      ipcRenderer = window.require('electron').ipcRenderer;
    }
  } catch (e) {
    // Browser mode fallback
  }

  const now = new Date();
  const currYear = now.getFullYear();
  const currMonth = now.getMonth();
  const ym = `${currYear}-${String(currMonth + 1).padStart(2, '0')}`;

  const DEFAULT_GOALS = [
    { id: 'g1', name: 'DSA & Giải thuật', c: '#10b981', ym, outcome: 'Luyện 50 bài LeetCode & củng cố cấu trúc dữ liệu cốt lõi' },
    { id: 'g2', name: 'Cơ sở dữ liệu SQL', c: '#3b82f6', ym, outcome: 'Thành thạo tối ưu Query & Indexing nâng cao' },
    { id: 'g3', name: 'Tiếng Anh IELTS', c: '#f59e0b', ym, outcome: 'Đạt band 7.5 Reading & Listening' },
    { id: 'g4', name: 'Dự án Vườn Eden', c: '#8b5cf6', ym, outcome: 'Refactor chuẩn Desktop App 60fps' }
  ];

  const DEFAULT_TASKS = [
    { id: 1, g: 'g1', d: `${ym}-02`, title: 'Đọc thuật toán Merge Sort & Quick Sort', min: 45, s: 'done', isExam: false, priority: 'MEDIUM', phaseId: '' },
    { id: 2, g: 'g1', d: `${ym}-04`, title: 'Giải 5 bài Heap & Priority Queue', min: 90, s: 'doing', isExam: false, priority: 'HARD', phaseId: '' },
    { id: 3, g: 'g2', d: `${ym}-18`, title: 'Thi Giữa kỳ CSDL & SQL', min: 90, s: 'todo', isExam: true, deadline: `${ym}-18`, priority: 'HARD', phaseId: '' },
    { id: 4, g: 'g2', d: `${ym}-08`, title: 'Viết Trigger và Stored Procedure', min: 45, s: 'todo', isExam: false, priority: 'MEDIUM', phaseId: '' },
    { id: 5, g: 'g3', d: `${ym}-25`, title: 'Thi Vòng 1 AI Arena 2026', min: 90, s: 'todo', isExam: true, deadline: `${ym}-25`, priority: 'HARD', phaseId: '' },
    { id: 6, g: 'g3', d: `${ym}-05`, title: 'Luyện 1 đề Listening Section 3', min: 20, s: 'todo', isExam: false, priority: 'EASY', phaseId: '' },
    { id: 7, g: 'g4', d: `${ym}-01`, title: 'Thiết kế giao diện Roadmap View v3', min: 90, s: 'done', isExam: false, priority: 'HARD', phaseId: '' },
    { id: 8, g: 'g4', d: `${ym}-28`, title: 'Đánh giá Tiến độ Vườn Eden Tháng', min: 20, s: 'todo', isExam: true, deadline: `${ym}-28`, priority: 'EASY', phaseId: '' }
  ];

  let state = {
    y: currYear,
    m: currMonth,
    view: 'timeline',
    wk: 0,
    activeStepperGoal: null,
    focusedTaskId: null,
    nextTaskId: 100,
    theme: 'dark',
    themePreset: 'eden',
    seasonalEffects: true,
    autoSeasonalTheme: false,
    uiThemeVersion: 2,
    goals: DEFAULT_GOALS,
    phases: [],
    tasks: DEFAULT_TASKS,
    habits: [],
    inbox: [],
    dailyTop3ByDate: {},
    streakSettings: {
      dailyGoalMin: 15,
      restDays: [],
      goalHistory: {}
    },
    focusRituals: null,
    cultivation: null
  };

  // --- CULTIVATION RANK & TRIAL ENGINE CONSTANTS ---
  const CULTIVATION_REALMS = [
    {
      id: 'luyen_khi',
      name: 'Luyện Khí',
      shortName: 'Luyện Khí',
      minXp: 0,
      theme: 'mist',
      subType: 'layers',
      subNames: ['Tầng 1', 'Tầng 2', 'Tầng 3', 'Tầng 4', 'Tầng 5', 'Tầng 6', 'Tầng 7', 'Tầng 8', 'Tầng 9'],
      tagline: 'Tích tụ linh khí khởi đầu con đường tu đạo',
      req: null
    },
    {
      id: 'truc_co',
      name: 'Trúc Cơ',
      shortName: 'Trúc Cơ',
      minXp: 1000,
      theme: 'jade',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Đặt nền móng đạo tâm vững chắc',
      req: {
        mode: 'either',
        hardTasks: 1,
        completedGoals: 1,
        milestones: 0,
        bestStreak: 0,
        label: 'Hoàn thành ≥ 1 task HARD hoặc 1 Mục tiêu tháng'
      }
    },
    {
      id: 'kim_dan',
      name: 'Kim Đan',
      shortName: 'Kim Đan',
      minXp: 2800,
      theme: 'gold',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Ngưng tụ tinh hoa thành Kim Đan bất hủ',
      req: {
        mode: 'all',
        hardTasks: 2,
        completedGoals: 1,
        milestones: 0,
        bestStreak: 0,
        label: 'Hoàn thành ≥ 1 Mục tiêu tháng & ≥ 2 task HARD'
      }
    },
    {
      id: 'nguyen_anh',
      name: 'Nguyên Anh',
      shortName: 'Nguyên Anh',
      minXp: 6000,
      theme: 'azure',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Phá đan thành anh, tự chủ phương pháp',
      req: {
        mode: 'all',
        hardTasks: 5,
        completedGoals: 2,
        milestones: 0,
        bestStreak: 7,
        label: '≥ 2 Mục tiêu tháng, ≥ 5 task HARD & Streak ≥ 7 ngày'
      }
    },
    {
      id: 'hoa_than',
      name: 'Hóa Thần',
      shortName: 'Hóa Thần',
      minXp: 11200,
      theme: 'violet',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Lĩnh ngộ quy luật, nhiếp tâm nhập định',
      req: {
        mode: 'all',
        hardTasks: 10,
        completedGoals: 4,
        milestones: 0,
        bestStreak: 0,
        label: '≥ 4 Mục tiêu tháng & ≥ 10 task HARD'
      }
    },
    {
      id: 'luyen_hu',
      name: 'Luyện Hư',
      shortName: 'Luyện Hư',
      minXp: 19200,
      theme: 'crimson',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Loại bỏ tạp niệm, tinh luyện thực lực',
      req: {
        mode: 'all',
        hardTasks: 18,
        completedGoals: 6,
        milestones: 0,
        bestStreak: 14,
        label: '≥ 6 Mục tiêu tháng, ≥ 18 task HARD & Streak ≥ 14 ngày'
      }
    },
    {
      id: 'hop_the',
      name: 'Hợp Thể',
      shortName: 'Hợp Thể',
      minXp: 31200,
      theme: 'amber_gold',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Hòa hợp tri hành, bách chiến bất bại',
      req: {
        mode: 'all',
        hardTasks: 30,
        completedGoals: 9,
        milestones: 0,
        bestStreak: 0,
        label: '≥ 9 Mục tiêu tháng & ≥ 30 task HARD'
      }
    },
    {
      id: 'dai_thua',
      name: 'Đại Thừa',
      shortName: 'Đại Thừa',
      minXp: 47200,
      theme: 'celestial',
      subType: 'stages',
      subNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'],
      tagline: 'Chạm ngưỡng đỉnh phong phàm giới',
      req: {
        mode: 'all',
        hardTasks: 45,
        completedGoals: 12,
        milestones: 0,
        bestStreak: 21,
        label: '≥ 12 Mục tiêu tháng, ≥ 45 task HARD & Streak ≥ 21 ngày'
      }
    },
    {
      id: 'chan_tien',
      name: 'Chân Tiên',
      shortName: 'Chân Tiên',
      minXp: 67200,
      theme: 'immortal',
      subType: 'infinite',
      stepXp: 8000,
      subNames: ['Nhất Trọng', 'Nhị Trọng', 'Tam Trọng', 'Viên mãn'],
      tagline: 'Độ kiếp thành công, tiêu dao Vườn Eden',
      req: {
        mode: 'all',
        hardTasks: 65,
        completedGoals: 16,
        milestones: 0,
        bestStreak: 30,
        label: 'Độ Kiếp: ≥ 16 Mục tiêu, ≥ 65 task HARD & Streak ≥ 30 ngày'
      }
    }
  ];

  const MONTHLY_TRIAL_RANKS = [
    { id: 'ngoai_mon', name: 'Ngoại Môn', fullName: 'Đệ tử Ngoại Môn', minXp: 0, theme: 'mist' },
    { id: 'noi_mon', name: 'Nội Môn', fullName: 'Đệ tử Nội Môn', minXp: 350, theme: 'jade' },
    { id: 'tinh_anh', name: 'Tinh Anh', fullName: 'Đệ tử Tinh Anh', minXp: 1000, theme: 'gold' },
    { id: 'chan_truyen', name: 'Chân Truyền', fullName: 'Đệ tử Chân Truyền', minXp: 2200, theme: 'violet' },
    { id: 'dao_tu', name: 'Đạo Tử', fullName: 'Đạo Tử Tông Môn', minXp: 4000, theme: 'celestial' }
  ];

  function createDefaultCultivation() {
    return {
      quietMode: false,
      unlockedRealmIndex: null,
      lastCelebratedRealmId: null,
      lastNotifiedStageKey: null,
      lastNotifiedReadyRealmId: null,
      ledger: {
        tasks: {},
        goals: {}
      }
    };
  }

  function normalizeCultivation(raw) {
    const src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    const ledgerSrc = (src.ledger && typeof src.ledger === 'object') ? src.ledger : {};
    const rawTasks = (ledgerSrc.tasks && typeof ledgerSrc.tasks === 'object' && !Array.isArray(ledgerSrc.tasks)) ? ledgerSrc.tasks : {};
    const rawGoals = (ledgerSrc.goals && typeof ledgerSrc.goals === 'object' && !Array.isArray(ledgerSrc.goals)) ? ledgerSrc.goals : {};

    const tasks = {};
    Object.entries(rawTasks).forEach(([id, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const xp = Math.max(0, Math.round(Number(entry.xp) || 0));
      if (xp <= 0) return;
      tasks[id] = {
        xp,
        ym: (typeof entry.ym === 'string' && /^\d{4}-\d{2}$/.test(entry.ym)) ? entry.ym : '',
        date: (typeof entry.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)) ? entry.date : '',
        active: entry.active !== false
      };
    });

    const goals = {};
    Object.entries(rawGoals).forEach(([id, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const xp = Math.max(0, Math.round(Number(entry.xp) || 0));
      if (xp <= 0) return;
      goals[id] = {
        xp,
        ym: (typeof entry.ym === 'string' && /^\d{4}-\d{2}$/.test(entry.ym)) ? entry.ym : '',
        goalYM: (typeof entry.goalYM === 'string' && /^\d{4}-\d{2}$/.test(entry.goalYM)) ? entry.goalYM : '',
        date: (typeof entry.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)) ? entry.date : '',
        isOnTime: entry.isOnTime !== false,
        active: entry.active !== false
      };
    });

    let unlockedRealmIndex = null;
    if (src.unlockedRealmIndex !== undefined && src.unlockedRealmIndex !== null && Number.isFinite(Number(src.unlockedRealmIndex))) {
      unlockedRealmIndex = Math.max(0, Math.min(CULTIVATION_REALMS.length - 1, Math.round(Number(src.unlockedRealmIndex))));
    } else if (typeof src.lastCelebratedRealmId === 'string') {
      const idx = CULTIVATION_REALMS.findIndex(r => r.id === src.lastCelebratedRealmId);
      if (idx >= 0) unlockedRealmIndex = idx;
    }

    return {
      quietMode: Boolean(src.quietMode),
      unlockedRealmIndex,
      lastCelebratedRealmId: typeof src.lastCelebratedRealmId === 'string' ? src.lastCelebratedRealmId : null,
      lastNotifiedStageKey: typeof src.lastNotifiedStageKey === 'string' ? src.lastNotifiedStageKey : null,
      lastNotifiedReadyRealmId: typeof src.lastNotifiedReadyRealmId === 'string' ? src.lastNotifiedReadyRealmId : null,
      ledger: { tasks, goals }
    };
  }

  state.cultivation = createDefaultCultivation();

  function normalizeTag(raw) {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ').slice(0, 32).trim();
  }

  function normalizeTagKey(raw) {
    return normalizeTag(raw).toLowerCase();
  }

  function createDefaultFocusRituals() {
    return {
      countdownSec: 30,
      default: [
        { id: 'ritual_def_1', text: 'Rót một cốc nước đầy' },
        { id: 'ritual_def_2', text: 'Bật app chặn xao nhãng / để điện thoại Do Not Disturb' },
        { id: 'ritual_def_3', text: 'Đóng các tab trình duyệt không liên quan' }
      ],
      tags: {
        coding: {
          label: 'Coding',
          items: [
            { id: 'ritual_cod_1', text: 'Mở sẵn IDE & Terminal cần dùng' },
            { id: 'ritual_cod_2', text: 'Bật blocker chặn mạng xã hội' },
            { id: 'ritual_cod_3', text: 'Chuẩn bị nước uống & đeo tai nghe' }
          ]
        },
        english: {
          label: 'English',
          items: [
            { id: 'ritual_eng_1', text: 'Chuẩn bị tai nghe & kiểm tra âm thanh' },
            { id: 'ritual_eng_2', text: 'Chuẩn bị giấy nháp / sổ ghi từ vựng' },
            { id: 'ritual_eng_3', text: 'Cất điện thoại ra xa tầm mắt' }
          ]
        }
      }
    };
  }

  function normalizeRitualItems(rawItems, prefix = 'ritual') {
    if (!Array.isArray(rawItems)) return [];
    const seenIds = new Set();
    const result = [];
    rawItems.forEach((item, idx) => {
      const text = typeof item === 'string'
        ? item.trim()
        : (item && typeof item.text === 'string' ? item.text.trim() : '');
      if (!text) return;
      let id = (item && typeof item.id === 'string' && item.id.trim())
        ? item.id.trim()
        : `${prefix}_${idx + 1}`;
      while (seenIds.has(id)) {
        id = `${id}_${idx}`;
      }
      seenIds.add(id);
      result.push({ id, text: text.slice(0, 140) });
    });
    return result;
  }

  function normalizeRitualCountdownSec(val, fallback = 30) {
    const parsed = Number(val);
    return (Number.isFinite(parsed) && parsed >= 5 && parsed <= 300)
      ? Math.round(parsed)
      : fallback;
  }

  function normalizeFocusRituals(raw) {
    const src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    const defaults = createDefaultFocusRituals();
    const countdownSec = normalizeRitualCountdownSec(src.countdownSec, 30);
    const defaultItems = Array.isArray(src.default)
      ? normalizeRitualItems(src.default, 'ritual_def')
      : defaults.default;

    const tags = {};
    if (src.tags && typeof src.tags === 'object' && !Array.isArray(src.tags)) {
      Object.entries(src.tags).forEach(([rawKey, rawVal]) => {
        const rawLabel = (rawVal && typeof rawVal === 'object' && !Array.isArray(rawVal) && typeof rawVal.label === 'string')
          ? rawVal.label
          : rawKey;
        const label = normalizeTag(rawLabel) || normalizeTag(rawKey);
        const key = normalizeTagKey(label);
        if (!key || key === 'default') return;
        const rawList = Array.isArray(rawVal) ? rawVal : (rawVal && Array.isArray(rawVal.items) ? rawVal.items : []);
        tags[key] = {
          label,
          items: normalizeRitualItems(rawList, `ritual_${key}`)
        };
      });
    } else {
      Object.entries(defaults.tags).forEach(([k, v]) => {
        tags[k] = { label: v.label, items: v.items.map(it => ({ ...it })) };
      });
    }

    return {
      countdownSec,
      default: defaultItems,
      tags
    };
  }

  state.focusRituals = createDefaultFocusRituals();

  const listeners = new Set();

  function notify(changeType, detail) {
    listeners.forEach(fn => {
      try {
        fn(state, changeType, detail);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    });
  }

  function notifyIPC() {
    if (ipcRenderer) {
      try {
        ipcRenderer.send('task-updated');
      } catch (e) {}
    }
  }

  function normalizeGoalMin(val, fallback = 15) {
    const parsed = Number(val);
    return (Number.isFinite(parsed) && parsed >= 1 && parsed <= 360)
      ? Math.round(parsed)
      : fallback;
  }

  function normalizeGoalHistory(rawHistory) {
    if (!rawHistory || typeof rawHistory !== 'object' || Array.isArray(rawHistory)) {
      return {};
    }
    const normalized = {};
    Object.keys(rawHistory)
      .filter(k => k === '0000-00-00' || /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort()
      .forEach(k => {
        const parsed = Number(rawHistory[k]);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 360) {
          normalized[k] = Math.round(parsed);
        }
      });
    return normalized;
  }

  function normalizeDayCutoffHour(val, fallback = 0) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(6, Math.round(n)));
  }

  function normalizeStreakSettings(raw) {
    const src = (raw && typeof raw === 'object') ? raw : {};
    const dailyGoalMin = normalizeGoalMin(src.dailyGoalMin, 15);
    const restDays = Array.isArray(src.restDays)
      ? Array.from(new Set(src.restDays.map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))).sort((a, b) => a - b)
      : [];
    const goalHistory = normalizeGoalHistory(src.goalHistory);
    const dayCutoffHour = normalizeDayCutoffHour(src.dayCutoffHour, 0);
    return {
      dailyGoalMin,
      restDays: restDays.length >= 7 ? restDays.slice(0, 6) : restDays,
      goalHistory,
      dayCutoffHour
    };
  }

  function load() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
        lastSyncedStorageRaw = raw;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            state = { ...state, ...parsed, uiThemeVersion: parsed.uiThemeVersion ?? 1 };
            state.themePreset = normalizeThemePreset(state.themePreset);
            state.seasonalEffects = typeof parsed.seasonalEffects === 'boolean' ? parsed.seasonalEffects : true;
            state.autoSeasonalTheme = parsed.autoSeasonalTheme === true;
            state.streakSettings = normalizeStreakSettings(state.streakSettings);
            state.focusRituals = parsed.focusRituals ? normalizeFocusRituals(parsed.focusRituals) : createDefaultFocusRituals();
            state.cultivation = normalizeCultivation(parsed.cultivation);

            // Normalize Goals
            state.goals = (state.goals || []).map(g => ({
              ...g,
              outcome: g.outcome || '',
              ym: g.ym || `${state.y}-${String(state.m + 1).padStart(2, '0')}`
            }));

            // Normalize Phases
            state.phases = Array.isArray(state.phases)
              ? state.phases.map((p, i) => ({
                  ...p,
                  description: p.description || '',
                  order: Number.isFinite(p.order) ? p.order : i
                }))
              : [];

            // Normalize Tasks
            state.inbox = Array.isArray(state.inbox) ? state.inbox : [];
            state.tasks = (state.tasks || []).map(t => {
              const normDailyMin = (t.dailyActualMin && typeof t.dailyActualMin === 'object') ? { ...t.dailyActualMin } : {};
              const normDailySec = (t.dailyActualSec && typeof t.dailyActualSec === 'object') ? { ...t.dailyActualSec } : {};
              const actMin = Number(t.actualMin) || 0;
              const actSec = typeof t.actualSec === 'number' ? t.actualSec : actMin * 60;

              // Fallback dữ liệu cũ: nếu task đã có actualMin > 0 nhưng chưa có bản ghi theo ngày, gán vào t.d hoặc hôm nay
              if (actMin > 0 && Object.keys(normDailyMin).length === 0) {
                const fallbackDay = t.d || (now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'));
                normDailyMin[fallbackDay] = actMin;
                normDailySec[fallbackDay] = actSec;
              }

              return {
                ...t,
                d: typeof t.d === 'string' ? t.d : '',
                startTime: typeof t.startTime === 'string' ? t.startTime : '',
                endTime: typeof t.endTime === 'string' ? t.endTime : '',
                c: t.g ? '' : (typeof t.c === 'string' ? t.c : ''),
                deadline: t.deadline || (t.isExam ? (t.d || '') : ''),
                phaseId: t.phaseId || '',
                tag: normalizeTag(t.tag),
                priority: normalizePriority(t.priority),
                order: Number.isFinite(t.order) ? t.order : undefined,
                actualMin: actMin,
                actualSec: actSec,
                dailyActualMin: normDailyMin,
                dailyActualSec: normDailySec,
                checkpointNote: typeof t.checkpointNote === 'string' ? t.checkpointNote : null,
                completedAt: (t.s === 'done' && typeof t.completedAt === 'string' && t.completedAt) ? t.completedAt : undefined,
                completedYM: (t.s === 'done' && typeof t.completedYM === 'string' && /^\d{4}-\d{2}$/.test(t.completedYM)) ? t.completedYM : undefined
              };
            });

            // Clean up any legacy timeLogs
            if (state.timeLogs) delete state.timeLogs;
            state.habits = normalizeHabits(parsed.habits);

            // Auto-clean orphan/ghost tasks (tasks pointing to deleted goals that have no calendar date)
            const validGoalIds = new Set((state.goals || []).map(g => g.id));
            const initialTaskCount = state.tasks.length;
            let orphanDirty = false;
            state.tasks = state.tasks.filter(t => {
              if (t.g && !validGoalIds.has(t.g)) {
                if (!t.d) {
                  orphanDirty = true;
                  return false; // Eliminate ghost task with no date and non-existent goal
                }
                t.g = ''; // Detach if it has a valid date on calendar
                orphanDirty = true;
              }
              return true;
            });
            state.dailyTop3ByDate = normalizeDailyTop3(parsed.dailyTop3ByDate, state.tasks);
            if (orphanDirty) {
              console.log(`[Store] Tự động dọn dẹp ${initialTaskCount - state.tasks.length} nhiệm vụ mồ côi không có ngày.`);
              save();
            }

            // Legacy Milestones array migration
            if (Array.isArray(state.milestones) && state.milestones.length > 0) {
              state.milestones.forEach(m => {
                if (!state.tasks.some(t => t.title === m.title && t.d === m.d)) {
                  state.tasks.push({
                    id: state.nextTaskId++,
                    g: m.g || 'g1',
                    d: m.d || '',
                    deadline: m.d || '',
                    title: m.title,
                    min: 90,
                    actualMin: 0,
                    actualSec: 0,
                    s: 'todo',
                    isExam: true,
                    phaseId: '',
                    priority: 'HARD'
                  });
                }
              });
              delete state.milestones;
            }
          }
        }
      }
    } catch (e) {
      console.error('Error loading state from localStorage:', e);
    }

    // Sync completed goal dates from initial/saved state
    syncGoalCompletionMetadata(true);
    if (typeof syncCultivationLedger === 'function') {
      syncCultivationLedger(true);
    }

    // Upgrade default to Modern EdTech Deep Teal Dark Mode once
    if (state.uiThemeVersion !== 2) {
      state.theme = 'dark';
      state.uiThemeVersion = 2;
      save();
    }

    // Default theme detection
    if (!state.theme) {
      state.theme = 'dark';
    }
  }

  function formatIsoDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function resolveCompletionStampForTask(task, explicitGoalYM = null) {
    const todayStr = formatIsoDate(new Date());
    const actualYM = todayStr.slice(0, 7);
    const viewedYM = `${state.y}-${String((state.m ?? 0) + 1).padStart(2, '0')}`;
    const goalObj = task && task.g ? (state.goals || []).find(g => g.id === task.g) : null;
    const gYM = explicitGoalYM || (goalObj ? (goalObj.ym || actualYM) : '');
    const completedYM = (gYM && viewedYM > actualYM && gYM < viewedYM) ? viewedYM : actualYM;
    return {
      completedAt: todayStr,
      completedYM
    };
  }

  function getTaskCompletionAnalysis(t, originYM = '') {
    if (!t) return { finishDate: null, finishYM: '', isCompletedLate: false };
    const activeDailyDates = (t.dailyActualMin && typeof t.dailyActualMin === 'object')
      ? Object.entries(t.dailyActualMin)
          .filter(([dk, mins]) => Number(mins) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dk))
          .map(([dk]) => dk)
          .sort()
      : [];
    const latestDailyDate = activeDailyDates.length > 0 ? activeDailyDates[activeDailyDates.length - 1] : '';
    const completedAtValid = (typeof t.completedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.completedAt)) ? t.completedAt : '';
    const completedYMValid = (typeof t.completedYM === 'string' && /^\d{4}-\d{2}$/.test(t.completedYM)) ? t.completedYM : '';
    const dValid = (typeof t.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.d)) ? t.d : '';
    const dlValid = (typeof t.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.deadline)) ? t.deadline : '';

    const explicitFinishYM = completedYMValid || (completedAtValid ? completedAtValid.slice(0, 7) : '');
    const finishYM = explicitFinishYM ||
      (latestDailyDate ? latestDailyDate.slice(0, 7) : '') ||
      (dValid ? dValid.slice(0, 7) : '') ||
      (dlValid ? dlValid.slice(0, 7) : '') ||
      '';
    const finishDate = completedAtValid || latestDailyDate || dValid || dlValid || null;
    const isCompletedLate = Boolean(originYM && finishYM && finishYM > originYM);

    return { finishDate, finishYM, isCompletedLate };
  }

  function syncGoalCompletionMetadata(isInitialLoad = false) {
    if (!state || !Array.isArray(state.goals) || !Array.isArray(state.tasks)) return;
    const todayStr = formatIsoDate(new Date());
    const actualYM = todayStr.slice(0, 7);
    const viewedYM = `${state.y}-${String((state.m ?? 0) + 1).padStart(2, '0')}`;

    state.goals.forEach(g => {
      if (!g || !g.id) return;
      const goalTasks = state.tasks.filter(t => t.g === g.id);
      const isCompleted = goalTasks.length > 0 && goalTasks.every(t => t.s === 'done');

      if (isCompleted) {
        const originYM = g.ym || viewedYM || actualYM;
        const candidateDates = [];
        const candidateYMs = [];
        goalTasks.forEach(t => {
          const info = getTaskCompletionAnalysis(t, originYM);
          if (info.finishDate) candidateDates.push(info.finishDate);
          if (info.finishYM) candidateYMs.push(info.finishYM);
        });

        if (!g.completedAt) {
          if (!isInitialLoad) {
            g.completedAt = todayStr;
          } else if (candidateDates.length > 0) {
            candidateDates.sort();
            g.completedAt = candidateDates[candidateDates.length - 1];
          }
        }

        if (candidateYMs.length > 0) {
          candidateYMs.sort();
          const maxTaskYM = candidateYMs[candidateYMs.length - 1];
          if (!g.completedYM || maxTaskYM > g.completedYM) {
            g.completedYM = maxTaskYM;
          }
        } else if (!g.completedYM && !isInitialLoad) {
          g.completedYM = (viewedYM > actualYM && originYM < viewedYM) ? viewedYM : actualYM;
        }
      } else {
        if (g.completedAt) delete g.completedAt;
        if (g.completedYM) delete g.completedYM;
      }
    });
  }

  function save() {
    syncGoalCompletionMetadata(false);
    if (typeof syncCultivationLedger === 'function') {
      syncCultivationLedger(false);
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const serialized = JSON.stringify(state);
        lastSyncedStorageRaw = serialized;
        localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (e) {
      console.error('Error saving state to localStorage:', e);
    }
  }

  // --- ACTIONS ---

  function setView(viewMode) {
    if (viewMode === 'timeline' || viewMode === 'kanban') {
      state.view = viewMode;
      save();
      notify('VIEW_CHANGE', { view: viewMode });
    }
  }

  function setMonth(y, m) {
    state.y = y;
    state.m = m;
    state.wk = 0;
    save();
    notify('MONTH_CHANGE', { y, m });
  }

  function navMonth(dir) {
    const d = new Date(state.y, state.m + dir, 1);
    setMonth(d.getFullYear(), d.getMonth());
  }

  function goToday() {
    const today = new Date();
    state.y = today.getFullYear();
    state.m = today.getMonth();
    const weeks = weeksInMonth(state.y, state.m);
    const todayStr = iso(today);
    const wIdx = weeks.findIndex(w => w.some(d => iso(d) === todayStr));
    state.wk = wIdx >= 0 ? wIdx : 0;
    save();
    notify('MONTH_CHANGE', { y: state.y, m: state.m, isToday: true });
  }

  function setWeek(wkIndex) {
    state.wk = Math.max(0, wkIndex);
    save();
    notify('WEEK_CHANGE', { wk: state.wk });
  }

  const FALLBACK_THEME_PRESETS = ['eden', 'macos', 'ocean', 'violet', 'amber', 'rose', 'mono', 'spring', 'summer', 'autumn', 'winter', 'christmas', 'tet', 'halloween'];

  function normalizeThemePreset(presetId) {
    if (typeof window !== 'undefined' && window.EdenThemes && typeof window.EdenThemes.normalizePresetId === 'function') {
      return window.EdenThemes.normalizePresetId(presetId);
    }
    return FALLBACK_THEME_PRESETS.includes(presetId) ? presetId : 'eden';
  }

  function getEffectiveThemeConfig() {
    const mode = state.theme === 'light' ? 'light' : 'dark';
    const storedPreset = normalizeThemePreset(state.themePreset);
    const autoSeasonalTheme = state.autoSeasonalTheme === true;
    const seasonalEffects = typeof state.seasonalEffects === 'boolean' ? state.seasonalEffects : true;
    const effectivePreset = (autoSeasonalTheme && typeof window !== 'undefined' && window.EdenThemes && typeof window.EdenThemes.detectSeasonalThemePreset === 'function')
      ? window.EdenThemes.detectSeasonalThemePreset(new Date())
      : storedPreset;
    return {
      theme: mode,
      themePreset: effectivePreset,
      storedPreset,
      seasonalEffects,
      autoSeasonalTheme
    };
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save();
    notifyIPC();
    notify('THEME_CHANGE', getEffectiveThemeConfig());
    return state.theme;
  }

  function setThemeMode(mode) {
    state.theme = mode === 'light' ? 'light' : 'dark';
    save();
    notifyIPC();
    notify('THEME_CHANGE', getEffectiveThemeConfig());
    return state.theme;
  }

  function setThemePreset(presetId) {
    state.themePreset = normalizeThemePreset(presetId);
    state.autoSeasonalTheme = false;
    save();
    notifyIPC();
    notify('THEME_CHANGE', getEffectiveThemeConfig());
    return state.themePreset;
  }

  function setSeasonalEffects(enabled) {
    state.seasonalEffects = !!enabled;
    save();
    notifyIPC();
    notify('THEME_CHANGE', getEffectiveThemeConfig());
    return state.seasonalEffects;
  }

  function setAutoSeasonalTheme(enabled) {
    state.autoSeasonalTheme = !!enabled;
    save();
    notifyIPC();
    notify('THEME_CHANGE', getEffectiveThemeConfig());
    return state.autoSeasonalTheme;
  }

  function timeStringToMinutes(str) {
    if (!str || typeof str !== 'string' || !str.includes(':')) return null;
    const parts = str.split(':');
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  }

  function minutesToTimeString(totalMinutes) {
    if (typeof totalMinutes !== 'number' || isNaN(totalMinutes)) return '00:00';
    const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function addMinutesToTimeString(timeStr, minsToAdd) {
    const base = timeStringToMinutes(timeStr);
    if (base === null) return '';
    return minutesToTimeString(base + (Number(minsToAdd) || 0));
  }

  function getMonthDateBounds(ymStr) {
    if (!ymStr || !/^\d{4}-\d{2}$/.test(ymStr)) return null;
    const [y, m] = ymStr.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    return {
      ym: ymStr,
      start: `${ymStr}-01`,
      end: `${ymStr}-${String(lastDay).padStart(2, '0')}`
    };
  }

  function formatYmDisplay(ymStr) {
    if (!ymStr || !/^\d{4}-\d{2}$/.test(ymStr)) return ymStr || '';
    const [y, m] = ymStr.split('-');
    return `${m}/${y}`;
  }

  function validateMilestoneMonth(candidate, anchorYM = null) {
    if (!candidate || !candidate.isExam) {
      return { valid: true };
    }
    const deadlineStr = String(candidate.deadline || candidate.d || '').trim();
    if (!deadlineStr || !/^\d{4}-\d{2}-\d{2}$/.test(deadlineStr)) {
      return {
        valid: false,
        reason: 'missing_deadline',
        message: 'Vui lòng chọn ngày Deadline hợp lệ cho cột mốc.'
      };
    }

    const deadlineYM = deadlineStr.slice(0, 7);
    const dStr = candidate.d ? String(candidate.d).trim() : '';
    const dYM = /^\d{4}-\d{2}-\d{2}$/.test(dStr) ? dStr.slice(0, 7) : '';
    const goalObj = candidate.g ? state.goals.find(g => g.id === candidate.g) : null;
    const gYM = goalObj ? goalYM(goalObj) : '';
    const normAnchorYM = (anchorYM && /^\d{4}-\d{2}$/.test(String(anchorYM).slice(0, 7)))
      ? String(anchorYM).slice(0, 7)
      : '';

    if (gYM && deadlineYM !== gYM) {
      return {
        valid: false,
        reason: 'goal_month_mismatch',
        expectedYM: gYM,
        message: `Cột mốc thuộc mục tiêu Tháng ${formatYmDisplay(gYM)}, không thể đặt deadline sang Tháng ${formatYmDisplay(deadlineYM)}.`
      };
    }
    if (gYM && dYM && dYM !== gYM) {
      return {
        valid: false,
        reason: 'goal_date_mismatch',
        expectedYM: gYM,
        message: `Ngày thực hiện cột mốc phải nằm trong Tháng ${formatYmDisplay(gYM)} của mục tiêu.`
      };
    }
    if (dYM && deadlineYM !== dYM) {
      return {
        valid: false,
        reason: 'cross_month_dates',
        expectedYM: dYM,
        message: `Không thể tạo cột mốc kéo dài từ Tháng ${formatYmDisplay(dYM)} sang Tháng ${formatYmDisplay(deadlineYM)}. Cột mốc phải xử lý xong trong tháng!`
      };
    }
    if (normAnchorYM && (deadlineYM !== normAnchorYM || (dYM && dYM !== normAnchorYM) || (gYM && gYM !== normAnchorYM))) {
      return {
        valid: false,
        reason: 'anchor_month_mismatch',
        expectedYM: normAnchorYM,
        message: `Cột mốc phải nằm trọn trong Tháng ${formatYmDisplay(normAnchorYM)}, không thể tạo từ tháng này sang tháng khác!`
      };
    }

    return { valid: true, ym: gYM || normAnchorYM || dYM || deadlineYM };
  }

  function createTask(taskData) {
    if (taskData.isExam) {
      const validation = validateMilestoneMonth(taskData, taskData.anchorYM || null);
      if (!validation.valid) {
        return null;
      }
    }

    const id = state.nextTaskId++;
    const startTime = (taskData.startTime || '').trim();
    const min = Math.max(5, Number(taskData.min) || (normalizePriority(taskData.priority) === 'HARD' ? 90 : normalizePriority(taskData.priority) === 'EASY' ? 20 : 45));
    let endTime = (taskData.endTime || '').trim();
    if (startTime && !endTime) {
      endTime = addMinutesToTimeString(startTime, min);
    }

    const taskStatus = taskData.s || 'todo';
    const doneStamp = taskStatus === 'done'
      ? resolveCompletionStampForTask({ g: taskData.g || '' })
      : { completedAt: undefined, completedYM: undefined };
    const newTask = {
      id,
      title: (taskData.title || '').trim(),
      g: taskData.g || '',
      c: taskData.g ? '' : (taskData.c || '').trim(),
      d: taskData.d || '',
      startTime,
      endTime,
      deadline: taskData.deadline || (taskData.isExam ? (taskData.d || '') : ''),
      min,
      actualMin: 0,
      actualSec: 0,
      dailyActualMin: {},
      dailyActualSec: {},
      s: taskStatus,
      isExam: !!taskData.isExam,
      phaseId: taskData.phaseId || '',
      tag: normalizeTag(taskData.tag),
      priority: normalizePriority(taskData.priority),
      order: Number.isFinite(taskData.order) ? taskData.order : undefined,
      checkpointNote: taskData.checkpointNote !== undefined ? (taskData.checkpointNote ? String(taskData.checkpointNote).trim() : null) : null,
      completedAt: taskStatus === 'done' ? (taskData.completedAt || doneStamp.completedAt) : undefined,
      completedYM: taskStatus === 'done' ? (taskData.completedYM || doneStamp.completedYM) : undefined
    };

    if (newTask.order === undefined && newTask.g) {
      const siblings = state.tasks.filter(t => t.g === newTask.g && (t.phaseId || '') === (newTask.phaseId || ''));
      const orders = siblings.map(t => t.order).filter(Number.isFinite);
      if (orders.length > 0) {
        newTask.order = Math.max(...orders) + 1;
      }
    }

    state.tasks.push(newTask);

    // Auto switch calendar month if new task has a date in different month
    if (newTask.d) {
      const dt = new Date(newTask.d + 'T00:00:00');
      if (!isNaN(dt.getTime())) {
        state.y = dt.getFullYear();
        state.m = dt.getMonth();
      }
    }

    save();
    notifyIPC();
    notify('TASK_CREATED', { task: newTask });
    return newTask;
  }

  function updateTask(id, patch) {
    const task = state.tasks.find(t => t.id === Number(id));
    if (!task) return null;

    const { anchorYM, ...cleanPatch } = (patch || {});
    const touchesMilestoneScope =
      cleanPatch.isExam !== undefined ||
      cleanPatch.deadline !== undefined ||
      cleanPatch.d !== undefined ||
      cleanPatch.g !== undefined;
    const candidate = { ...task, ...cleanPatch };
    if (candidate.isExam && (cleanPatch.isExam === true || touchesMilestoneScope)) {
      const validation = validateMilestoneMonth(candidate, anchorYM || null);
      if (!validation.valid) {
        return null;
      }
    }

    const prevStatus = task.s;
    Object.assign(task, cleanPatch);
    if (task.g) {
      task.c = ''; // Tasks with a goal strictly inherit the goal's color
    }
    if (cleanPatch.priority) {
      task.priority = normalizePriority(cleanPatch.priority);
    }
    if (cleanPatch.tag !== undefined) {
      task.tag = normalizeTag(cleanPatch.tag);
    }
    if (task.isExam && !task.deadline) {
      task.deadline = task.d || '';
    }
    if (cleanPatch.s !== undefined) {
      if (cleanPatch.s === 'done') {
        if (prevStatus !== 'done' || !task.completedAt) {
          const stamp = resolveCompletionStampForTask(task);
          task.completedAt = stamp.completedAt;
          task.completedYM = stamp.completedYM;
        }
      } else {
        delete task.completedAt;
        delete task.completedYM;
      }
    }
    if (cleanPatch.order !== undefined && Number.isFinite(Number(cleanPatch.order))) {
      task.order = Number(cleanPatch.order);
    }

    save();
    notifyIPC();
    notify('TASK_UPDATED', { task });
    return task;
  }

  function toggleTaskStatus(id) {
    const task = state.tasks.find(t => t.id === Number(id));
    if (!task) return null;

    const oldStatus = task.s;
    const newStatus = NEXT_STATUS[oldStatus] || 'todo';
    task.s = newStatus;
    if (newStatus === 'done') {
      const stamp = resolveCompletionStampForTask(task);
      task.completedAt = stamp.completedAt;
      task.completedYM = stamp.completedYM;
    } else {
      delete task.completedAt;
      delete task.completedYM;
    }

    save();
    notifyIPC();
    notify('TASK_STATUS_TOGGLED', { task, oldStatus, newStatus });
    return task;
  }

  function deleteTask(id) {
    const numId = Number(id);
    const idx = state.tasks.findIndex(t => t.id === numId);
    if (idx === -1) return false;

    const removed = state.tasks.splice(idx, 1)[0];
    if (state.focusedTaskId === numId) {
      state.focusedTaskId = null;
    }
    cleanupTaskFromTop3Map(numId);

    save();
    notifyIPC();
    notify('TASK_DELETED', { task: removed });
    return true;
  }

  function moveTaskDate(taskId, targetDate, targetTime = null) {
    const task = state.tasks.find(t => t.id === Number(taskId));
    if (!task) return null;

    if (task.isExam && targetDate) {
      const targetYM = String(targetDate).slice(0, 7);
      const goalAnchorYM = task.g ? goalYM(getGoal(task.g)) : '';
      const existingAnchorYM = (task.deadline || task.d || '').slice(0, 7);
      const milestoneYM = goalAnchorYM || existingAnchorYM;
      if (milestoneYM && targetYM !== milestoneYM) {
        return null;
      }
    }

    task.d = targetDate;
    if (targetTime !== null) {
      task.startTime = targetTime || '';
      if (task.startTime && task.min) {
        task.endTime = addMinutesToTimeString(task.startTime, task.min);
      } else if (!task.startTime) {
        task.endTime = '';
      }
    }
    save();
    notifyIPC();
    notify('TASK_MOVED', { task, targetDate, targetTime });
    return task;
  }

  function createGoal(goalData) {
    const newId = `g_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newGoal = {
      id: newId,
      name: (goalData.name || '').trim(),
      outcome: (goalData.outcome || '').trim(),
      c: goalData.c || '#10b981',
      ym: goalData.ym || currentYM()
    };

    state.goals.push(newGoal);
    save();
    notify('GOAL_CREATED', { goal: newGoal });
    return newGoal;
  }

  function updateGoal(id, patch) {
    const goal = state.goals.find(g => g.id === id);
    if (!goal) return null;

    if (patch && patch.ym && patch.ym !== goalYM(goal)) {
      const hasConflictingMilestone = state.tasks.some(t =>
        t.g === id && t.isExam && ((t.deadline || t.d || '').slice(0, 7) !== patch.ym)
      );
      if (hasConflictingMilestone) {
        return null;
      }
    }

    Object.assign(goal, patch);
    save();
    notify('GOAL_UPDATED', { goal });
    return goal;
  }

  function deleteGoal(id) {
    const goal = state.goals.find(g => g.id === id);
    if (!goal) return false;

    const fallbackId = `g_misc_${goalYM(goal)}`;

    if (id === fallbackId || id.startsWith('g_misc_')) {
      // Deleting the fallback goal itself: permanently purge undated tasks, detach dated ones
      state.tasks = state.tasks.filter(t => {
        if (t.g === id) {
          if (!t.d) return false; // remove ghost task with no date
          t.g = ''; // keep dated tasks on calendar
        }
        return true;
      });
      state.phases = state.phases.filter(p => p.g !== id);
      if (state.activeStepperGoal === id) state.activeStepperGoal = null;
    } else {
      let fallback = state.goals.find(g => g.id === fallbackId);
      if (!fallback) {
        fallback = {
          id: fallbackId,
          name: 'Mục tiêu chung',
          outcome: '',
          c: '#64748b',
          ym: goalYM(goal)
        };
        state.goals.push(fallback);
      }

      // Reassign orphan tasks and phases to fallback
      state.tasks.forEach(t => { if (t.g === id) t.g = fallbackId; });
      state.phases.forEach(p => { if (p.g === id) p.g = fallbackId; });
      if (state.activeStepperGoal === id) state.activeStepperGoal = fallbackId;
    }

    state.goals = state.goals.filter(g => g.id !== id);
    save();
    notify('GOAL_DELETED', { id, fallbackId });
    return true;
  }

  function createPhase(phaseData) {
    const goalPhases = getGoalPhases(phaseData.g);
    const newPhase = {
      id: `ph_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      g: phaseData.g,
      name: (phaseData.name || '').trim(),
      description: (phaseData.description || '').trim(),
      order: goalPhases.length
    };

    state.phases.push(newPhase);
    save();
    notify('PHASE_CREATED', { phase: newPhase });
    return newPhase;
  }

  function updatePhase(id, patch) {
    const phase = state.phases.find(p => p.id === id);
    if (!phase) return null;

    Object.assign(phase, patch);
    save();
    notify('PHASE_UPDATED', { phase });
    return phase;
  }

  function deletePhase(id) {
    const phase = state.phases.find(p => p.id === id);
    if (!phase) return false;

    state.tasks.forEach(t => { if (t.phaseId === id) t.phaseId = ''; });
    state.phases = state.phases.filter(p => p.id !== id);
    save();
    notify('PHASE_DELETED', { id });
    return true;
  }

  function reorderPhase(id, dir) {
    const phase = state.phases.find(p => p.id === id);
    if (!phase) return false;

    const siblings = getGoalPhases(phase.g);
    const index = siblings.findIndex(p => p.id === id);
    const targetIndex = index + Number(dir || 0);

    if (index >= 0 && targetIndex >= 0 && targetIndex < siblings.length) {
      const currentOrder = siblings[index].order ?? index;
      siblings[index].order = siblings[targetIndex].order ?? targetIndex;
      siblings[targetIndex].order = currentOrder;
      save();
      notify('PHASE_REORDERED', { phase });
      return true;
    }
    return false;
  }

  function compareTasksForStepper(a, b) {
    // 1. Explicit order comparison if both tasks have order set and different
    if (Number.isFinite(a.order) && Number.isFinite(b.order) && a.order !== b.order) {
      return a.order - b.order;
    }
    // 2. Scheduled date comparison
    if (!a.d && b.d) return 1;
    if (a.d && !b.d) return -1;
    if (a.d && b.d && a.d !== b.d) return a.d.localeCompare(b.d);
    // 3. Fallback to order if only one has order
    if (Number.isFinite(a.order)) return -1;
    if (Number.isFinite(b.order)) return 1;
    // 4. Creation ID comparison
    return (a.id || 0) - (b.id || 0);
  }

  function getGoalTasks(goalId) {
    return state.tasks.filter(t => t.g === goalId).sort(compareTasksForStepper);
  }

  function reorderGoalTask(taskId, dir) {
    const numId = Number(taskId);
    const task = state.tasks.find(t => t.id === numId);
    if (!task) return false;

    // Get all tasks of this goal in sorted stepper order
    const goalTasks = getGoalTasks(task.g);

    // Group siblings by phase
    const pId = task.phaseId || '';
    const validPhase = pId && getPhase(pId);
    const siblings = validPhase
      ? goalTasks.filter(t => t.phaseId === pId)
      : goalTasks.filter(t => !t.phaseId || !getPhase(t.phaseId));

    if (siblings.length <= 1) return false;

    // Normalize order on all siblings to clean sequential integers (0, 1, 2, ...)
    siblings.forEach((t, i) => {
      t.order = i;
    });

    const index = siblings.findIndex(t => t.id === numId);
    if (index === -1) return false;

    const targetIndex = index + Number(dir || 0);
    if (targetIndex < 0 || targetIndex >= siblings.length) return false;

    const targetTask = siblings[targetIndex];
    if (!targetTask) return false;

    // Swap elements in siblings array
    siblings[index] = targetTask;
    siblings[targetIndex] = task;

    // Reassign order strictly
    siblings.forEach((t, i) => {
      t.order = i;
    });

    // Swap scheduled dates so timeline calendar stays in sync with step progression
    const tempD = task.d;
    task.d = targetTask.d;
    targetTask.d = tempD;

    // Swap deadlines if applicable
    const tempDeadline = task.deadline;
    task.deadline = targetTask.deadline;
    targetTask.deadline = tempDeadline;

    // Also swap their positions in state.tasks
    const idxA = state.tasks.findIndex(t => t.id === task.id);
    const idxB = state.tasks.findIndex(t => t.id === targetTask.id);
    if (idxA !== -1 && idxB !== -1) {
      const tempT = state.tasks[idxA];
      state.tasks[idxA] = state.tasks[idxB];
      state.tasks[idxB] = tempT;
    }

    save();
    notifyIPC();
    notify('TASK_REORDERED', { task, targetTask, dir, newIndex: targetIndex + 1 });
    return true;
  }

  function swapGoalTasks(idA, idB) {
    const taskA = state.tasks.find(t => t.id === Number(idA));
    const taskB = state.tasks.find(t => t.id === Number(idB));
    if (!taskA || !taskB) return false;
    if (taskA.g !== taskB.g) return false;

    const siblings = getGoalTasks(taskA.g);
    siblings.forEach((t, i) => {
      t.order = i;
    });

    const tempOrder = taskA.order;
    taskA.order = taskB.order;
    taskB.order = tempOrder;

    const tempD = taskA.d;
    taskA.d = taskB.d;
    taskB.d = tempD;

    const tempDeadline = taskA.deadline;
    taskA.deadline = taskB.deadline;
    taskB.deadline = tempDeadline;

    save();
    notifyIPC();
    notify('TASK_REORDERED', { task: taskA, targetTask: taskB });
    return true;
  }

  function setActiveStepperGoal(goalId) {
    state.activeStepperGoal = goalId;
    notify('STEPPER_GOAL_CHANGE', { goalId });
  }

  function setFocusedTaskId(taskId, fromKeyboard = false) {
    state.focusedTaskId = taskId ? Number(taskId) : null;
    notify('TASK_FOCUS_CHANGE', { taskId: state.focusedTaskId, fromKeyboard: !!fromKeyboard });
  }

  function cycleTaskPriority(taskId) {
    const numId = Number(taskId);
    const task = state.tasks.find(t => t.id === numId);
    if (!task) return false;

    const sequence = ['HARD', 'MEDIUM', 'EASY'];
    let currentPrio = normalizePriority(task.priority);
    let idx = sequence.indexOf(currentPrio);
    let nextPrio = sequence[(idx + 1) % sequence.length];
    task.priority = nextPrio;

    // Tự động gợi ý/điều chỉnh thời lượng ước tính nếu task đang ở mức chuẩn cũ
    const currentMin = Number(task.min) || 45;
    if (currentMin === 90 || currentMin === 45 || currentMin === 20) {
      task.min = PRIORITIES[nextPrio]?.defaultMin || 45;
    }

    save();
    notifyIPC();
    notify('TASK_UPDATED', { task });
    return true;
  }

  function reorderTodayTask(taskId, dir) {
    const numId = Number(taskId);
    const { todayTasks } = processDailyTasks();
    if (todayTasks.length <= 1) return false;

    const index = todayTasks.findIndex(t => t.id === numId);
    if (index === -1) return false;

    const targetIndex = index + Number(dir || 0);
    if (targetIndex < 0 || targetIndex >= todayTasks.length) return false;

    const task = todayTasks[index];
    const targetTask = todayTasks[targetIndex];
    if (!task || !targetTask) return false;

    // Swap positions
    todayTasks[index] = targetTask;
    todayTasks[targetIndex] = task;

    // Gán lại dailyOrder chuẩn xác theo thứ tự mới
    todayTasks.forEach((t, i) => {
      t.dailyOrder = i;
    });

    // Cập nhật Tiêu điểm chính là phần tử đứng đầu danh sách
    state.focusedTaskId = todayTasks[0].id;

    save();
    notifyIPC();
    notify('TASK_REORDERED', { task, targetTask, newIndex: targetIndex + 1 });
    return true;
  }

  function setTodayFocusTask(taskId) {
    const numId = Number(taskId);
    const { todayTasks } = processDailyTasks();
    const task = todayTasks.find(t => t.id === numId);
    if (!task) return false;

    // Đưa task này lên vị trí đầu tiên
    const remaining = todayTasks.filter(t => t.id !== numId);
    const reordered = [task, ...remaining];

    reordered.forEach((t, i) => {
      t.dailyOrder = i;
    });

    state.focusedTaskId = numId;

    save();
    notifyIPC();
    notify('TASK_FOCUS_CHANGE', { taskId: numId });
    return true;
  }

  function swapTodayTasks(idA, idB) {
    const numA = Number(idA);
    const numB = Number(idB);
    if (numA === numB) return false;

    const { todayTasks } = processDailyTasks();
    const idxA = todayTasks.findIndex(t => t.id === numA);
    const idxB = todayTasks.findIndex(t => t.id === numB);
    if (idxA === -1 || idxB === -1) return false;

    const [moved] = todayTasks.splice(idxA, 1);
    todayTasks.splice(idxB, 0, moved);

    todayTasks.forEach((t, i) => {
      t.dailyOrder = i;
    });

    state.focusedTaskId = todayTasks[0].id;

    save();
    notifyIPC();
    notify('TASK_REORDERED', { task: moved });
    return true;
  }

  function importBackup(jsonString) {
    const imported = JSON.parse(jsonString);
    if (!imported || !Array.isArray(imported.tasks) || !Array.isArray(imported.goals)) {
      throw new Error('Invalid JSON format');
    }

    state = { ...state, ...imported };
    state.goals = (state.goals || []).map(g => ({
      ...g,
      outcome: g.outcome || '',
      ym: g.ym || `${state.y}-${String(state.m + 1).padStart(2, '0')}`
    }));
    state.phases = Array.isArray(state.phases) ? state.phases : [];
    state.inbox = Array.isArray(imported.inbox) ? imported.inbox : [];
    state.tasks = (state.tasks || []).map(t => {
      const normDailyMin = (t.dailyActualMin && typeof t.dailyActualMin === 'object') ? { ...t.dailyActualMin } : {};
      const normDailySec = (t.dailyActualSec && typeof t.dailyActualSec === 'object') ? { ...t.dailyActualSec } : {};
      const actMin = Number(t.actualMin) || 0;
      const actSec = typeof t.actualSec === 'number' ? t.actualSec : actMin * 60;
      if (actMin > 0 && Object.keys(normDailyMin).length === 0) {
        const fallbackDay = t.d || (now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'));
        normDailyMin[fallbackDay] = actMin;
        normDailySec[fallbackDay] = actSec;
      }
      return {
        ...t,
        d: typeof t.d === 'string' ? t.d : '',
        deadline: t.deadline || (t.isExam ? (t.d || '') : ''),
        phaseId: t.phaseId || '',
        tag: normalizeTag(t.tag),
        priority: normalizePriority(t.priority),
        actualMin: actMin,
        actualSec: actSec,
        dailyActualMin: normDailyMin,
        dailyActualSec: normDailySec,
        checkpointNote: typeof t.checkpointNote === 'string' ? t.checkpointNote : null,
        completedAt: (t.s === 'done' && typeof t.completedAt === 'string' && t.completedAt) ? t.completedAt : undefined,
        completedYM: (t.s === 'done' && typeof t.completedYM === 'string' && /^\d{4}-\d{2}$/.test(t.completedYM)) ? t.completedYM : undefined
      };
    });
    delete state.timeLogs;
    state.habits = normalizeHabits(imported.habits);
    state.dailyTop3ByDate = normalizeDailyTop3(imported.dailyTop3ByDate, state.tasks);
    state.theme = imported.theme === 'light' ? 'light' : (state.theme || 'dark');
    state.uiThemeVersion = 2;
    state.themePreset = normalizeThemePreset(imported.themePreset ?? state.themePreset);
    state.seasonalEffects = typeof imported.seasonalEffects === 'boolean' ? imported.seasonalEffects : state.seasonalEffects;
    state.autoSeasonalTheme = typeof imported.autoSeasonalTheme === 'boolean' ? imported.autoSeasonalTheme : state.autoSeasonalTheme;
    state.streakSettings = normalizeStreakSettings(imported.streakSettings || state.streakSettings);
    state.focusRituals = imported.focusRituals ? normalizeFocusRituals(imported.focusRituals) : createDefaultFocusRituals();
    state.cultivation = normalizeCultivation(imported.cultivation);
    syncGoalCompletionMetadata(true);
    if (typeof syncCultivationLedger === 'function') {
      syncCultivationLedger(true);
    }

    save();
    notifyIPC();
    notify('DATA_IMPORTED', {});
    return true;
  }

  // --- INBOX / PARKING LOT METHODS ---
  function addInboxItem(text) {
    if (!text || !text.trim()) return null;
    const item = {
      id: 'inbox_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      text: text.trim(),
      createdAt: new Date().toISOString()
    };
    if (!Array.isArray(state.inbox)) state.inbox = [];
    state.inbox.unshift(item);
    save();
    notifyIPC();
    notify('INBOX_UPDATED', { item });
    return item;
  }

  function deleteInboxItem(id) {
    if (!Array.isArray(state.inbox)) return false;
    const idx = state.inbox.findIndex(item => item.id === id);
    if (idx === -1) return false;
    const removed = state.inbox.splice(idx, 1)[0];
    save();
    notifyIPC();
    notify('INBOX_UPDATED', { removed });
    return true;
  }

  function getInbox() {
    return Array.isArray(state.inbox) ? state.inbox : [];
  }

  // --- TIMEBOX OVERRUN & GAP-PRESERVING RIPPLE PUSH ---
  function extendTaskTimebox(taskId, deltaMins) {
    const numId = Number(taskId);
    const delta = Math.floor(Number(deltaMins) || 0);
    if (!numId || delta <= 0) return false;

    const b0 = state.tasks.find(t => t.id === numId);
    if (!b0) return false;

    const b0Duration = Math.max(5, Number(b0.min) || (normalizePriority(b0.priority) === 'HARD' ? 90 : normalizePriority(b0.priority) === 'EASY' ? 20 : 45));

    // Nếu task chưa lên lịch trên Timeline, chỉ cộng thêm duration
    if (!b0.startTime || !b0.d) {
      b0.min = b0Duration + delta;
      b0.loggedMins = b0.actualMin;
      if (b0.startTime) {
        b0.endTime = addMinutesToTimeString(b0.startTime, b0.min);
      }
      save();
      notifyIPC();
      notify('TIMEBOX_EXTENDED', { taskId: numId, deltaMins: delta });
      return true;
    }

    const b0StartMin = timeStringToMinutes(b0.startTime);
    if (b0StartMin === null) {
      b0.min = b0Duration + delta;
      b0.loggedMins = b0.actualMin;
      save();
      notifyIPC();
      notify('TIMEBOX_EXTENDED', { taskId: numId, deltaMins: delta });
      return true;
    }

    const b0EndMinOld = b0StartMin + b0Duration;
    b0.min = b0Duration + delta;
    b0.loggedMins = b0.actualMin;
    const b0EndMinNew = b0StartMin + b0.min;
    b0.endTime = minutesToTimeString(b0EndMinNew);

    // Lấy danh sách các Timebox khác trong cùng ngày nằm phía sau B_0, sắp xếp tăng dần theo startMin: [B_1, B_2, ..., B_n]
    const subsequentTasks = state.tasks
      .filter(t => t.id !== numId && t.d === b0.d && t.startTime)
      .map(t => {
        const sMin = timeStringToMinutes(t.startTime);
        const dur = Math.max(5, Number(t.min) || (normalizePriority(t.priority) === 'HARD' ? 90 : normalizePriority(t.priority) === 'EASY' ? 20 : 45));
        const eMin = timeStringToMinutes(t.endTime) || (sMin !== null ? sMin + dur : null);
        return { task: t, startMinOld: sMin, durationMins: dur, endMinOld: eMin };
      })
      .filter(item => item.startMinOld !== null && item.startMinOld >= b0StartMin)
      .sort((a, b) => a.startMinOld - b.startMinOld);

    let prevEndMinOld = b0EndMinOld;
    let prevEndMinNew = b0EndMinNew;

    for (let i = 0; i < subsequentTasks.length; i++) {
      const current = subsequentTasks[i];
      // originalGap = B_i.startMin_cũ - B_{i-1}.endMin_cũ
      const originalGap = Math.max(0, current.startMinOld - prevEndMinOld);

      // Nếu bị xâm phạm (B_{i-1}.endMin_mới > B_i.startMin_cũ)
      if (prevEndMinNew > current.startMinOld) {
        const newStartMin = prevEndMinNew + originalGap;
        const newEndMin = newStartMin + current.durationMins;

        current.task.startTime = minutesToTimeString(newStartMin);
        current.task.endTime = minutesToTimeString(newEndMin);

        prevEndMinOld = current.endMinOld;
        prevEndMinNew = newEndMin;
      } else {
        // Nếu không bị xâm phạm: Giữ nguyên vị trí B_i cùng toàn bộ các block phía sau và dừng vòng lặp ngay lập tức
        break;
      }
    }

    save();
    notifyIPC();
    notify('TIMEBOX_EXTENDED', { taskId: numId, deltaMins: delta });
    return true;
  }

  /**
   * Persist or clear a checkpoint note on either a Task or a Habit log entry
   * without altering the task's scheduled date or rolling it to the Backlog.
   */
  function saveTaskCheckpointNote(targetId, checkpointNote, dateStr = null) {
    const trimmed = typeof checkpointNote === 'string' ? checkpointNote.trim() : '';
    const habitId = parseHabitTargetId(targetId);
    if (habitId) {
      const targetDate = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
        ? dateStr
        : getEffectiveIsoDate(new Date());
      const habit = getHabit(habitId);
      if (!habit) return null;
      if (!habit.logs || typeof habit.logs !== 'object') habit.logs = {};
      const cur = normalizeHabitLogEntry(habit.logs[targetDate]);
      if (trimmed) {
        cur.checkpointNote = trimmed;
        habit.logs[targetDate] = cur;
      } else {
        delete cur.checkpointNote;
        if (!cur.done && !cur.skipped && cur.min === 0 && cur.sec === 0 && cur.count === 0) {
          delete habit.logs[targetDate];
        } else {
          habit.logs[targetDate] = cur;
        }
      }
      save();
      notifyIPC();
      notify('HABIT_LOGGED', { habit, dateStr: targetDate, done: cur.done, skipped: cur.skipped, count: cur.count, checkpointNote: trimmed || null });
      return { type: 'habit', habit, dateStr: targetDate, log: habit.logs[targetDate] || null };
    }

    const numId = Number(targetId);
    const task = state.tasks.find(t => t.id === numId);
    if (!task) return null;
    task.checkpointNote = trimmed || null;
    save();
    notifyIPC();
    notify('TASK_UPDATED', { task });
    return task;
  }

  // --- TASK ROLLOVER & CHECKPOINT NOTE ---
  function pauseAndRolloverTask(taskId, checkpointNote, sessionSeconds = 0) {
    const numId = Number(taskId);
    if (!numId) return false;

    const task = state.tasks.find(t => t.id === numId);
    if (!task) return false;

    // Cộng dồn thời gian đã làm trong phiên vào actualMin / actualSec / loggedMins của Task
    const addSec = Math.max(0, Math.floor(Number(sessionSeconds) || 0));
    if (addSec > 0) {
      if (typeof task.actualSec !== 'number') {
        task.actualSec = (Number(task.actualMin) || 0) * 60;
      }
      task.actualSec += addSec;
      task.actualMin = Math.max(task.actualSec > 0 ? 1 : 0, Math.round(task.actualSec / 60));

      const todayIso = iso(new Date());
      if (!task.dailyActualSec || typeof task.dailyActualSec !== 'object') task.dailyActualSec = {};
      if (!task.dailyActualMin || typeof task.dailyActualMin !== 'object') task.dailyActualMin = {};
      task.dailyActualSec[todayIso] = (Number(task.dailyActualSec[todayIso]) || 0) + addSec;
      task.dailyActualMin[todayIso] = Math.max(task.dailyActualSec[todayIso] > 0 ? 1 : 0, Math.round(task.dailyActualSec[todayIso] / 60));
    }
    task.loggedMins = task.actualMin;

    // Lưu nội dung ghi chú vào task.checkpointNote (nếu có nhập)
    task.checkpointNote = (checkpointNote || '').trim() || null;

    // Đổi trạng thái Task thành "PAUSED", xóa Timebox hiện tại khỏi lịch trình trong ngày
    task.s = 'PAUSED';
    task.d = '';
    task.startTime = '';
    task.endTime = '';

    save();
    notifyIPC();
    notify('TASK_PAUSED_ROLLOVER', { task });
    return true;
  }

  // --- QUERY UTILITIES ---

  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const getDayCutoffHour = (customSettings = state.streakSettings) => normalizeStreakSettings(customSettings).dayCutoffHour;
  function getEffectiveDate(refDate = new Date(), cutoffOverride = undefined) {
    const dt = (refDate && typeof refDate.getTime === 'function' && !Number.isNaN(refDate.getTime()))
      ? new Date(refDate.getTime())
      : new Date();
    const cutoff = cutoffOverride !== undefined
      ? normalizeDayCutoffHour(cutoffOverride, 0)
      : getDayCutoffHour();
    if (cutoff > 0) {
      dt.setHours(dt.getHours() - cutoff);
    }
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  }
  function getEffectiveIsoDate(refDate = new Date(), cutoffOverride = undefined) {
    return iso(getEffectiveDate(refDate, cutoffOverride));
  }
  function isInOvernightWindow(refDate = new Date(), cutoffOverride = undefined) {
    const dt = (refDate && typeof refDate.getTime === 'function' && !Number.isNaN(refDate.getTime()))
      ? new Date(refDate.getTime())
      : new Date();
    const cutoff = cutoffOverride !== undefined
      ? normalizeDayCutoffHour(cutoffOverride, 0)
      : getDayCutoffHour();
    return cutoff > 0 && dt.getHours() < cutoff;
  }
  const currentYM = () => `${state.y}-${String(state.m + 1).padStart(2, '0')}`;
  const goalYM = g => g.ym || currentYM();

  function getGoal(id) {
    return state.goals.find(g => g.id === id) || (id ? { id, name: 'Mục tiêu chung', c: '#64748b' } : { id: '', name: 'Việc tự do', c: '#64748b' });
  }

  function isGoalCompleted(goalOrId, customState = null) {
    const srcState = customState || state;
    const gid = (goalOrId && typeof goalOrId === 'object') ? goalOrId.id : goalOrId;
    if (!gid) return false;
    const goalTasks = (srcState.tasks || []).filter(t => t.g === gid);
    return goalTasks.length > 0 && goalTasks.every(t => t.s === 'done');
  }

  function getTaskColor(taskOrId) {
    if (!taskOrId) return '#10b981';
    const task = typeof taskOrId === 'object' ? taskOrId : getTask(taskOrId);
    if (!task) return '#10b981';
    // If task belongs to any goal, it MUST strictly inherit that goal's color
    if (task.g) {
      const g = getGoal(task.g);
      if (g && g.c) return g.c;
      return '#64748b';
    }
    // Only free tasks can use a custom color
    return task.c || '#10b981';
  }

  function getPhase(phaseId) {
    return (state.phases || []).find(p => p.id === phaseId) || null;
  }

  function getGoalPhases(goalId) {
    return (state.phases || []).filter(p => p.g === goalId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  function getTask(id) {
    return state.tasks.find(t => t.id === Number(id)) || null;
  }

  function getVisibleTasks() {
    return state.tasks;
  }

  function weeksInMonth(y, m) {
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));

    const weeks = [];
    let current = new Date(start);
    while (current <= last) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
      weeks.push(week);
    }
    return weeks;
  }

  function calculateWeekStats(weekDays) {
    const isoDays = weekDays.map(iso);
    const ts = state.tasks.filter(t => isoDays.includes(t.d));
    const done = ts.filter(t => t.s === 'done').length;
    const pct = ts.length ? Math.round((100 * done) / ts.length) : 0;
    return { ts, done, total: ts.length, pct };
  }

  function getDaysRemaining(targetDateStr) {
    if (!targetDateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetDateStr + 'T00:00:00');
    target.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - today.getTime();
    return Math.round(diffTime / (1000 * 3600 * 24));
  }

  function calcMonthsDiff(startYM, endYM) {
    if (!startYM || !endYM || !/^\d{4}-\d{2}$/.test(startYM) || !/^\d{4}-\d{2}$/.test(endYM)) return 0;
    const [sy, sm] = startYM.split('-').map(Number);
    const [ey, em] = endYM.split('-').map(Number);
    return Math.max(0, (ey - sy) * 12 + (em - sm));
  }

  function processGoals(targetYM = currentYM()) {
    const result = [];
    state.goals.forEach(g => {
      if (!g || !g.id) return;
      const originYM = goalYM(g);
      const goalTasks = state.tasks.filter(t => t.g === g.id);
      const doneCount = goalTasks.filter(t => t.s === 'done').length;
      const totalCount = goalTasks.length;
      const pct = totalCount ? Math.round((100 * doneCount) / totalCount) : 0;
      const examTasks = goalTasks.filter(t => t.isExam && (t.deadline || t.d));
      const examCount = examTasks.length;
      const completedExamCount = examTasks.filter(t => t.s === 'done').length;
      const unscheduledCount = goalTasks.filter(t => !t.d).length;
      const isCompleted = totalCount > 0 && doneCount === totalCount;

      const isOwnMonth = originYM === targetYM;
      const isCarriedOver = originYM < targetYM && !isCompleted && (totalCount > 0 || !g.id.startsWith('g_misc_'));
      if (!isOwnMonth && !isCarriedOver) return;

      let completedYM = originYM;
      let isCompletedLate = false;
      if (isCompleted) {
        const finishYMs = goalTasks.map(t => getTaskCompletionAnalysis(t, originYM).finishYM).filter(Boolean);
        if (g.completedYM) finishYMs.push(g.completedYM);
        if (g.completedAt) finishYMs.push(g.completedAt.slice(0, 7));
        finishYMs.sort();
        const maxYM = finishYMs.length > 0 ? finishYMs[finishYMs.length - 1] : originYM;
        completedYM = maxYM;
        isCompletedLate = Boolean(maxYM && maxYM > originYM);
      }

      result.push({
        goal: g,
        doneCount,
        totalCount,
        pct,
        examCount,
        completedExamCount,
        unscheduledCount,
        isCompleted,
        isCarriedOver,
        originYM,
        isCompletedLate,
        completedYM
      });
    });

    result.sort((a, b) => {
      if (a.isCarriedOver !== b.isCarriedOver) return a.isCarriedOver ? 1 : -1;
      if (a.isCarriedOver && b.isCarriedOver) return a.originYM.localeCompare(b.originYM);
      return 0;
    });

    return result;
  }

  function processMilestones(targetYM = currentYM()) {
    const actualYM = formatIsoDate(new Date()).slice(0, 7);
    const isViewingActualMonth = targetYM === actualYM;
    const examTasks = state.tasks.filter(t => {
      if (!t || !t.isExam) return false;
      const milestoneDate = t.deadline || t.d;
      if (!milestoneDate || !/^\d{4}-\d{2}/.test(String(milestoneDate))) return false;
      const originYM = String(milestoneDate).slice(0, 7);
      const isDone = t.s === 'done';
      if (originYM === targetYM) return true;
      // Completed milestones strictly stay visible inside their own month
      if (isDone) return false;
      // Incomplete milestones stay visible in the current calendar month even when from another month,
      // and carry forward from earlier months into subsequent viewed months
      return isViewingActualMonth || originYM < targetYM;
    });
    return [...examTasks].sort((a, b) => {
      const aDone = a.s === 'done';
      const bDone = b.s === 'done';
      if (aDone !== bDone) return aDone ? 1 : -1;

      const da = getDaysRemaining(a.deadline || a.d);
      const db = getDaysRemaining(b.deadline || b.d);
      if (da >= 0 && db >= 0) return da - db;
      if (da < 0 && db < 0) return db - da;
      return da >= 0 ? -1 : 1;
    }).map(t => {
      const milestoneDate = String(t.deadline || t.d);
      const originYM = milestoneDate.slice(0, 7);
      const isDone = t.s === 'done';
      const completionInfo = isDone ? getTaskCompletionAnalysis(t, originYM) : null;
      return {
        task: t,
        daysRemaining: getDaysRemaining(milestoneDate),
        originYM,
        targetYM,
        isCarriedOver: originYM !== targetYM,
        isFromPastMonth: originYM < targetYM,
        isFromFutureMonth: originYM > targetYM,
        completedYM: completionInfo ? (t.completedYM || completionInfo.finishYM || '') : '',
        isCompletedLate: completionInfo ? completionInfo.isCompletedLate : false
      };
    });
  }

  function getCompletedGoalsArchive(filterYM = 'all', customState = null) {
    const srcState = customState || state;
    const allArchivedGoals = [];

    (srcState.goals || []).forEach(g => {
      if (!g || !g.id) return;
      const goalTasks = (srcState.tasks || []).filter(t => t.g === g.id);
      const totalCount = goalTasks.length;
      const doneCount = goalTasks.filter(t => t.s === 'done').length;
      if (totalCount === 0 || doneCount !== totalCount) return;

      const ym = g.ym || `${srcState.y}-${String((srcState.m ?? 0) + 1).padStart(2, '0')}`;
      const phases = (srcState.phases || []).filter(p => p.g === g.id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const phaseMap = new Map(phases.map(p => [p.id, p]));
      const difficultyCounts = { HARD: 0, MEDIUM: 0, EASY: 0 };
      let plannedMin = 0;
      let actualMin = 0;

      const enrichedTasks = goalTasks.map(t => {
        const prio = normalizePriority(t.priority);
        difficultyCounts[prio] = (difficultyCounts[prio] || 0) + 1;
        const est = Math.max(5, Number(t.min) || (PRIORITIES[prio]?.defaultMin || 45));
        let act = Number(t.actualMin) || 0;
        if (act === 0 && t.dailyActualMin && typeof t.dailyActualMin === 'object') {
          act = Object.values(t.dailyActualMin).reduce((s, v) => s + (Number(v) || 0), 0);
        }
        plannedMin += est;
        actualMin += act;

        const phaseObj = t.phaseId ? phaseMap.get(t.phaseId) : null;
        const completionInfo = getTaskCompletionAnalysis(t, ym);
        return {
          id: t.id,
          title: t.title,
          d: t.d || '',
          deadline: t.deadline || (t.isExam ? (t.d || '') : ''),
          completedAt: t.completedAt || null,
          completedYM: t.completedYM || completionInfo.finishYM || null,
          finishDate: completionInfo.finishDate,
          finishYM: completionInfo.finishYM,
          isCompletedLate: completionInfo.isCompletedLate,
          isExam: !!t.isExam,
          priority: prio,
          tag: t.tag || '',
          phaseId: t.phaseId || '',
          phaseName: phaseObj ? phaseObj.name : '',
          min: est,
          actualMin: act
        };
      });

      const completedMilestones = enrichedTasks
        .filter(t => t.isExam)
        .sort((a, b) => String(a.deadline || a.d || '').localeCompare(String(b.deadline || b.d || '')));

      const lateTasks = enrichedTasks
        .filter(t => t.isCompletedLate)
        .sort((a, b) => {
          if (a.isExam !== b.isExam) return a.isExam ? -1 : 1;
          return String(b.finishDate || b.finishYM || '').localeCompare(String(a.finishDate || a.finishYM || ''));
        });
      const lateMilestones = lateTasks.filter(t => t.isExam);
      const lateRegularTasks = lateTasks.filter(t => !t.isExam);

      const goalFinishYMs = [
        typeof g.completedYM === 'string' ? g.completedYM : '',
        (typeof g.completedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.completedAt)) ? g.completedAt.slice(0, 7) : '',
        ...enrichedTasks.map(t => t.finishYM)
      ].filter(x => x && /^\d{4}-\d{2}$/.test(x)).sort();
      const completedYM = goalFinishYMs.length > 0 ? goalFinishYMs[goalFinishYMs.length - 1] : ym;
      const isCompletedLate = lateTasks.length > 0 || (completedYM > ym);
      const isOnTime = !isCompletedLate;
      const lateTargetYM = isCompletedLate
        ? ([completedYM, ...lateTasks.map(t => t.finishYM)].filter(x => x && x > ym).sort().pop() || completedYM)
        : null;
      const monthsDelayed = lateTargetYM ? calcMonthsDiff(ym, lateTargetYM) : 0;
      const lateMinutes = lateTasks.reduce((s, t) => s + t.actualMin, 0);

      const phaseBreakdown = phases.map(p => {
        const pTasks = enrichedTasks.filter(t => t.phaseId === p.id);
        return {
          id: p.id,
          name: p.name,
          description: p.description || '',
          taskCount: pTasks.length,
          milestoneCount: pTasks.filter(t => t.isExam).length,
          lateCount: pTasks.filter(t => t.isCompletedLate).length,
          plannedMin: pTasks.reduce((s, t) => s + t.min, 0),
          actualMin: pTasks.reduce((s, t) => s + t.actualMin, 0)
        };
      });
      const unassignedTasks = enrichedTasks.filter(t => !t.phaseId || !phaseMap.has(t.phaseId));
      if (unassignedTasks.length > 0 && phases.length > 0) {
        phaseBreakdown.push({
          id: 'unassigned',
          name: 'Chưa phân giai đoạn',
          description: '',
          taskCount: unassignedTasks.length,
          milestoneCount: unassignedTasks.filter(t => t.isExam).length,
          lateCount: unassignedTasks.filter(t => t.isCompletedLate).length,
          plannedMin: unassignedTasks.reduce((s, t) => s + t.min, 0),
          actualMin: unassignedTasks.reduce((s, t) => s + t.actualMin, 0)
        });
      }

      const efficiencyPct = plannedMin > 0 ? Math.round((actualMin / plannedMin) * 100) : 0;

      allArchivedGoals.push({
        goal: g,
        ym,
        completedAt: g.completedAt || null,
        completedYM,
        isOnTime,
        isCompletedLate,
        lateTargetYM,
        monthsDelayed,
        totalCount,
        doneCount,
        onTimeTasksCount: totalCount - lateTasks.length,
        lateCount: lateTasks.length,
        lateMilestoneCount: lateMilestones.length,
        lateTasks,
        lateMilestones,
        lateRegularTasks,
        lateMinutes,
        milestoneCount: completedMilestones.length,
        completedMilestoneCount: completedMilestones.length,
        completedMilestones,
        tasks: enrichedTasks,
        phases,
        phaseBreakdown,
        plannedMin,
        actualMin,
        timeDeltaMin: actualMin - plannedMin,
        efficiencyPct,
        difficultyCounts
      });
    });

    // Sort newest goal month first, then newest completedAt
    allArchivedGoals.sort((a, b) => {
      const ymCmp = b.ym.localeCompare(a.ym);
      if (ymCmp !== 0) return ymCmp;
      return String(b.completedAt || '').localeCompare(String(a.completedAt || ''));
    });

    // Aggregate per-month breakdown across all completed goals
    const monthBuckets = new Map();
    allArchivedGoals.forEach(item => {
      if (!monthBuckets.has(item.ym)) {
        monthBuckets.set(item.ym, {
          ym: item.ym,
          goalCount: 0,
          onTimeCount: 0,
          lateCount: 0,
          milestoneCount: 0,
          taskCount: 0,
          actualMin: 0,
          plannedMin: 0
        });
      }
      const b = monthBuckets.get(item.ym);
      b.goalCount += 1;
      if (item.isOnTime) b.onTimeCount += 1;
      else b.lateCount += 1;
      b.milestoneCount += item.completedMilestoneCount;
      b.taskCount += item.totalCount;
      b.actualMin += item.actualMin;
      b.plannedMin += item.plannedMin;
    });

    const months = Array.from(monthBuckets.values()).sort((a, b) => b.ym.localeCompare(a.ym));
    const normFilter = filterYM && filterYM !== 'all' ? String(filterYM) : 'all';
    const filteredGoals = normFilter === 'all'
      ? allArchivedGoals
      : allArchivedGoals.filter(item => item.ym === normFilter);

    const onTimeGoalsCount = filteredGoals.filter(item => item.isOnTime).length;
    const lateGoalsCount = filteredGoals.filter(item => item.isCompletedLate).length;
    const summary = {
      totalGoals: filteredGoals.length,
      onTimeGoalsCount,
      lateGoalsCount,
      onTimeRatePct: filteredGoals.length > 0 ? Math.round((onTimeGoalsCount / filteredGoals.length) * 100) : 0,
      totalLateTasksCount: filteredGoals.reduce((s, item) => s + item.lateCount, 0),
      totalLateMilestonesCount: filteredGoals.reduce((s, item) => s + item.lateMilestoneCount, 0),
      totalCompletedMilestones: filteredGoals.reduce((s, item) => s + item.completedMilestoneCount, 0),
      goalsWithMilestonesCount: filteredGoals.filter(item => item.completedMilestoneCount > 0).length,
      totalTasks: filteredGoals.reduce((s, item) => s + item.totalCount, 0),
      totalActualMin: filteredGoals.reduce((s, item) => s + item.actualMin, 0),
      totalPlannedMin: filteredGoals.reduce((s, item) => s + item.plannedMin, 0),
      efficiencyPct: 0,
      activeMonthsCount: new Set(filteredGoals.map(item => item.ym)).size,
      avgMilestonesPerGoal: 0,
      avgActualMinPerGoal: 0,
      difficultyCounts: { HARD: 0, MEDIUM: 0, EASY: 0 }
    };

    filteredGoals.forEach(item => {
      summary.difficultyCounts.HARD += item.difficultyCounts.HARD || 0;
      summary.difficultyCounts.MEDIUM += item.difficultyCounts.MEDIUM || 0;
      summary.difficultyCounts.EASY += item.difficultyCounts.EASY || 0;
    });
    if (summary.totalPlannedMin > 0) {
      summary.efficiencyPct = Math.round((summary.totalActualMin / summary.totalPlannedMin) * 100);
    }
    if (summary.totalGoals > 0) {
      summary.avgMilestonesPerGoal = Number((summary.totalCompletedMilestones / summary.totalGoals).toFixed(1));
      summary.avgActualMinPerGoal = Math.round(summary.totalActualMin / summary.totalGoals);
    }

    return {
      allCompletedGoalsCount: allArchivedGoals.length,
      filterYM: normFilter,
      months,
      summary,
      goals: filteredGoals
    };
  }

  // --- TOP 3 MOST IMPORTANT TASKS ("3 THINGS") & 3/3 WIN STREAK ---
  const TOP3_MAX_SLOTS = 3;

  function normalizeDailyTop3(rawMap, tasksList = state.tasks) {
    if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return {};
    const validIds = new Set((Array.isArray(tasksList) ? tasksList : []).map(t => Number(t.id)));
    const normalized = {};
    Object.entries(rawMap).forEach(([dateKey, rawIds]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(rawIds)) return;
      const clean = [];
      for (const rawId of rawIds) {
        const numId = Number(rawId);
        if (!Number.isFinite(numId) || !validIds.has(numId) || clean.includes(numId)) continue;
        clean.push(numId);
        if (clean.length >= TOP3_MAX_SLOTS) break;
      }
      if (clean.length > 0) {
        normalized[dateKey] = clean;
      }
    });
    return normalized;
  }

  function cleanupTaskFromTop3Map(taskId) {
    if (!state.dailyTop3ByDate || typeof state.dailyTop3ByDate !== 'object') {
      state.dailyTop3ByDate = {};
      return false;
    }
    const numId = Number(taskId);
    let modified = false;
    Object.keys(state.dailyTop3ByDate).forEach(dateKey => {
      const list = Array.isArray(state.dailyTop3ByDate[dateKey]) ? state.dailyTop3ByDate[dateKey] : [];
      const next = list.filter(id => Number(id) !== numId);
      if (next.length !== list.length) {
        modified = true;
        if (next.length > 0) state.dailyTop3ByDate[dateKey] = next;
        else delete state.dailyTop3ByDate[dateKey];
      }
    });
    return modified;
  }

  function getLogicalTodayIso(refDate = new Date()) {
    return (typeof getEffectiveIsoDate === 'function') ? getEffectiveIsoDate(refDate) : iso(refDate);
  }

  function getTop3IdsForDate(dateIso = getLogicalTodayIso()) {
    if (!state.dailyTop3ByDate || typeof state.dailyTop3ByDate !== 'object') {
      state.dailyTop3ByDate = {};
    }
    const rawIds = Array.isArray(state.dailyTop3ByDate[dateIso]) ? state.dailyTop3ByDate[dateIso] : [];
    const validIds = [];
    for (const id of rawIds) {
      const numId = Number(id);
      if (validIds.includes(numId)) continue;
      if (getTask(numId)) validIds.push(numId);
      if (validIds.length >= TOP3_MAX_SLOTS) break;
    }
    return validIds;
  }

  function getTaskTop3Slot(taskId, refDate = new Date()) {
    const numId = Number(taskId);
    const ids = getTop3IdsForDate(getLogicalTodayIso(refDate));
    const idx = ids.indexOf(numId);
    return idx === -1 ? 0 : idx + 1;
  }

  function isTaskInTodayTop3(taskId, refDate = new Date()) {
    return getTaskTop3Slot(taskId, refDate) > 0;
  }

  function getTodayTop3(refDate = new Date()) {
    const todayIso = getLogicalTodayIso(refDate);
    const ids = getTop3IdsForDate(todayIso);
    const tasks = ids.map(id => getTask(id)).filter(Boolean);
    const doneCount = tasks.filter(t => t.s === 'done').length;
    const totalCount = tasks.length;

    const effToday = (typeof getEffectiveDate === 'function') ? getEffectiveDate(refDate) : new Date(refDate);
    const yesterdayDate = new Date(effToday.getFullYear(), effToday.getMonth(), effToday.getDate() - 1);
    const yesterdayIso = iso(yesterdayDate);
    const todaySet = new Set(ids);
    const yesterdayIds = getTop3IdsForDate(yesterdayIso);
    const leftoverYesterdayTasks = yesterdayIds
      .map(id => getTask(id))
      .filter(t => t && t.s !== 'done' && !todaySet.has(t.id));

    return {
      dateIso: todayIso,
      maxSlots: TOP3_MAX_SLOTS,
      ids,
      tasks,
      doneCount,
      totalCount,
      remainingSlots: Math.max(0, TOP3_MAX_SLOTS - totalCount),
      isFull: totalCount >= TOP3_MAX_SLOTS,
      isAllDone: totalCount === TOP3_MAX_SLOTS && doneCount === TOP3_MAX_SLOTS,
      yesterdayIso,
      leftoverYesterdayTasks
    };
  }

  function pinTaskToTop3(taskId, replaceTaskId = null, dateIso = getLogicalTodayIso()) {
    const numId = Number(taskId);
    const task = getTask(numId);
    if (!task) return { ok: false, reason: 'not_found' };

    if (!state.dailyTop3ByDate || typeof state.dailyTop3ByDate !== 'object') {
      state.dailyTop3ByDate = {};
    }
    const ids = getTop3IdsForDate(dateIso);
    const calTodayIso = iso(new Date());
    const attachDate = dateIso === calTodayIso || !task.d ? calTodayIso : task.d;

    if (ids.includes(numId)) {
      if (!task.d) {
        if (task.isExam) {
          const check = validateMilestoneMonth(task, attachDate.slice(0, 7));
          if (!check.valid) return { ok: false, reason: 'milestone_month_mismatch', message: check.message };
        }
        task.d = attachDate;
        save();
        notifyIPC();
        notify('TOP3_UPDATED', { dateIso, action: 'pin', taskId: numId });
      }
      return { ok: true, status: 'already_pinned', ids, slot: ids.indexOf(numId) + 1, task };
    }

    const repId = (replaceTaskId !== null && replaceTaskId !== undefined && replaceTaskId !== '') ? Number(replaceTaskId) : null;
    if (repId !== null) {
      const repIdx = ids.indexOf(repId);
      if (repIdx === -1) return { ok: false, reason: 'replace_target_missing' };
      if (!task.d && task.isExam) {
        const check = validateMilestoneMonth(task, attachDate.slice(0, 7));
        if (!check.valid) return { ok: false, reason: 'milestone_month_mismatch', message: check.message };
      }
      ids[repIdx] = numId;
    } else if (ids.length >= TOP3_MAX_SLOTS) {
      return {
        ok: false,
        reason: 'full',
        ids,
        tasks: ids.map(id => getTask(id)).filter(Boolean),
        candidateTask: task
      };
    } else {
      if (!task.d && task.isExam) {
        const check = validateMilestoneMonth(task, attachDate.slice(0, 7));
        if (!check.valid) return { ok: false, reason: 'milestone_month_mismatch', message: check.message };
      }
      ids.push(numId);
    }

    if (!task.d) {
      task.d = attachDate;
    }
    state.dailyTop3ByDate[dateIso] = ids;

    const firstUnfinished = ids.map(id => getTask(id)).find(t => t && t.s !== 'done');
    if (firstUnfinished) {
      state.focusedTaskId = firstUnfinished.id;
    }

    save();
    notifyIPC();
    notify('TOP3_UPDATED', {
      dateIso,
      action: repId !== null ? 'replace' : 'pin',
      taskId: numId,
      replacedTaskId: repId,
      slot: ids.indexOf(numId) + 1
    });
    return {
      ok: true,
      action: repId !== null ? 'replaced' : 'pinned',
      ids,
      slot: ids.indexOf(numId) + 1,
      task
    };
  }

  function unpinTaskFromTop3(taskId, dateIso = getLogicalTodayIso()) {
    const numId = Number(taskId);
    const ids = getTop3IdsForDate(dateIso);
    const next = ids.filter(id => id !== numId);
    if (next.length === ids.length) return false;

    if (!state.dailyTop3ByDate || typeof state.dailyTop3ByDate !== 'object') {
      state.dailyTop3ByDate = {};
    }
    if (next.length > 0) {
      state.dailyTop3ByDate[dateIso] = next;
    } else {
      delete state.dailyTop3ByDate[dateIso];
    }

    if (state.focusedTaskId === numId) {
      const fallback = next.map(id => getTask(id)).find(t => t && t.s !== 'done');
      state.focusedTaskId = fallback ? fallback.id : null;
    }

    save();
    notifyIPC();
    notify('TOP3_UPDATED', { dateIso, action: 'unpin', taskId: numId });
    return true;
  }

  function toggleTaskInTodayTop3(taskId, replaceTaskId = null, dateIso = getLogicalTodayIso()) {
    const numId = Number(taskId);
    const ids = getTop3IdsForDate(dateIso);
    if (ids.includes(numId) && (replaceTaskId === null || replaceTaskId === undefined || replaceTaskId === '')) {
      const removed = unpinTaskFromTop3(numId, dateIso);
      return { ok: removed, action: 'unpinned', ids: getTop3IdsForDate(dateIso) };
    }
    return pinTaskToTop3(numId, replaceTaskId, dateIso);
  }

  function reorderTop3Task(taskId, dir, dateIso = getLogicalTodayIso()) {
    const numId = Number(taskId);
    const ids = getTop3IdsForDate(dateIso);
    if (ids.length <= 1) return false;
    const idx = ids.indexOf(numId);
    const targetIdx = idx + Number(dir || 0);
    if (idx === -1 || targetIdx < 0 || targetIdx >= ids.length) return false;

    const temp = ids[idx];
    ids[idx] = ids[targetIdx];
    ids[targetIdx] = temp;
    state.dailyTop3ByDate[dateIso] = ids;

    const firstUnfinished = ids.map(id => getTask(id)).find(t => t && t.s !== 'done');
    if (firstUnfinished) {
      state.focusedTaskId = firstUnfinished.id;
    }

    save();
    notifyIPC();
    notify('TOP3_UPDATED', { dateIso, action: 'reorder', ids });
    return true;
  }

  function swapTop3Tasks(idA, idB, dateIso = getLogicalTodayIso()) {
    const numA = Number(idA);
    const numB = Number(idB);
    if (numA === numB) return false;
    const ids = getTop3IdsForDate(dateIso);
    const idxA = ids.indexOf(numA);
    const idxB = ids.indexOf(numB);
    if (idxA === -1 || idxB === -1) return false;

    const [moved] = ids.splice(idxA, 1);
    ids.splice(idxB, 0, moved);
    state.dailyTop3ByDate[dateIso] = ids;

    const firstUnfinished = ids.map(id => getTask(id)).find(t => t && t.s !== 'done');
    if (firstUnfinished) {
      state.focusedTaskId = firstUnfinished.id;
    }

    save();
    notifyIPC();
    notify('TOP3_UPDATED', { dateIso, action: 'reorder', ids });
    return true;
  }

  function carryYesterdayTop3ToToday(refDate = new Date()) {
    const summary = getTodayTop3(refDate);
    if (!summary.remainingSlots || summary.leftoverYesterdayTasks.length === 0) {
      return { addedCount: 0, remainingSlots: summary.remainingSlots };
    }
    let added = 0;
    for (const candidate of summary.leftoverYesterdayTasks) {
      if (added >= summary.remainingSlots) break;
      const res = pinTaskToTop3(candidate.id, null, summary.dateIso);
      if (res && res.ok) added++;
    }
    return { addedCount: added, remainingSlots: Math.max(0, summary.remainingSlots - added) };
  }

  function computeTop3StreakSummary(refDate = new Date()) {
    const settings = normalizeStreakSettings(state.streakSettings);
    const restDays = settings.restDays || [];
    const today = getEffectiveDate(refDate, settings.dayCutoffHour);
    const todayIso = iso(today);
    const map = normalizeDailyTop3(state.dailyTop3ByDate, state.tasks);
    const historyByDate = {};

    Object.entries(map).forEach(([dateIso, ids]) => {
      const validTasks = ids.map(id => getTask(id)).filter(Boolean);
      const totalCount = validTasks.length;
      const doneCount = validTasks.filter(t => t.s === 'done').length;
      const isWin = totalCount === TOP3_MAX_SLOTS && doneCount === TOP3_MAX_SLOTS;
      historyByDate[dateIso] = { dateIso, ids: validTasks.map(t => t.id), totalCount, doneCount, isWin };
    });

    const sortedPastOrTodayDates = Object.keys(historyByDate).filter(d => d <= todayIso).sort();
    let perfectDaysTotal = 0;
    let plannedDaysTotal = sortedPastOrTodayDates.length;
    sortedPastOrTodayDates.forEach(d => {
      if (historyByDate[d].isWin) perfectDaysTotal++;
    });

    let running = 0;
    let bestWinStreak = 0;
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

    if (sortedPastOrTodayDates.length > 0 && sortedPastOrTodayDates[0] <= iso(yesterday)) {
      const startParts = sortedPastOrTodayDates[0].split('-').map(Number);
      const cursor = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      while (cursor <= yesterday) {
        const dIso = iso(cursor);
        const rec = historyByDate[dIso];
        if (rec && rec.isWin) {
          running++;
          if (running > bestWinStreak) bestWinStreak = running;
        } else if (running > 0 && restDays.includes(cursor.getDay())) {
          // Rest days preserve momentum without inflating win count
        } else {
          running = 0;
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const todayRec = historyByDate[todayIso] || { dateIso: todayIso, ids: [], totalCount: 0, doneCount: 0, isWin: false };
    const currentWinStreak = todayRec.isWin ? running + 1 : running;
    if (currentWinStreak > bestWinStreak) bestWinStreak = currentWinStreak;

    return {
      todayIso,
      todayDoneCount: todayRec.doneCount,
      todayTotalCount: todayRec.totalCount,
      todayIsWin: todayRec.isWin,
      currentWinStreak,
      bestWinStreak,
      perfectDaysTotal,
      plannedDaysTotal,
      historyByDate
    };
  }

  function processDailyTasks() {
    const todayIso = iso(new Date());
    const top3Ids = getTop3IdsForDate(getLogicalTodayIso(new Date()));
    const top3IndexMap = new Map(top3Ids.map((id, idx) => [id, idx]));
    const todayTasks = state.tasks
      .filter(t => t.d === todayIso || top3IndexMap.has(t.id))
      .sort((a, b) => {
        // 1. Status: unfinished tasks come before finished tasks
        const aDone = a.s === 'done';
        const bDone = b.s === 'done';
        if (aDone !== bDone) return aDone ? 1 : -1;

        // 1.5 Top 3 pinned tasks take priority before regular tasks
        const aTop3 = top3IndexMap.has(a.id) ? top3IndexMap.get(a.id) : 99;
        const bTop3 = top3IndexMap.has(b.id) ? top3IndexMap.get(b.id) : 99;
        if (aTop3 !== bTop3) return aTop3 - bTop3;

        // 2. Explicitly pinned focus task is #1 among unfinished tasks
        if (state.focusedTaskId) {
          if (a.id === state.focusedTaskId) return -1;
          if (b.id === state.focusedTaskId) return 1;
        }

        // 3. User manual daily order
        const hasA = Number.isFinite(a.dailyOrder);
        const hasB = Number.isFinite(b.dailyOrder);
        if (hasA && hasB && a.dailyOrder !== b.dailyOrder) {
          return a.dailyOrder - b.dailyOrder;
        }
        if (hasA && !hasB) return -1;
        if (!hasA && hasB) return 1;

        // 4. Priority rank (HARD > MEDIUM > EASY)
        const pDiff = (PRIORITIES[a.priority]?.rank ?? 1) - (PRIORITIES[b.priority]?.rank ?? 1);
        if (pDiff !== 0) return pDiff;

        // 5. Scheduled start time
        if (a.startTime && b.startTime && a.startTime !== b.startTime) {
          return a.startTime.localeCompare(b.startTime);
        }
        if (a.startTime && !b.startTime) return -1;
        if (!a.startTime && b.startTime) return 1;

        // 6. Stepper goal order or id
        return (a.order ?? a.id ?? 0) - (b.order ?? b.id ?? 0);
      });

    const activeNodesByGoal = {};
    state.goals.forEach(g => {
      const gTasks = getGoalTasks(g.id);
      let activeIdx = gTasks.findIndex(t => t.s !== 'done');
      if (activeIdx === -1) activeIdx = Math.max(0, gTasks.length - 1);
      activeNodesByGoal[g.id] = { activeTask: gTasks[activeIdx] || null, activeIdx };
    });

    return { todayIso, todayTasks, activeNodesByGoal };
  }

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

  // --- CROSS-MONTH STREAK ENGINE (GOAL THRESHOLD, FREEZE SHIELD, REST DAYS) ---
  function getAllDailyMinutesMap(tasksList = state.tasks, habitsList = undefined) {
    const map = {};
    (tasksList || []).forEach(t => {
      if (!t) return;
      if (t.dailyActualMin && typeof t.dailyActualMin === 'object' && Object.keys(t.dailyActualMin).length > 0) {
        Object.entries(t.dailyActualMin).forEach(([dateStr, mins]) => {
          const m = Math.max(0, Number(mins) || 0);
          if (m > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            map[dateStr] = (map[dateStr] || 0) + m;
          }
        });
      } else if (t.d && /^\d{4}-\d{2}-\d{2}$/.test(t.d)) {
        const m = Math.max(0, Number(t.actualMin) || 0);
        if (m > 0) {
          map[t.d] = (map[t.d] || 0) + m;
        }
      }
    });
    const resolvedHabits = habitsList !== undefined ? habitsList : (tasksList === state.tasks ? state.habits : []);
    (resolvedHabits || []).forEach(h => {
      if (!h || !h.logs || typeof h.logs !== 'object') return;
      Object.entries(h.logs).forEach(([dateStr, log]) => {
        if (!log || typeof log !== 'object') return;
        const m = Math.max(0, Number(log.min) || 0);
        if (m > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          map[dateStr] = (map[dateStr] || 0) + m;
        }
      });
    });
    return map;
  }

  function buildGoalTimeline(settings) {
    return Object.entries(settings.goalHistory || {})
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, goal]) => ({ date, goal }));
  }

  function resolveGoalForDate(dateIso, timeline, fallbackGoal) {
    if (Array.isArray(timeline) && timeline.length > 0 && dateIso) {
      for (let i = timeline.length - 1; i >= 0; i--) {
        if (timeline[i].date <= dateIso) {
          return timeline[i].goal;
        }
      }
    }
    return fallbackGoal;
  }

  function getStreakGoalForDate(dateIso, customSettings = state.streakSettings) {
    const settings = normalizeStreakSettings(customSettings);
    const timeline = buildGoalTimeline(settings);
    return resolveGoalForDate(dateIso, timeline, settings.dailyGoalMin);
  }

  function calculateStreakSummary(tasksList = state.tasks, customSettings = state.streakSettings, refDate = new Date(), habitsList = undefined) {
    const settings = normalizeStreakSettings(customSettings);
    const goalTimeline = buildGoalTimeline(settings);
    const restDays = settings.restDays;
    const maxFreezes = 2;

    const today = getEffectiveDate(refDate, settings.dayCutoffHour);
    const todayIso = iso(today);
    const currentHour = refDate.getHours();
    const isLateDayWindow = currentHour >= 20 || (settings.dayCutoffHour > 0 && currentHour < settings.dayCutoffHour);
    const todayGoalMin = resolveGoalForDate(todayIso, goalTimeline, settings.dailyGoalMin);

    const dailyMinsMap = getAllDailyMinutesMap(tasksList, habitsList);
    const activeDates = Object.keys(dailyMinsMap).filter(d => d <= todayIso).sort();

    let runningStreak = 0;
    let bestStreak = 0;
    let freezesAvailable = 0;
    let daysTowardsNextFreeze = 0;
    const dayStatusByDate = {};
    const dayGoalByDate = {};

    if (activeDates.length > 0) {
      const startParts = activeDates[0].split('-').map(Number);
      const cursor = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

      while (cursor <= yesterday) {
        const dIso = iso(cursor);
        const dow = cursor.getDay();
        const mins = dailyMinsMap[dIso] || 0;
        const dayGoalMin = resolveGoalForDate(dIso, goalTimeline, settings.dailyGoalMin);
        dayGoalByDate[dIso] = dayGoalMin;

        if (mins >= dayGoalMin) {
          runningStreak++;
          if (runningStreak > bestStreak) bestStreak = runningStreak;
          dayStatusByDate[dIso] = 'kept';

          daysTowardsNextFreeze++;
          if (daysTowardsNextFreeze >= 7) {
            daysTowardsNextFreeze = 0;
            if (freezesAvailable < maxFreezes) freezesAvailable++;
          }
        } else if (runningStreak > 0) {
          if (restDays.includes(dow)) {
            dayStatusByDate[dIso] = 'rest';
          } else if (freezesAvailable > 0) {
            freezesAvailable--;
            dayStatusByDate[dIso] = 'frozen';
          } else {
            runningStreak = 0;
            daysTowardsNextFreeze = 0;
            dayStatusByDate[dIso] = mins > 0 ? 'partial' : 'missed';
          }
        } else {
          if (restDays.includes(dow)) {
            dayStatusByDate[dIso] = 'rest';
          } else {
            dayStatusByDate[dIso] = mins > 0 ? 'partial' : 'missed';
          }
        }

        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const todayMin = dailyMinsMap[todayIso] || 0;
    const todayDow = today.getDay();
    const isTodayRest = restDays.includes(todayDow);
    const keptToday = todayMin >= todayGoalMin;
    dayGoalByDate[todayIso] = todayGoalMin;
    let currentStreak = runningStreak;
    let freezeEarnedToday = false;

    if (keptToday) {
      currentStreak = runningStreak + 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      dayStatusByDate[todayIso] = 'kept';
      daysTowardsNextFreeze++;
      if (daysTowardsNextFreeze >= 7) {
        daysTowardsNextFreeze = 0;
        if (freezesAvailable < maxFreezes) {
          freezesAvailable++;
          freezeEarnedToday = true;
        }
      }
    } else if (isTodayRest) {
      dayStatusByDate[todayIso] = 'rest';
    } else {
      dayStatusByDate[todayIso] = todayMin > 0 ? 'partial' : 'pending';
    }

    let status = 'start';
    if (keptToday) {
      status = 'active';
    } else if (isTodayRest) {
      status = 'rest_today';
    } else if (currentStreak > 0) {
      status = isLateDayWindow ? 'at_risk' : 'pending';
    }

    const weekOffset = (todayDow + 6) % 7;
    const weekMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekOffset);
    const DOW_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekMonday.getFullYear(), weekMonday.getMonth(), weekMonday.getDate() + i);
      const dIso = iso(d);
      const dDow = d.getDay();
      const mins = dailyMinsMap[dIso] || 0;
      const dayGoalMin = resolveGoalForDate(dIso, goalTimeline, settings.dailyGoalMin);
      let cellStatus = dayStatusByDate[dIso];
      if (!cellStatus) {
        if (dIso > todayIso) {
          cellStatus = restDays.includes(dDow) ? 'future_rest' : 'future';
        } else if (restDays.includes(dDow)) {
          cellStatus = 'rest';
        } else {
          cellStatus = mins >= dayGoalMin ? 'kept' : (mins > 0 ? 'partial' : 'missed');
        }
      }
      weekDays.push({
        dateIso: dIso,
        label: DOW_LABELS[i],
        dow: dDow,
        minutes: mins,
        goalMin: dayGoalMin,
        isToday: dIso === todayIso,
        isFuture: dIso > todayIso,
        isRestDay: restDays.includes(dDow),
        status: cellStatus
      });
    }

    const remainingMinToday = Math.max(0, todayGoalMin - todayMin);
    const todayProgressPct = Math.min(100, Math.round((todayMin / todayGoalMin) * 100));

    return {
      currentStreak,
      bestStreak,
      todayMin,
      dailyGoalMin: todayGoalMin,
      goalHistory: settings.goalHistory,
      dayCutoffHour: settings.dayCutoffHour,
      effectiveTodayIso: todayIso,
      remainingMinToday,
      todayProgressPct,
      keptToday,
      isTodayRest,
      restDays,
      freezesAvailable,
      maxFreezes,
      daysTowardsNextFreeze,
      daysToNextFreeze: 7 - daysTowardsNextFreeze,
      freezeEarnedToday,
      status,
      weekDays,
      dayStatusByDate,
      dayGoalByDate
    };
  }

  function updateStreakSettings(partial, refDate = new Date()) {
    const prev = normalizeStreakSettings(state.streakSettings);
    const src = (partial && typeof partial === 'object') ? partial : {};
    const nextCutoff = src.dayCutoffHour !== undefined
      ? normalizeDayCutoffHour(src.dayCutoffHour, prev.dayCutoffHour)
      : prev.dayCutoffHour;
    const effectiveDate = (refDate && typeof refDate.getTime === 'function' && !Number.isNaN(refDate.getTime()))
      ? getEffectiveIsoDate(refDate, nextCutoff)
      : getEffectiveIsoDate(new Date(), nextCutoff);

    const nextInput = {
      ...prev,
      ...src
    };

    if (src.dailyGoalMin !== undefined && !src.goalHistory) {
      const candidateGoal = normalizeGoalMin(src.dailyGoalMin, prev.dailyGoalMin);
      const nextHistory = { ...prev.goalHistory };
      const hasEarlierBaseline = Object.keys(nextHistory).some(d => d < effectiveDate);

      if (candidateGoal !== prev.dailyGoalMin || nextHistory[effectiveDate] !== undefined) {
        if (!hasEarlierBaseline) {
          nextHistory['0000-00-00'] = prev.dailyGoalMin;
        }
        nextHistory[effectiveDate] = candidateGoal;
        nextInput.goalHistory = nextHistory;
      }
    }

    const merged = normalizeStreakSettings(nextInput);
    state.streakSettings = merged;
    save();
    notifyIPC();
    notify('STREAK_SETTINGS_CHANGED', { streakSettings: merged });
    return merged;
  }

  function toggleStreakRestDay(dayOfWeek) {
    const dow = Number(dayOfWeek);
    if (!Number.isInteger(dow) || dow < 0 || dow > 6) return normalizeStreakSettings(state.streakSettings);
    const current = [...normalizeStreakSettings(state.streakSettings).restDays];
    const idx = current.indexOf(dow);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else if (current.length < 6) {
      current.push(dow);
    }
    return updateStreakSettings({ restDays: current });
  }

  // --- PRE-SESSION CHECKLIST (FOCUS RITUALS ENGINE & CRUD) ---
  function getFocusRituals() {
    state.focusRituals = state.focusRituals ? normalizeFocusRituals(state.focusRituals) : createDefaultFocusRituals();
    return state.focusRituals;
  }

  function getAllKnownTags() {
    const rituals = getFocusRituals();
    const map = new Map();

    Object.entries(rituals.tags || {}).forEach(([key, entry]) => {
      map.set(key, {
        key,
        label: entry.label || key,
        itemCount: Array.isArray(entry.items) ? entry.items.length : 0,
        hasCustomChecklist: Array.isArray(entry.items) && entry.items.length > 0
      });
    });

    [...(state.tasks || []), ...(state.habits || [])].forEach(t => {
      if (!t || !t.tag) return;
      const label = normalizeTag(t.tag);
      const key = normalizeTagKey(label);
      if (key && key !== 'default' && !map.has(key)) {
        map.set(key, {
          key,
          label,
          itemCount: 0,
          hasCustomChecklist: false
        });
      }
    });

    return Array.from(map.values());
  }

  function resolveTaskEffectiveTag(task) {
    if (!task) return '';
    const directTag = normalizeTag(task.tag);
    if (directTag) return directTag;

    // Auto-detect #Tag inside task title if user typed e.g. "Solve LeetCode #Coding"
    const title = typeof task.title === 'string' ? task.title : '';
    const matches = title.match(/#([a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF-]+)/g);
    if (!matches || matches.length === 0) return '';

    const rituals = getFocusRituals();
    for (const m of matches) {
      const candidate = normalizeTag(m);
      const key = normalizeTagKey(candidate);
      if (rituals.tags[key] && rituals.tags[key].items.length > 0) {
        return rituals.tags[key].label;
      }
    }
    return normalizeTag(matches[0]);
  }

  function getRitualChecklistForTask(taskOrId) {
    const rituals = getFocusRituals();
    let task = null;
    if (taskOrId && typeof taskOrId === 'object') {
      task = taskOrId;
    } else if (typeof taskOrId === 'string' && taskOrId.startsWith('habit:')) {
      task = getHabit(taskOrId);
    } else {
      task = getTask(taskOrId);
    }

    const effectiveTag = resolveTaskEffectiveTag(task);
    const tagKey = normalizeTagKey(effectiveTag);

    if (tagKey && rituals.tags[tagKey] && Array.isArray(rituals.tags[tagKey].items) && rituals.tags[tagKey].items.length > 0) {
      return {
        bucketKey: tagKey,
        label: rituals.tags[tagKey].label,
        isDefault: false,
        requestedTagLabel: effectiveTag,
        countdownSec: rituals.countdownSec,
        items: rituals.tags[tagKey].items.map(it => ({ ...it }))
      };
    }

    return {
      bucketKey: 'default',
      label: 'Mặc định',
      isDefault: true,
      requestedTagLabel: effectiveTag,
      countdownSec: rituals.countdownSec,
      items: (rituals.default || []).map(it => ({ ...it }))
    };
  }

  function saveFocusRitualsMutation(changeDetail = {}) {
    state.focusRituals = normalizeFocusRituals(state.focusRituals);
    save();
    notifyIPC();
    notify('FOCUS_RITUALS_UPDATED', { focusRituals: state.focusRituals, ...changeDetail });
    return state.focusRituals;
  }

  function getRitualBucketItemsRef(rituals, bucketKey) {
    const key = bucketKey === 'default' || !bucketKey ? 'default' : normalizeTagKey(bucketKey);
    if (key === 'default') return rituals.default;
    if (!rituals.tags[key]) return null;
    return rituals.tags[key].items;
  }

  function createRitualTag(rawTagName, seedFromDefault = false) {
    const label = normalizeTag(rawTagName);
    const key = normalizeTagKey(label);
    if (!key || key === 'default') return null;

    const rituals = getFocusRituals();
    if (!rituals.tags[key]) {
      rituals.tags[key] = {
        label,
        items: seedFromDefault
          ? rituals.default.map((it, idx) => ({
              id: `ritual_${key}_${Date.now()}_${idx}`,
              text: it.text
            }))
          : []
      };
      saveFocusRitualsMutation({ action: 'CREATE_TAG', tagKey: key });
    }
    return { key, ...rituals.tags[key] };
  }

  function deleteRitualTag(tagKey) {
    const key = normalizeTagKey(tagKey);
    if (!key || key === 'default') return false;
    const rituals = getFocusRituals();
    if (!rituals.tags[key]) return false;
    delete rituals.tags[key];
    saveFocusRitualsMutation({ action: 'DELETE_TAG', tagKey: key });
    return true;
  }

  function addRitualItem(bucketKey, text) {
    const clean = typeof text === 'string' ? text.trim().slice(0, 140) : '';
    if (!clean) return null;

    const rituals = getFocusRituals();
    const key = bucketKey === 'default' || !bucketKey ? 'default' : normalizeTagKey(bucketKey);
    let list = getRitualBucketItemsRef(rituals, key);
    if (!list && key !== 'default') {
      rituals.tags[key] = { label: normalizeTag(bucketKey), items: [] };
      list = rituals.tags[key].items;
    }
    if (!list) return null;

    const item = {
      id: `ritual_${key}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: clean
    };
    list.push(item);
    saveFocusRitualsMutation({ action: 'ADD_ITEM', bucketKey: key, item });
    return item;
  }

  function updateRitualItem(bucketKey, itemId, newText) {
    const clean = typeof newText === 'string' ? newText.trim().slice(0, 140) : '';
    if (!clean) return false;
    const rituals = getFocusRituals();
    const list = getRitualBucketItemsRef(rituals, bucketKey);
    if (!list) return false;
    const item = list.find(it => it.id === itemId);
    if (!item) return false;
    item.text = clean;
    saveFocusRitualsMutation({ action: 'UPDATE_ITEM', bucketKey, itemId });
    return true;
  }

  function deleteRitualItem(bucketKey, itemId) {
    const rituals = getFocusRituals();
    const list = getRitualBucketItemsRef(rituals, bucketKey);
    if (!list) return false;
    const idx = list.findIndex(it => it.id === itemId);
    if (idx === -1) return false;
    list.splice(idx, 1);
    saveFocusRitualsMutation({ action: 'DELETE_ITEM', bucketKey, itemId });
    return true;
  }

  function moveRitualItem(bucketKey, itemId, direction) {
    const rituals = getFocusRituals();
    const list = getRitualBucketItemsRef(rituals, bucketKey);
    if (!list) return false;
    const idx = list.findIndex(it => it.id === itemId);
    const targetIdx = idx + (direction < 0 ? -1 : 1);
    if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return false;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    saveFocusRitualsMutation({ action: 'MOVE_ITEM', bucketKey, itemId });
    return true;
  }

  function reorderRitualItems(bucketKey, orderedIds) {
    if (!Array.isArray(orderedIds)) return false;
    const rituals = getFocusRituals();
    const key = bucketKey === 'default' || !bucketKey ? 'default' : normalizeTagKey(bucketKey);
    const list = getRitualBucketItemsRef(rituals, key);
    if (!list) return false;
    const byId = new Map(list.map(it => [it.id, it]));
    const reordered = [];
    orderedIds.forEach(id => {
      if (byId.has(id)) {
        reordered.push(byId.get(id));
        byId.delete(id);
      }
    });
    byId.forEach(it => reordered.push(it));
    if (key === 'default') rituals.default = reordered;
    else rituals.tags[key].items = reordered;
    saveFocusRitualsMutation({ action: 'REORDER_ITEMS', bucketKey: key });
    return true;
  }

  function resetFocusRitualsToDefault() {
    state.focusRituals = createDefaultFocusRituals();
    saveFocusRitualsMutation({ action: 'RESET_DEFAULT' });
    return state.focusRituals;
  }

  function setRitualCountdownSec(seconds) {
    const parsed = Number(seconds);
    if (!Number.isFinite(parsed)) return getFocusRituals().countdownSec;
    const clamped = Math.max(5, Math.min(300, Math.round(parsed)));
    const rituals = getFocusRituals();
    rituals.countdownSec = clamped;
    saveFocusRitualsMutation({ action: 'SET_COUNTDOWN', countdownSec: clamped });
    return clamped;
  }

  // --- DAILY HABITS ENGINE (CÔNG KHÓA HÀNG NGÀY) ---
  const VALID_HABIT_MODES = new Set(['check', 'count', 'timer']);

  function normalizeHabitLogEntry(raw) {
    if (!raw || typeof raw !== 'object') {
      return { done: false, skipped: false, min: 0, sec: 0, count: 0 };
    }
    const secRaw = typeof raw.sec === 'number' && Number.isFinite(raw.sec) ? Math.max(0, Math.round(raw.sec)) : null;
    const minRaw = Math.max(0, Math.round(Number(raw.min) || 0));
    const sec = secRaw !== null ? secRaw : minRaw * 60;
    const min = minRaw > 0 ? minRaw : (sec > 0 ? Math.max(1, Math.round(sec / 60)) : 0);
    const count = Math.max(0, Math.round(Number(raw.count) || 0));
    const done = Boolean(raw.done);
    const checkpointNote = (typeof raw.checkpointNote === 'string' && raw.checkpointNote.trim())
      ? raw.checkpointNote.trim()
      : null;
    return {
      done,
      skipped: Boolean(raw.skipped && !done),
      min,
      sec,
      count,
      ...(checkpointNote ? { checkpointNote } : {})
    };
  }

  function normalizeHabit(raw, idx = 0) {
    const src = (raw && typeof raw === 'object') ? raw : {};
    const title = typeof src.title === 'string' && src.title.trim()
      ? src.title.trim().slice(0, 100)
      : 'Thói quen mới';
    const rawLogs = (src.logs && typeof src.logs === 'object' && !Array.isArray(src.logs)) ? src.logs : {};
    const logs = {};
    const validDates = Object.keys(rawLogs)
      .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    validDates.forEach(d => {
      const entry = normalizeHabitLogEntry(rawLogs[d]);
      if (entry.done || entry.skipped || entry.min > 0 || entry.sec > 0 || entry.count > 0 || entry.checkpointNote) {
        logs[d] = entry;
      }
    });

    const freqType = src.freqType === 'weekdays' ? 'weekdays' : 'daily';
    let days = Array.isArray(src.days)
      ? Array.from(new Set(src.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4, 5, 6];
    if (freqType === 'weekdays' && days.length === 0) {
      days = [1, 2, 3, 4, 5];
    } else if (freqType === 'daily') {
      days = [0, 1, 2, 3, 4, 5, 6];
    }

    const todayStr = formatIsoDate(new Date());
    let createdAt = (typeof src.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.createdAt))
      ? src.createdAt
      : todayStr;
    if (validDates.length > 0 && validDates[0] < createdAt) {
      createdAt = validDates[0];
    }

    const color = (typeof src.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(src.color.trim()))
      ? src.color.trim()
      : '#10b981';

    const rawMin = Math.max(0, Math.min(360, Math.round(Number(src.targetMin) || 0)));
    const rawCount = Math.max(0, Math.min(9999, Math.round(Number(src.targetCount) || 0)));
    let trackMode = VALID_HABIT_MODES.has(src.trackMode) ? src.trackMode : '';
    if (!trackMode) {
      if (rawMin > 0) trackMode = 'timer';
      else if (rawCount > 0) trackMode = 'count';
      else trackMode = 'check';
    }

    const targetMin = trackMode === 'timer' ? (rawMin > 0 ? rawMin : 30) : 0;
    const targetCount = trackMode === 'count' ? (rawCount > 0 ? rawCount : 10) : 0;
    const rawMinCount = Math.max(0, Math.round(Number(src.minCount) || 0));
    const minCount = (trackMode === 'count' && targetCount > 1 && rawMinCount > 0)
      ? Math.min(targetCount - 1, rawMinCount)
      : 0;
    const rawMinMin = Math.max(0, Math.round(Number(src.minMin) || 0));
    const minMin = (trackMode === 'timer' && targetMin > 1 && rawMinMin > 0)
      ? Math.min(targetMin - 1, rawMinMin)
      : 0;
    const rawUnit = typeof src.unit === 'string' ? src.unit.trim().slice(0, 20) : '';
    const unit = trackMode === 'count' ? (rawUnit || 'lần') : '';

    return {
      id: src.id ? String(src.id) : `habit_${Date.now()}_${idx}`,
      title,
      tag: normalizeTag(src.tag),
      color,
      freqType,
      days,
      trackMode,
      targetMin,
      minMin,
      targetCount,
      minCount,
      unit,
      order: Number.isFinite(src.order) ? src.order : idx,
      paused: Boolean(src.paused),
      createdAt,
      logs
    };
  }

  function normalizeHabits(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    rawList.forEach((h, i) => {
      if (!h || typeof h !== 'object') return;
      const norm = normalizeHabit(h, i);
      if (seen.has(norm.id)) {
        norm.id = `${norm.id}_${i}`;
      }
      seen.add(norm.id);
      out.push(norm);
    });
    return out.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  function parseHabitTargetId(rawId) {
    if (typeof rawId !== 'string') return null;
    return rawId.startsWith('habit:') ? rawId.slice(6) : null;
  }

  function getHabit(idOrTarget) {
    const bare = parseHabitTargetId(idOrTarget) || String(idOrTarget || '');
    if (!bare) return null;
    if (!Array.isArray(state.habits)) state.habits = [];
    return state.habits.find(h => String(h.id) === bare) || null;
  }

  function getHabits() {
    state.habits = normalizeHabits(state.habits);
    return state.habits;
  }

  function isHabitWeekdayScheduled(habit, dateStr) {
    if (!habit || !dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
    if (habit.freqType !== 'weekdays') return true;
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return Array.isArray(habit.days) && habit.days.includes(dt.getDay());
  }

  function isHabitScheduledOnDate(habit, dateStr) {
    if (!habit || habit.paused) return false;
    return isHabitWeekdayScheduled(habit, dateStr);
  }

  function getHabitDayAchievement(habit, log) {
    if (!habit || !log || typeof log !== 'object') return 'none';
    if (log.done) return 'done';
    if (log.skipped) return 'skipped';
    const mode = habit.trackMode || (habit.targetMin > 0 ? 'timer' : (habit.targetCount > 0 ? 'count' : 'check'));
    if (mode === 'count' && (Number(habit.minCount) || 0) > 0 && (Number(log.count) || 0) >= Number(habit.minCount)) {
      return 'partial';
    }
    if (mode === 'timer' && (Number(habit.minMin) || 0) > 0 && (Number(log.min) || 0) >= Number(habit.minMin)) {
      return 'partial';
    }
    return 'none';
  }

  function computeHabitStreak(habit, refDate = new Date()) {
    if (!habit) {
      return {
        currentStreak: 0,
        bestStreak: 0,
        freezesAvailable: 0,
        daysTowardsFreeze: 0,
        todayStatus: 'none',
        dayStatusByDate: {},
        doneToday: false,
        partialToday: false,
        skippedToday: false,
        todayMin: 0,
        todaySec: 0,
        todayCount: 0,
        monthDone: 0,
        monthScheduled: 0
      };
    }
    const today = getEffectiveDate(refDate);
    const todayStr = formatIsoDate(today);
    const logs = (habit.logs && typeof habit.logs === 'object') ? habit.logs : {};
    const logToday = logs[todayStr] || { done: false, skipped: false, min: 0, sec: 0, count: 0 };
    const todayAch = getHabitDayAchievement(habit, logToday);
    const doneToday = Boolean(logToday.done);
    const partialToday = todayAch === 'partial';
    const skippedToday = todayAch === 'skipped';
    const todayMin = Math.max(0, Number(logToday.min) || 0);
    const todaySec = Math.max(0, Number(logToday.sec) || 0);
    const todayCount = Math.max(0, Number(logToday.count) || 0);

    let runningStreak = 0;
    let bestStreak = 0;
    let freezesAvailable = 0;
    let daysTowardsFreeze = 0;
    const dayStatusByDate = {};

    const allLogDates = Object.keys(logs).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayStr).sort();
    const maxHorizon = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1095);

    if (allLogDates.length > 0) {
      const fParts = allLogDates[0].split('-').map(Number);
      const earliestDate = new Date(fParts[0], fParts[1] - 1, fParts[2]);
      const fCursor = earliestDate > maxHorizon ? earliestDate : new Date(maxHorizon);
      const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

      while (fCursor <= yesterday) {
        const dStr = formatIsoDate(fCursor);
        const ach = getHabitDayAchievement(habit, logs[dStr]);

        if (ach === 'done' || ach === 'partial') {
          runningStreak++;
          if (runningStreak > bestStreak) bestStreak = runningStreak;
          daysTowardsFreeze++;
          if (daysTowardsFreeze >= 7) {
            daysTowardsFreeze = 0;
            if (freezesAvailable < 2) freezesAvailable++;
          }
          dayStatusByDate[dStr] = ach;
        } else if (ach === 'skipped') {
          dayStatusByDate[dStr] = 'skipped';
        } else if (!isHabitWeekdayScheduled(habit, dStr)) {
          dayStatusByDate[dStr] = 'off';
        } else if (runningStreak > 0 && freezesAvailable > 0) {
          freezesAvailable--;
          dayStatusByDate[dStr] = 'frozen';
        } else {
          runningStreak = 0;
          daysTowardsFreeze = 0;
          dayStatusByDate[dStr] = 'missed';
        }
        fCursor.setDate(fCursor.getDate() + 1);
      }
    }

    if (todayAch === 'done' || todayAch === 'partial') {
      runningStreak++;
      if (runningStreak > bestStreak) bestStreak = runningStreak;
      daysTowardsFreeze++;
      if (daysTowardsFreeze >= 7) {
        daysTowardsFreeze = 0;
        if (freezesAvailable < 2) freezesAvailable++;
      }
      dayStatusByDate[todayStr] = todayAch;
    } else if (todayAch === 'skipped') {
      dayStatusByDate[todayStr] = 'skipped';
    } else if (!isHabitScheduledOnDate(habit, todayStr)) {
      dayStatusByDate[todayStr] = 'off';
    } else {
      dayStatusByDate[todayStr] = runningStreak > 0 ? 'pending' : 'none';
    }

    const curYM = todayStr.slice(0, 7);
    let monthDone = 0;
    let monthScheduled = 0;
    for (let day = 1; day <= today.getDate(); day++) {
      const dStr = `${curYM}-${String(day).padStart(2, '0')}`;
      const ach = getHabitDayAchievement(habit, logs[dStr]);
      const st = dayStatusByDate[dStr];
      if (ach === 'done' || ach === 'partial') monthDone++;
      if (ach === 'done' || ach === 'partial' || st === 'frozen' || (ach !== 'skipped' && isHabitScheduledOnDate(habit, dStr) && (!habit.createdAt || dStr >= habit.createdAt))) {
        monthScheduled++;
      }
    }
    if (monthDone > monthScheduled) monthScheduled = monthDone;

    return {
      currentStreak: runningStreak,
      bestStreak,
      freezesAvailable,
      daysTowardsFreeze,
      todayStatus: dayStatusByDate[todayStr] || 'none',
      dayStatusByDate,
      doneToday,
      partialToday,
      skippedToday,
      todayMin,
      todaySec,
      todayCount,
      monthDone,
      monthScheduled
    };
  }

  function getHabitSummaryList(refDate = new Date(), customDateStr = null) {
    const habits = getHabits();
    const todayStr = getEffectiveIsoDate(refDate);
    const targetStr = (typeof customDateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(customDateStr))
      ? customDateStr
      : todayStr;
    return habits.map(habit => {
      const logToday = (habit.logs && habit.logs[targetStr])
        ? habit.logs[targetStr]
        : { done: false, skipped: false, min: 0, sec: 0, count: 0 };
      const scheduledToday = isHabitScheduledOnDate(habit, targetStr);
      const streak = computeHabitStreak(habit, refDate);
      const statusOnDate = (streak.dayStatusByDate && streak.dayStatusByDate[targetStr])
        || getHabitDayAchievement(habit, logToday);
      return {
        habit,
        todayStr,
        viewDateStr: targetStr,
        scheduledToday,
        logToday,
        statusOnDate,
        streak
      };
    });
  }

  function addHabit(data = {}) {
    state.habits = getHabits();
    const nextOrder = state.habits.length > 0
      ? Math.max(...state.habits.map(h => Number(h.order) || 0)) + 1
      : 0;
    const habit = normalizeHabit({
      ...data,
      id: data.id || `habit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      order: nextOrder,
      createdAt: (typeof data.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.createdAt))
        ? data.createdAt
        : getEffectiveIsoDate(new Date())
    }, nextOrder);
    state.habits.push(habit);
    save();
    notifyIPC();
    notify('HABIT_ADDED', { habit });
    return habit;
  }

  function updateHabit(id, patch = {}) {
    state.habits = getHabits();
    const idx = state.habits.findIndex(h => String(h.id) === String(id));
    if (idx === -1) return null;
    const merged = normalizeHabit({ ...state.habits[idx], ...patch, id: state.habits[idx].id }, idx);
    state.habits[idx] = merged;
    save();
    notifyIPC();
    notify('HABIT_UPDATED', { habit: merged });
    return merged;
  }

  function deleteHabit(id) {
    state.habits = getHabits();
    const idx = state.habits.findIndex(h => String(h.id) === String(id));
    if (idx === -1) return false;
    const removed = state.habits.splice(idx, 1)[0];
    save();
    notifyIPC();
    notify('HABIT_DELETED', { id: removed.id });
    return true;
  }

  function toggleHabitDay(id, dateStr = null) {
    const targetDate = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
      ? dateStr
      : getEffectiveIsoDate(new Date());
    const habit = getHabit(id);
    if (!habit) return null;
    if (!habit.logs || typeof habit.logs !== 'object') habit.logs = {};
    const cur = normalizeHabitLogEntry(habit.logs[targetDate]);
    cur.done = !cur.done;
    if (cur.done) {
      cur.skipped = false;
    }
    if (habit.trackMode === 'count' && habit.targetCount > 0) {
      if (cur.done && cur.count < habit.targetCount) {
        cur.count = habit.targetCount;
      } else if (!cur.done && cur.count >= habit.targetCount) {
        cur.count = 0;
      }
    }
    if (!cur.done && !cur.skipped && cur.min === 0 && cur.sec === 0 && cur.count === 0 && !cur.checkpointNote) {
      delete habit.logs[targetDate];
    } else {
      habit.logs[targetDate] = cur;
    }
    save();
    notifyIPC();
    notify('HABIT_LOGGED', { habit, dateStr: targetDate, done: cur.done, skipped: cur.skipped, count: cur.count });
    return { habit, dateStr: targetDate, log: cur };
  }

  function toggleHabitSkipDay(id, dateStr = null) {
    const targetDate = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
      ? dateStr
      : getEffectiveIsoDate(new Date());
    const habit = getHabit(id);
    if (!habit) return null;
    if (!habit.logs || typeof habit.logs !== 'object') habit.logs = {};
    const cur = normalizeHabitLogEntry(habit.logs[targetDate]);
    if (cur.skipped) {
      cur.skipped = false;
    } else {
      cur.skipped = true;
      cur.done = false;
    }
    if (!cur.done && !cur.skipped && cur.min === 0 && cur.sec === 0 && cur.count === 0 && !cur.checkpointNote) {
      delete habit.logs[targetDate];
    } else {
      habit.logs[targetDate] = cur;
    }
    save();
    notifyIPC();
    notify('HABIT_LOGGED', { habit, dateStr: targetDate, done: cur.done, skipped: cur.skipped, count: cur.count });
    return { habit, dateStr: targetDate, log: cur };
  }

  function setHabitCount(id, nextCount = 0, dateStr = null) {
    const targetDate = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
      ? dateStr
      : getEffectiveIsoDate(new Date());
    const habit = getHabit(id);
    if (!habit) return null;
    if (!habit.logs || typeof habit.logs !== 'object') habit.logs = {};
    const cur = normalizeHabitLogEntry(habit.logs[targetDate]);
    const parsed = Math.max(0, Math.min(9999, Math.round(Number(nextCount) || 0)));
    cur.count = parsed;
    if (parsed > 0) {
      cur.skipped = false;
    }
    if (habit.trackMode === 'count' && habit.targetCount > 0) {
      cur.done = cur.count >= habit.targetCount;
    } else if (parsed > 0) {
      cur.done = true;
    }
    if (!cur.done && !cur.skipped && cur.min === 0 && cur.sec === 0 && cur.count === 0 && !cur.checkpointNote) {
      delete habit.logs[targetDate];
    } else {
      habit.logs[targetDate] = cur;
    }
    save();
    notifyIPC();
    notify('HABIT_LOGGED', { habit, dateStr: targetDate, done: cur.done, skipped: cur.skipped, count: cur.count });
    return { habit, dateStr: targetDate, log: cur };
  }

  function stepHabitCount(id, delta = 1, dateStr = null) {
    const targetDate = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
      ? dateStr
      : getEffectiveIsoDate(new Date());
    const habit = getHabit(id);
    if (!habit) return null;
    const cur = (habit.logs && habit.logs[targetDate]) ? normalizeHabitLogEntry(habit.logs[targetDate]) : { count: 0 };
    return setHabitCount(id, cur.count + Math.round(Number(delta) || 0), targetDate);
  }

  function logHabitMinutes(id, deltaSec = 60, dateStr = null) {
    const secToAdd = Math.max(0, Math.round(Number(deltaSec) || 0));
    if (secToAdd <= 0) return null;
    const targetDate = (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr))
      ? dateStr
      : getEffectiveIsoDate(new Date());
    const habit = getHabit(id);
    if (!habit) return null;
    if (!habit.logs || typeof habit.logs !== 'object') habit.logs = {};
    const cur = normalizeHabitLogEntry(habit.logs[targetDate]);
    cur.sec += secToAdd;
    cur.min = Math.max(cur.sec > 0 ? 1 : 0, Math.round(cur.sec / 60));
    if (cur.min > 0) {
      cur.skipped = false;
    }
    if (habit.targetMin > 0 && cur.min >= habit.targetMin) {
      cur.done = true;
    }
    habit.logs[targetDate] = cur;
    save();
    notifyIPC();
    notify('HABIT_LOGGED', { habit, dateStr: targetDate, done: cur.done, skipped: cur.skipped });
    return { habit, dateStr: targetDate, log: cur };
  }

  // --- CULTIVATION RANK & MONTHLY TRIAL ENGINE ---
  function getStreakMultiplier(streakDays) {
    const s = Number(streakDays) || 0;
    if (s >= 21) return 1.2;
    if (s >= 7) return 1.1;
    return 1.0;
  }

  function computeDailyFocusXpMap(tasksList, habitsList = undefined) {
    const byDateRaw = {};
    (tasksList || []).forEach(t => {
      if (!t) return;
      const isGoal = Boolean(t.g);
      if (t.dailyActualMin && typeof t.dailyActualMin === 'object' && Object.keys(t.dailyActualMin).length > 0) {
        Object.entries(t.dailyActualMin).forEach(([dStr, rawM]) => {
          const m = Math.max(0, Number(rawM) || 0);
          if (m > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
            if (!byDateRaw[dStr]) byDateRaw[dStr] = { goalMin: 0, habitMin: 0, freeMin: 0 };
            if (isGoal) byDateRaw[dStr].goalMin += m;
            else byDateRaw[dStr].freeMin += m;
          }
        });
      } else if ((Number(t.actualMin) || 0) > 0 && typeof t.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.d)) {
        const m = Math.max(0, Number(t.actualMin) || 0);
        if (!byDateRaw[t.d]) byDateRaw[t.d] = { goalMin: 0, habitMin: 0, freeMin: 0 };
        if (isGoal) byDateRaw[t.d].goalMin += m;
        else byDateRaw[t.d].freeMin += m;
      }
    });

    const resolvedHabits = habitsList !== undefined ? habitsList : (tasksList === state.tasks ? state.habits : []);
    (resolvedHabits || []).forEach(h => {
      if (!h || !h.logs || typeof h.logs !== 'object') return;
      Object.entries(h.logs).forEach(([dStr, log]) => {
        if (!log || typeof log !== 'object') return;
        const m = Math.max(0, Number(log.min) || 0);
        if (m > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
          if (!byDateRaw[dStr]) byDateRaw[dStr] = { goalMin: 0, habitMin: 0, freeMin: 0 };
          byDateRaw[dStr].habitMin += m;
        }
      });
    });

    const byDate = {};
    const byYM = {};
    let total = 0;

    Object.entries(byDateRaw).forEach(([dStr, mins]) => {
      const rawXp = Math.round(mins.goalMin * 2 + mins.habitMin * 2 + mins.freeMin * 1);
      const capped = Math.min(960, rawXp); // Max 8h weighted deep work XP per day
      byDate[dStr] = capped;
      const ymStr = dStr.slice(0, 7);
      byYM[ymStr] = (byYM[ymStr] || 0) + capped;
      total += capped;
    });

    return { total, byDate, byYM };
  }

  function computeHabitCompletionXp(habitsList, todayStr) {
    const rawXpByDate = {};
    (habitsList || []).forEach(h => {
      if (!h || !h.logs || typeof h.logs !== 'object') return;
      Object.entries(h.logs).forEach(([dStr, log]) => {
        if (!log || !/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return;
        const ach = getHabitDayAchievement(h, log);
        const pts = ach === 'done' ? 20 : (ach === 'partial' ? 10 : 0);
        if (pts > 0) {
          rawXpByDate[dStr] = (rawXpByDate[dStr] || 0) + pts;
        }
      });
    });

    const byDate = {};
    const byYM = {};
    let total = 0;
    Object.entries(rawXpByDate).forEach(([dStr, rawXp]) => {
      const xp = Math.min(100, rawXp); // +20/món xong (hoặc +10 mức tối thiểu), tối đa 100/ngày
      if (xp > 0) {
        byDate[dStr] = xp;
        const ymStr = dStr.slice(0, 7);
        byYM[ymStr] = (byYM[ymStr] || 0) + xp;
        total += xp;
      }
    });

    return {
      total,
      today: byDate[todayStr] || 0,
      byDate,
      byYM
    };
  }

  function checkRealmBreakthroughReq(req, stats) {
    if (!req) return { met: true, checks: [] };
    const checks = [];
    if (req.mode === 'either') {
      const hardNeed = req.hardTasks || 1;
      const goalNeed = req.completedGoals || 1;
      const metEither = stats.hardTasks >= hardNeed || stats.completedGoals >= goalNeed;
      checks.push({
        key: 'trial_either',
        label: `Task HARD (≥${hardNeed}) hoặc Mục tiêu (≥${goalNeed})`,
        met: metEither,
        progressText: `HARD ${stats.hardTasks}/${hardNeed} · MT ${stats.completedGoals}/${goalNeed}`
      });
      return { met: metEither, checks };
    }
    if ((req.completedGoals || 0) > 0) {
      checks.push({
        key: 'goals',
        label: 'Hoàn thành Mục tiêu tháng',
        met: stats.completedGoals >= req.completedGoals,
        progressText: `${stats.completedGoals}/${req.completedGoals}`
      });
    }
    if ((req.hardTasks || 0) > 0) {
      checks.push({
        key: 'hard',
        label: 'Hoàn thành task HARD',
        met: stats.hardTasks >= req.hardTasks,
        progressText: `${stats.hardTasks}/${req.hardTasks}`
      });
    }
    if ((req.bestStreak || 0) > 0) {
      checks.push({
        key: 'streak',
        label: 'Kỷ lục Streak liên tiếp',
        met: stats.bestStreak >= req.bestStreak,
        progressText: `${stats.bestStreak}/${req.bestStreak} ngày`
      });
    }
    return {
      met: checks.every(ch => ch.met),
      checks
    };
  }

  function resolveMonthlyTrialRank(monthlyXp) {
    let idx = 0;
    for (let i = 0; i < MONTHLY_TRIAL_RANKS.length; i++) {
      if (monthlyXp >= MONTHLY_TRIAL_RANKS[i].minXp) {
        idx = i;
      }
    }
    const currentRank = MONTHLY_TRIAL_RANKS[idx];
    const nextRank = idx + 1 < MONTHLY_TRIAL_RANKS.length ? MONTHLY_TRIAL_RANKS[idx + 1] : null;
    const progressPct = nextRank
      ? Math.max(0, Math.min(100, Math.round(((monthlyXp - currentRank.minXp) / Math.max(1, nextRank.minXp - currentRank.minXp)) * 100)))
      : 100;
    return {
      currentRank,
      nextRank,
      monthlyXp,
      progressPct
    };
  }

  function computeCultivationSummaryInternal(streakSumOverride = null) {
    state.cultivation = normalizeCultivation(state.cultivation);
    const cult = state.cultivation;
    const todayStr = getEffectiveIsoDate(new Date());
    const activeYM = currentYM();
    const streakSum = streakSumOverride || calculateStreakSummary();
    const streakMultiplier = getStreakMultiplier(streakSum.currentStreak);

    const focusMap = computeDailyFocusXpMap(state.tasks, state.habits);
    const habitXpMap = computeHabitCompletionXp(state.habits, todayStr);

    let taskXpTotal = 0;
    let taskXpToday = 0;
    const taskXpByYM = {};
    const taskXpByDate = {};
    let hardTasks = 0;

    (state.tasks || []).forEach(t => {
      if (!t || t.s !== 'done') return;
      if (normalizePriority(t.priority) === 'HARD') hardTasks++;
      const entry = cult.ledger.tasks[String(t.id)];
      if (entry && entry.active) {
        taskXpTotal += entry.xp;
        if (entry.ym) {
          taskXpByYM[entry.ym] = (taskXpByYM[entry.ym] || 0) + entry.xp;
        }
        if (entry.date) {
          taskXpByDate[entry.date] = (taskXpByDate[entry.date] || 0) + entry.xp;
        }
        if (entry.date === todayStr) {
          taskXpToday += entry.xp;
        }
      }
    });

    let goalXpTotal = 0;
    let goalXpToday = 0;
    const goalXpByYM = {};
    const goalXpByDate = {};
    let completedGoals = 0;

    (state.goals || []).forEach(g => {
      const gTasks = (state.tasks || []).filter(t => t.g === g.id);
      if (gTasks.length > 0 && gTasks.every(t => t.s === 'done')) {
        completedGoals++;
        const entry = cult.ledger.goals[String(g.id)];
        if (entry && entry.active) {
          goalXpTotal += entry.xp;
          if (entry.ym) {
            goalXpByYM[entry.ym] = (goalXpByYM[entry.ym] || 0) + entry.xp;
          }
          if (entry.date) {
            goalXpByDate[entry.date] = (goalXpByDate[entry.date] || 0) + entry.xp;
          }
          if (entry.date === todayStr) {
            goalXpToday += entry.xp;
          }
        }
      }
    });

    const totalXp = focusMap.total + taskXpTotal + goalXpTotal + habitXpMap.total;
    const todayFocusXp = focusMap.byDate[todayStr] || 0;
    const todayCompletionXp = taskXpToday + goalXpToday + habitXpMap.today;
    const todayXp = todayFocusXp + todayCompletionXp;

    const stats = {
      completedGoals,
      hardTasks,
      bestStreak: streakSum.bestStreak || 0,
      currentStreak: streakSum.currentStreak || 0
    };

    let maxEarnedIdx = 0;
    while (maxEarnedIdx + 1 < CULTIVATION_REALMS.length) {
      const candidate = CULTIVATION_REALMS[maxEarnedIdx + 1];
      const hasXp = totalXp >= candidate.minXp;
      const reqCheck = checkRealmBreakthroughReq(candidate.req, stats);
      if (hasXp && reqCheck.met) {
        maxEarnedIdx++;
      } else {
        break;
      }
    }

    const realmIdx = cult.unlockedRealmIndex !== null
      ? Math.max(0, Math.min(CULTIVATION_REALMS.length - 1, cult.unlockedRealmIndex))
      : maxEarnedIdx;

    const nextRealm = realmIdx + 1 < CULTIVATION_REALMS.length ? CULTIVATION_REALMS[realmIdx + 1] : null;
    let isBottleneck = false;
    let isReadyToAscend = false;
    let breakthroughChecks = [];
    let ascendActionLabel = '';
    let ascendShortLabel = '';

    if (nextRealm) {
      const hasXp = totalXp >= nextRealm.minXp;
      const reqCheck = checkRealmBreakthroughReq(nextRealm.req, stats);
      isReadyToAscend = hasXp && reqCheck.met;
      isBottleneck = hasXp && !reqCheck.met;
      ascendShortLabel = nextRealm.id === 'chan_tien' ? 'Phi Thăng' : 'Độ Kiếp';
      ascendActionLabel = nextRealm.id === 'chan_tien'
        ? 'Phi Thăng Chân Tiên'
        : `Độ Kiếp → ${nextRealm.name}`;
      breakthroughChecks = [
        {
          key: 'xp',
          label: 'Tích lũy Tu Vi',
          met: hasXp,
          progressText: `${totalXp.toLocaleString('vi-VN')}/${nextRealm.minXp.toLocaleString('vi-VN')}`
        },
        ...reqCheck.checks
      ];
    }

    const realm = CULTIVATION_REALMS[realmIdx];
    let subStageIdx = 0;
    let subStageLabel = '';
    let realmProgressPct = 100;
    let xpProgressText = '';

    if (nextRealm) {
      const span = Math.max(1, nextRealm.minXp - realm.minXp);
      const earnedInRealm = Math.max(0, totalXp - realm.minXp);
      const count = realm.subNames.length;
      if (isBottleneck || isReadyToAscend) {
        subStageIdx = count - 1;
        realmProgressPct = 100;
      } else {
        const clampedRatio = Math.min(0.9999, earnedInRealm / span);
        subStageIdx = Math.min(count - 1, Math.floor(clampedRatio * count));
        realmProgressPct = Math.max(0, Math.min(100, Math.round((earnedInRealm / span) * 100)));
      }
      subStageLabel = realm.subNames[subStageIdx];
      xpProgressText = isReadyToAscend
        ? `${totalXp.toLocaleString('vi-VN')} / ${nextRealm.minXp.toLocaleString('vi-VN')} Tu Vi (Đủ điều kiện!)`
        : `${totalXp.toLocaleString('vi-VN')} / ${nextRealm.minXp.toLocaleString('vi-VN')} Tu Vi (${realmProgressPct}%)`;
    } else {
      const extraXp = Math.max(0, totalXp - realm.minXp);
      const stepXp = realm.stepXp || 8000;
      const tierNum = Math.floor(extraXp / stepXp) + 1;
      const stepInto = extraXp % stepXp;
      subStageIdx = tierNum - 1;
      subStageLabel = tierNum <= realm.subNames.length ? realm.subNames[tierNum - 1] : `Trọng ${tierNum}`;
      realmProgressPct = Math.round((stepInto / stepXp) * 100);
      xpProgressText = `${totalXp.toLocaleString('vi-VN')} Tu Vi (Đỉnh phong)`;
    }

    // Monthly Trial aggregation across all active months
    const allYMs = new Set([
      activeYM,
      ...Object.keys(focusMap.byYM),
      ...Object.keys(taskXpByYM),
      ...Object.keys(goalXpByYM),
      ...Object.keys(habitXpMap.byYM)
    ]);

    const monthlyTotals = {};
    allYMs.forEach(ymKey => {
      if (!ymKey) return;
      monthlyTotals[ymKey] = (focusMap.byYM[ymKey] || 0) + (taskXpByYM[ymKey] || 0) + (goalXpByYM[ymKey] || 0) + (habitXpMap.byYM[ymKey] || 0);
    });

    const activeMonthTrial = resolveMonthlyTrialRank(monthlyTotals[activeYM] || 0);
    const history = Array.from(allYMs)
      .filter(ymKey => ymKey !== activeYM && (monthlyTotals[ymKey] || 0) > 0)
      .sort((a, b) => b.localeCompare(a))
      .map(ymKey => ({
        ym: ymKey,
        xp: monthlyTotals[ymKey],
        rank: resolveMonthlyTrialRank(monthlyTotals[ymKey]).currentRank
      }));

    return {
      realmIndex: realmIdx,
      maxEarnedRealmIndex: maxEarnedIdx,
      realm,
      nextRealm,
      subStageIndex: subStageIdx,
      subStageLabel,
      stageKey: `${realm.id}:${subStageIdx}`,
      isBottleneck,
      isReadyToAscend,
      ascendShortLabel,
      ascendActionLabel,
      breakthroughChecks,
      totalXp,
      focusXpTotal: focusMap.total,
      taskXpTotal,
      goalXpTotal,
      habitXpTotal: habitXpMap.total,
      todayXp,
      todayFocusXp,
      todayCompletionXp,
      habitXpToday: habitXpMap.today,
      realmProgressPct,
      xpProgressText,
      streakMultiplier,
      stats,
      quietMode: cult.quietMode,
      unlockedRealmIndex: cult.unlockedRealmIndex,
      lastCelebratedRealmId: cult.lastCelebratedRealmId,
      lastNotifiedStageKey: cult.lastNotifiedStageKey,
      lastNotifiedReadyRealmId: cult.lastNotifiedReadyRealmId,
      activeMonthYM: activeYM,
      focusXpByDate: focusMap.byDate,
      taskXpByDate,
      goalXpByDate,
      habitXpByDate: habitXpMap.byDate,
      focusXpByYM: focusMap.byYM,
      taskXpByYM,
      goalXpByYM,
      habitXpByYM: habitXpMap.byYM,
      monthlyTotals,
      monthlyTrial: {
        ...activeMonthTrial,
        history
      }
    };
  }

  function syncCultivationLedger(isSilentBaseline = false) {
    state.cultivation = normalizeCultivation(state.cultivation);
    const ledger = state.cultivation.ledger;
    const todayStr = getEffectiveIsoDate(new Date());
    const streakSum = calculateStreakSummary();
    const streakMul = getStreakMultiplier(streakSum.currentStreak);

    const existingTaskIds = new Set();
    (state.tasks || []).forEach(t => {
      if (!t || t.id === undefined || t.id === null) return;
      const key = String(t.id);
      existingTaskIds.add(key);

      if (t.s === 'done') {
        if (!ledger.tasks[key]) {
          const cDate = (typeof t.completedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.completedAt))
            ? t.completedAt
            : (typeof t.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.d) ? t.d : todayStr);
          const cYM = (typeof t.completedYM === 'string' && /^\d{4}-\d{2}$/.test(t.completedYM))
            ? t.completedYM
            : cDate.slice(0, 7);
          const prio = normalizePriority(t.priority);
          const base = prio === 'HARD' ? 70 : (prio === 'EASY' ? 15 : 35);
          const goalMul = t.g ? 1.15 : 1.0;
          const examMul = t.isExam ? 1.5 : 1.0;
          const activeStreakMul = cDate === todayStr ? streakMul : 1.0;
          const xp = Math.max(10, Math.round(base * goalMul * examMul * activeStreakMul));
          ledger.tasks[key] = { xp, ym: cYM, date: cDate, active: true };
        } else {
          ledger.tasks[key].active = true;
        }
      } else if (ledger.tasks[key]) {
        ledger.tasks[key].active = false;
      }
    });

    Object.keys(ledger.tasks).forEach(k => {
      if (!existingTaskIds.has(k)) delete ledger.tasks[k];
    });

    const existingGoalIds = new Set();
    (state.goals || []).forEach(g => {
      if (!g || !g.id) return;
      const gKey = String(g.id);
      existingGoalIds.add(gKey);
      const gTasks = (state.tasks || []).filter(t => t.g === g.id);
      const isCompletedGoal = gTasks.length > 0 && gTasks.every(t => t.s === 'done');

      if (isCompletedGoal) {
        if (!ledger.goals[gKey]) {
          const gYM = goalYM(g);
          const cDate = (typeof g.completedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.completedAt))
            ? g.completedAt
            : todayStr;
          const cYM = (typeof g.completedYM === 'string' && /^\d{4}-\d{2}$/.test(g.completedYM))
            ? g.completedYM
            : cDate.slice(0, 7);
          const isOnTime = cYM <= gYM;
          const rawBonus = 250 + Math.min(250, gTasks.length * 25);
          const timeMul = isOnTime ? 1.0 : 0.7;
          const activeStreakMul = cDate === todayStr ? streakMul : 1.0;
          const xp = Math.round(rawBonus * timeMul * activeStreakMul);
          ledger.goals[gKey] = { xp, ym: cYM, goalYM: gYM, date: cDate, isOnTime, active: true };
        } else {
          ledger.goals[gKey].active = true;
        }
      } else if (ledger.goals[gKey]) {
        ledger.goals[gKey].active = false;
      }
    });

    Object.keys(ledger.goals).forEach(k => {
      if (!existingGoalIds.has(k)) delete ledger.goals[k];
    });

    if (isSilentBaseline && state.cultivation.unlockedRealmIndex === null) {
      const resolved = computeCultivationSummaryInternal(streakSum);
      state.cultivation.unlockedRealmIndex = resolved.maxEarnedRealmIndex;
      state.cultivation.lastCelebratedRealmId = CULTIVATION_REALMS[resolved.maxEarnedRealmIndex].id;
      const post = computeCultivationSummaryInternal(streakSum);
      state.cultivation.lastNotifiedStageKey = post.stageKey;
    } else if (state.cultivation.unlockedRealmIndex === null) {
      state.cultivation.unlockedRealmIndex = 0;
    }
  }

  function getCultivationSummary() {
    syncCultivationLedger(false);
    return computeCultivationSummaryInternal();
  }

  function ascendCultivationRealm() {
    syncCultivationLedger(false);
    const before = computeCultivationSummaryInternal();
    if (!before.isReadyToAscend || !before.nextRealm) {
      return { success: false, summary: before };
    }
    const prevRealm = before.realm;
    const nextIdx = before.realmIndex + 1;
    const nextRealmObj = CULTIVATION_REALMS[nextIdx];
    state.cultivation.unlockedRealmIndex = nextIdx;
    state.cultivation.lastCelebratedRealmId = nextRealmObj.id;
    state.cultivation.lastNotifiedReadyRealmId = null;
    const after = computeCultivationSummaryInternal();
    state.cultivation.lastNotifiedStageKey = after.stageKey;
    save();
    notifyIPC();
    notify('CULTIVATION_ASCENDED', { prevRealm, summary: after });
    return { success: true, prevRealm, summary: after };
  }

  function toggleCultivationQuietMode() {
    state.cultivation = normalizeCultivation(state.cultivation);
    state.cultivation.quietMode = !state.cultivation.quietMode;
    save();
    notifyIPC();
    notify('CULTIVATION_SETTINGS_CHANGED', { quietMode: state.cultivation.quietMode });
    return state.cultivation.quietMode;
  }

  function markRealmCelebrated(realmId, stageKey, readyRealmId = undefined) {
    state.cultivation = normalizeCultivation(state.cultivation);
    if (typeof realmId === 'string') {
      state.cultivation.lastCelebratedRealmId = realmId;
    }
    if (typeof stageKey === 'string') {
      state.cultivation.lastNotifiedStageKey = stageKey;
    }
    if (readyRealmId !== undefined) {
      state.cultivation.lastNotifiedReadyRealmId = readyRealmId;
    }
    save();
  }

  // --- CROSS-WINDOW & CROSS-PROCESS SYNC ---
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

  function handleExternalSync(preferredType, detail = {}) {
    try {
      if (typeof localStorage !== 'undefined') {
        const currentRaw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
        if (currentRaw && currentRaw === lastSyncedStorageRaw) {
          return;
        }
      }
    } catch (e) {}

    let resolvedType = preferredType || 'EXTERNAL_SYNC';
    let resolvedDetail = detail || {};
    if (!preferredType) {
      const hint = readExternalSyncHint();
      if (hint && hint.kind === 'timer_progress') {
        resolvedType = 'TIMER_PROGRESS';
        resolvedDetail = { taskId: hint.taskId, actualMin: hint.actualMin, didMinChange: hint.didMinChange !== false };
      }
    }

    load();
    notify(resolvedType, resolvedDetail);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', e => {
      if (e.key === STORAGE_KEY) {
        handleExternalSync(null, {});
      }
    });

    if (ipcRenderer) {
      ipcRenderer.on('task-updated', () => {
        handleExternalSync('EXTERNAL_SYNC', {});
      });
      ipcRenderer.on('timer-progress', (event, payload) => {
        handleExternalSync('TIMER_PROGRESS', payload || {});
      });
    }
  }

  // Initialize on load
  load();

  const EdenStore = {
    PRIORITIES,
    normalizePriority,
    getState: () => state,
    subscribe: fn => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    load,
    save,
    // Actions
    setView,
    setMonth,
    navMonth,
    goToday,
    setWeek,
    toggleTheme,
    setThemeMode,
    setThemePreset,
    setSeasonalEffects,
    setAutoSeasonalTheme,
    getEffectiveThemeConfig,
    normalizeThemePreset,
    createTask,
    updateTask,
    toggleTaskStatus,
    deleteTask,
    moveTaskDate,
    createGoal,
    updateGoal,
    deleteGoal,
    createPhase,
    updatePhase,
    deletePhase,
    reorderPhase,
    reorderGoalTask,
    swapGoalTasks,
    setActiveStepperGoal,
    setFocusedTaskId,
    cycleTaskPriority,
    reorderTodayTask,
    setTodayFocusTask,
    swapTodayTasks,
    importBackup,
    addInboxItem,
    deleteInboxItem,
    getInbox,
    extendTaskTimebox,
    saveTaskCheckpointNote,
    pauseAndRolloverTask,
    // Queries
    iso,
    getDayCutoffHour,
    getEffectiveDate,
    getEffectiveIsoDate,
    isInOvernightWindow,
    currentYM,
    goalYM,
    getGoal,
    isGoalCompleted,
    getTaskColor,
    getPhase,
    getGoalPhases,
    getGoalTasks,
    compareTasksForStepper,
    getTask,
    getVisibleTasks,
    weeksInMonth,
    calculateWeekStats,
    getDaysRemaining,
    getMonthDateBounds,
    validateMilestoneMonth,
    processGoals,
    processMilestones,
    getCompletedGoalsArchive,
    processDailyTasks,
    TOP3_MAX_SLOTS,
    getLogicalTodayIso,
    getTop3IdsForDate,
    getTaskTop3Slot,
    isTaskInTodayTop3,
    getTodayTop3,
    pinTaskToTop3,
    unpinTaskFromTop3,
    toggleTaskInTodayTop3,
    reorderTop3Task,
    swapTop3Tasks,
    carryYesterdayTop3ToToday,
    computeTop3StreakSummary,
    getTaskActualMinOnDate,
    getTaskActualMinInMonth,
    getAllDailyMinutesMap,
    getStreakGoalForDate,
    calculateStreakSummary,
    updateStreakSettings,
    toggleStreakRestDay,
    // Cultivation Rank & Monthly Trial
    CULTIVATION_REALMS,
    MONTHLY_TRIAL_RANKS,
    resolveMonthlyTrialRank,
    getCultivationSummary,
    ascendCultivationRealm,
    toggleCultivationQuietMode,
    markRealmCelebrated,
    // Pre-session Focus Rituals
    normalizeTag,
    normalizeTagKey,
    getFocusRituals,
    getAllKnownTags,
    resolveTaskEffectiveTag,
    getRitualChecklistForTask,
    createRitualTag,
    deleteRitualTag,
    addRitualItem,
    updateRitualItem,
    deleteRitualItem,
    moveRitualItem,
    reorderRitualItems,
    resetFocusRitualsToDefault,
    setRitualCountdownSec,
    // Daily Habits (Công khóa hàng ngày)
    normalizeHabit,
    normalizeHabits,
    parseHabitTargetId,
    getHabit,
    getHabits,
    isHabitScheduledOnDate,
    getHabitDayAchievement,
    computeHabitStreak,
    getHabitSummaryList,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitDay,
    toggleHabitSkipDay,
    setHabitCount,
    stepHabitCount,
    logHabitMinutes,
    // Time helpers
    timeStringToMinutes,
    minutesToTimeString,
    addMinutesToTimeString
  };

  if (typeof window !== 'undefined') {
    window.EdenStore = EdenStore;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = EdenStore;
  }
})();
