/**
 * Eden Garden – UI Renderer & Micro-Interactions
 * Standard: Linear, Raycast, Notion (Subtle Borders, 60fps, Zero CLS)
 */

(function () {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => document.querySelectorAll(selector);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const fmt = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  const DOW = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const DOW_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  let preservedTimelineScrollTop = null;
  let isBacklogExpanded = false;
  let isInboxExpanded = false;

  function toggleBacklog() {
    isBacklogExpanded = !isBacklogExpanded;
    const content = $('#backlog-content');
    const chevron = $('#backlog-chevron');
    if (content) content.classList.toggle('hidden', !isBacklogExpanded);
    if (chevron) chevron.style.transform = isBacklogExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
  }

  function toggleInbox() {
    isInboxExpanded = !isInboxExpanded;
    const content = $('#inbox-content');
    const chevron = $('#inbox-chevron');
    if (content) content.classList.toggle('hidden', !isInboxExpanded);
    if (chevron) chevron.style.transform = isInboxExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
  }

  function expandInbox() {
    isInboxExpanded = true;
    const content = $('#inbox-content');
    const chevron = $('#inbox-chevron');
    if (content) content.classList.remove('hidden');
    if (chevron) chevron.style.transform = 'rotate(180deg)';
  }

  function getCurrentFocusTask(todayTasks) {
    if (!todayTasks || !todayTasks.length) return null;
    const store = window.EdenStore;
    const now = new Date();
    const curMinutes = now.getHours() * 60 + now.getMinutes();

    // 0. Explicit user-chosen focus task (#1 Tiêu điểm)
    if (store && store.getState) {
      const focusedId = store.getState().focusedTaskId;
      if (focusedId) {
        const explicitTask = todayTasks.find(t => t.id === focusedId && t.s !== 'done');
        if (explicitTask) {
          const sM = explicitTask.startTime ? store.timeStringToMinutes(explicitTask.startTime) : null;
          const eM = explicitTask.endTime ? store.timeStringToMinutes(explicitTask.endTime) : (sM !== null ? sM + (explicitTask.min || 45) : null);
          const isActiveNow = sM !== null && eM !== null && curMinutes >= sM && curMinutes <= eM;
          return {
            task: explicitTask,
            type: isActiveNow ? 'active-now' : 'pinned',
            label: isActiveNow ? 'Đang diễn ra bây giờ' : 'Ưu tiên #1 · Tiêu điểm',
            remainingM: isActiveNow ? Math.max(0, eM - curMinutes) : null
          };
        }
      }
    }

    // 1. Task currently within active time window (startTime <= curMinutes <= endTime) and not done
    const activeTimeTask = todayTasks.find(t => {
      if (t.s === 'done' || !t.startTime) return false;
      const sM = store.timeStringToMinutes(t.startTime);
      const eM = t.endTime ? store.timeStringToMinutes(t.endTime) : (sM + (t.min || 45));
      if (sM === null || eM === null) return false;
      return curMinutes >= sM && curMinutes <= eM;
    });

    if (activeTimeTask) {
      const sM = store.timeStringToMinutes(activeTimeTask.startTime);
      const eM = activeTimeTask.endTime ? store.timeStringToMinutes(activeTimeTask.endTime) : (sM + (activeTimeTask.min || 45));
      const remainingM = Math.max(0, eM - curMinutes);
      return {
        task: activeTimeTask,
        type: 'active-now',
        label: 'Đang diễn ra bây giờ',
        remainingM
      };
    }

    // 2. Task explicitly marked 'doing'
    const doingTask = todayTasks.find(t => t.s === 'doing');
    if (doingTask) {
      return {
        task: doingTask,
        type: 'doing',
        label: 'Đang thực hiện',
        remainingM: null
      };
    }

    // 3. Earliest unfinished task of today (respects manual dailyOrder & priority rank)
    const firstUnfinished = todayTasks.find(t => t.s !== 'done');
    if (firstUnfinished) {
      return {
        task: firstUnfinished,
        type: 'next',
        label: 'Ưu tiên #1 hôm nay',
        remainingM: null
      };
    }

    // 4. Next upcoming scheduled task today (startTime > curMinutes)
    const upcoming = todayTasks
      .filter(t => t.s !== 'done' && t.startTime)
      .map(t => ({ task: t, sM: store.timeStringToMinutes(t.startTime) }))
      .filter(x => x.sM !== null && x.sM > curMinutes)
      .sort((a, b) => a.sM - b.sM);

    if (upcoming.length > 0) {
      const nextT = upcoming[0].task;
      const startInM = upcoming[0].sM - curMinutes;
      return {
        task: nextT,
        type: 'upcoming',
        label: startInM <= 60 ? `Bắt đầu sau ${startInM}′` : `Lúc ${nextT.startTime}`,
        startInM
      };
    }

    return null;
  }

  function refreshLucideIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function priorityBadgeHtml(priorityKey, isClickable = false, taskId = null) {
    let text = 'MED';
    let title = 'Vừa (Ước tính sẵn: 45′)';
    let cls = 'bg-[#E6F0EC] dark:bg-[#141D1B] text-[#0D3B38] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38]';

    if (priorityKey === 'HARD' || priorityKey === 'MUST') {
      text = 'HARD';
      title = 'Khó (Ước tính sẵn: 90′) · Ưu tiên cao';
      cls = 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30';
    } else if (priorityKey === 'EASY' || priorityKey === 'BONUS') {
      text = 'EASY';
      title = 'Dễ (Ước tính sẵn: 20′)';
      cls = 'bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/60 dark:border-[#2A3B38]';
    }

    if (isClickable && taskId) {
      return `<button type="button" data-act="cycle-priority" data-id="${taskId}" title="${title} · Bấm để đổi mức ưu tiên (HARD → MED → EASY)" class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] border transition hover:opacity-85 active:scale-95 cursor-pointer select-none shadow-sm dark:shadow-none ${cls}">
        <span>${text}</span>
        <svg class="w-2.5 h-2.5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7" /></svg>
      </button>`;
    }

    return `<span title="${title}" class="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] border ${cls}">${text}</span>`;
  }

  function renderTop3SlotBadge(taskId) {
    const store = window.EdenStore;
    if (!store || typeof store.getTaskTop3Slot !== 'function') return '';
    const slot = store.getTaskTop3Slot(taskId);
    if (!slot) return '';
    return `<span class="inline-flex items-center gap-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#F59E0B]/50 dark:border-[#FBBF24]/35 px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-[0.04em] shrink-0" title="Nằm trong Top 3 Việc Quan Trọng Nhất hôm nay">★ TOP ${slot}</span>`;
  }

  // Helper renderer cho các task trong danh sách hôm nay (cho phép chỉnh thứ tự ưu tiên bằng tay, đổi priority, kéo thả)
  function renderTodayFocusItem(t, index = -1, totalUnfinishedCount = 0) {
    const store = window.EdenStore;
    const g = store.getGoal(t.g);
    const isDone = t.s === 'done';
    const isDoing = t.s === 'doing';
    const isPaused = t.s === 'PAUSED';
    const phase = store.getPhase(t.phaseId);
    const taskColor = store.getTaskColor(t);
    const top3Slot = (store && typeof store.getTaskTop3Slot === 'function') ? store.getTaskTop3Slot(t.id) : 0;

    let statusIconName = 'circle';
    let statusIconClass = 'text-[#94A3B8] dark:text-[#52605D]';
    let statusTitle = 'Chờ làm (Bấm để đổi)';
    if (isDone) {
      statusIconName = 'check-circle-2';
      statusIconClass = 'text-[#0F766E] dark:text-[#2DD4BF]';
      statusTitle = 'Đã xong (Bấm để đổi)';
    } else if (isPaused) {
      statusIconName = 'pause-circle';
      statusIconClass = 'text-[#B45309] dark:text-[#FBBF24]';
      statusTitle = 'Tạm dừng (Bấm để tiếp tục)';
    } else if (isDoing) {
      statusIconName = 'clock';
      statusIconClass = 'text-[#B45309] dark:text-[#FBBF24]';
      statusTitle = 'Đang làm (Bấm để đổi)';
    }

    const rankBadgeHtml = !isDone && index === 0
      ? `<span class="inline-flex items-center justify-center font-mono font-bold uppercase tracking-[0.05em] text-[10px] px-1.5 py-0.5 rounded bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 shrink-0" title="Tiêu điểm chính">#1</span>`
      : '';

    const timeHtml = t.startTime
      ? `<span class="font-mono text-[10px] text-[#52605D] dark:text-[#94A3B8] flex items-center gap-0.5">⏰ ${t.startTime}${t.endTime ? '–' + t.endTime : ''}</span>`
      : `<span class="font-mono text-[10px] text-[#52605D] dark:text-[#94A3B8] flex items-center gap-0.5">⏱ ${t.min || 45}′</span>`;

    const canMoveUp = !isDone && index > -1; // có thể di chuyển lên
    const canMoveDown = !isDone && index > -1 && index < totalUnfinishedCount - 1;

    return `
      <div draggable="${!isDone}" data-drag-today="${t.id}" data-task-card="${t.id}"
           class="group flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] dark:hover:border-[#2DD4BF]/40 transition shadow-sm dark:shadow-none ${isDone ? 'opacity-65' : ''}"
           style="border-left: 3.5px solid ${taskColor};">
        
        <!-- Left: Drag Handle, Rank, Status Checkbox, Title & Goal -->
        <div class="flex items-center gap-2 min-w-0 flex-1">
          ${!isDone ? `
            <div class="drag-handle text-[#94A3B8] hover:text-[#0D3B38] dark:text-[#52605D] dark:hover:text-[#F8FAFC] cursor-grab active:cursor-grabbing shrink-0 opacity-60 group-hover:opacity-100 transition-opacity" title="Kéo thả để sắp xếp thứ tự ưu tiên">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>
            </div>
          ` : ''}

          ${rankBadgeHtml}

          <button data-act="cycle-task" data-id="${t.id}" title="${statusTitle}"
                  class="btn-status-cycle shrink-0 transition-transform active:scale-125 focus:outline-none">
            <i data-lucide="${statusIconName}" class="w-4 h-4 ${statusIconClass}"></i>
          </button>

          <div class="min-w-0 flex-1">
            <p class="text-xs font-semibold text-[#0D3B38] dark:text-[#F8FAFC] truncate ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : ''}" title="${esc(t.title)}">
              ${esc(t.title)}
            </p>
            ${(isPaused || t.checkpointNote) ? `
              <div class="mt-0.5 flex items-center gap-1 text-[10px] text-[#92400E] dark:text-[#FBBF24] font-medium">
                <i data-lucide="${isPaused ? 'pause-circle' : 'bookmark'}" class="w-2.5 h-2.5 text-[#FBBF24] shrink-0"></i>
                <span class="truncate max-w-[240px]">${isPaused ? 'Tạm dừng' : ''}${t.checkpointNote ? `${isPaused ? ' · ' : ''}<i>${esc(t.checkpointNote)}</i>` : ''}</span>
              </div>
            ` : ''}
            <div class="flex items-center gap-1.5 flex-wrap mt-0.5 text-[10px] text-[#52605D] dark:text-[#94A3B8]">
              ${g ? `
                <span class="inline-flex items-center gap-1 font-medium text-[#0D3B38] dark:text-[#F8FAFC]">
                  <span class="h-1.5 w-1.5 rounded-full shrink-0" style="background-color:${taskColor}"></span>
                  <span class="truncate max-w-[100px]">${esc(g.name)}</span>
                </span>
                <span class="text-[#DCE5E2] dark:text-[#52605D]">•</span>
              ` : ''}
              ${phase ? `<span class="text-[#52605D] dark:text-[#94A3B8] truncate max-w-[90px]">${esc(phase.name)}</span><span class="text-[#DCE5E2] dark:text-[#52605D]">•</span>` : ''}
              ${t.tag ? `<span class="rounded px-1.5 py-0.2 font-mono font-semibold bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/40 dark:border-[#2A3B38]">#${esc(t.tag)}</span>` : ''}
              ${timeHtml}
              <span data-task-today-actual="${t.id}" class="${t.actualMin ? '' : 'hidden '}font-mono text-[10px] text-[#0F766E] dark:text-[#2DD4BF]">⏱ Đã học: ${t.actualMin || 0}/${t.min}′</span>
            </div>
          </div>
        </div>

        <!-- Right: Clickable Priority Badge & Zero-Gap Action Controls -->
        <div class="flex items-center gap-1.5 shrink-0">
          ${priorityBadgeHtml(t.priority, true, t.id)}

          <div class="hidden group-hover:flex touch-actions-row items-center gap-0.5">
            ${!isDone ? `
              <button data-act="toggle-top3" data-id="${t.id}" title="${top3Slot ? `Bỏ khỏi Top 3 (#${top3Slot})` : 'Ghim vào Top 3 Việc Quan Trọng Nhất hôm nay'}"
                      class="rounded p-1 ${top3Slot ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#2DD4BF]'} hover:bg-[#E6F0EC] dark:hover:bg-[#0D3B38] transition">
                <i data-lucide="pin" class="w-3.5 h-3.5"></i>
              </button>
              <!-- Set as Focus #1 Button -->
              <button data-act="set-today-focus" data-id="${t.id}" title="Đặt làm Tiêu điểm #1 ngay"
                      class="rounded p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#2DD4BF] hover:bg-[#E6F0EC] dark:hover:bg-[#0D3B38] transition">
                <i data-lucide="crosshair" class="w-3.5 h-3.5"></i>
              </button>

              <!-- Reorder Up Button -->
              <button data-act="reorder-today" data-id="${t.id}" data-dir="-1" title="Tăng thứ tự ưu tiên (Lên)"
                      ${canMoveUp ? '' : 'disabled'}
                      class="rounded p-1 ${canMoveUp ? 'text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#141D1B]' : 'bg-[#E2E8F0] text-[#94A3B8] dark:bg-transparent dark:text-[#52605D] cursor-not-allowed'} transition">
                <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
              </button>

              <!-- Reorder Down Button -->
              <button data-act="reorder-today" data-id="${t.id}" data-dir="1" title="Giảm thứ tự ưu tiên (Xuống)"
                      ${canMoveDown ? '' : 'disabled'}
                      class="rounded p-1 ${canMoveDown ? 'text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#141D1B]' : 'bg-[#E2E8F0] text-[#94A3B8] dark:bg-transparent dark:text-[#52605D] cursor-not-allowed'} transition">
                <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
              </button>
            ` : ''}

            <button data-act="open-timer" data-id="${t.id}" title="Bật bấm giờ" class="rounded p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#2DD4BF] hover:bg-[#E6F0EC] dark:hover:bg-[#0D3B38] transition">
              <i data-lucide="timer" class="w-3.5 h-3.5"></i>
            </button>
            <button data-act="edit-task" data-id="${t.id}" title="Sửa / Xóa task" class="rounded p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#141D1B] transition">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // --- TASK CARD RENDERER (ZERO CLS, LINEAR STYLE) ---
  function renderTaskCard(t, isDraggable = false) {
    const store = window.EdenStore;
    const g = store.getGoal(t.g);
    const isDone = t.s === 'done';
    const isDoing = t.s === 'doing';
    const isPaused = t.s === 'PAUSED';
    const phase = store.getPhase(t.phaseId);
    const deadline = t.deadline || (t.isExam ? t.d : '');

    let statusIconName = 'circle';
    let statusIconClass = 'text-[#94A3B8] dark:text-[#52605D]';
    let statusTitle = 'Chờ làm (Bấm để đổi)';
    if (isDone) {
      statusIconName = 'check-circle-2';
      statusIconClass = 'text-[#0F766E] dark:text-[#2DD4BF]';
      statusTitle = 'Đã xong (Bấm để đổi)';
    } else if (isPaused) {
      statusIconName = 'pause-circle';
      statusIconClass = 'text-[#B45309] dark:text-[#FBBF24]';
      statusTitle = 'Tạm dừng (Bấm để tiếp tục)';
    } else if (isDoing) {
      statusIconName = 'clock';
      statusIconClass = 'text-[#B45309] dark:text-[#FBBF24]';
      statusTitle = 'Đang làm (Bấm để đổi)';
    }

    const taskColor = store.getTaskColor(t);

    return `
      <div ${isDraggable ? `draggable="true" data-drag="${t.id}"` : ''}
           data-task-card="${t.id}"
           class="task-card group flex flex-col justify-between cursor-pointer"
           style="border-left: 3.5px solid ${taskColor};">
        
        <!-- ROW 1: Checkbox + Title + Zero-CLS Action Overlay -->
        <div class="flex items-start gap-2 min-w-0 pr-1">
          <button data-act="cycle-task" data-id="${t.id}" title="${statusTitle}"
                  class="btn-status-cycle mt-0.5 shrink-0 transition-transform active:scale-125 focus:outline-none">
            <i data-lucide="${statusIconName}" class="w-4 h-4 ${statusIconClass}"></i>
          </button>

          <div class="min-w-0 flex-1">
            <p class="task-title text-[13px] font-medium leading-snug text-[#0D3B38] dark:text-[#F8FAFC] line-clamp-2 ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : ''}">
              ${esc(t.title)}
            </p>
            ${t.checkpointNote ? `
              <div class="mt-1 flex items-start gap-1 text-[11px] text-[#92400E] dark:text-[#FBBF24]" title="Ghi chú điểm dừng: ${esc(t.checkpointNote)}">
                <i data-lucide="pause-circle" class="w-3 h-3 text-[#FBBF24] shrink-0 mt-0.5"></i>
                <span class="truncate italic">${esc(t.checkpointNote)}</span>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- FLOATING ACTION OVERLAY (ABSOLUTE - NO PADDING SHIFT) -->
        <div class="task-actions-overlay">
          <button data-act="toggle-top3" data-id="${t.id}" title="${store.getTaskTop3Slot && store.getTaskTop3Slot(t.id) ? 'Bỏ khỏi Top 3 hôm nay' : 'Ghim vào Top 3 hôm nay'}" class="action-btn ${store.getTaskTop3Slot && store.getTaskTop3Slot(t.id) ? 'text-[#B45309] dark:text-[#FBBF24]' : 'hover:text-[#0D3B38] dark:hover:text-[#2DD4BF]'}">
            <i data-lucide="pin" class="w-3.5 h-3.5"></i>
          </button>
          <button data-act="open-timer" data-id="${t.id}" title="Bấm giờ task này" class="action-btn hover:text-[#0D3B38] dark:hover:text-[#2DD4BF]">
            <i data-lucide="timer" class="w-3.5 h-3.5"></i>
          </button>
          <button data-act="edit-task" data-id="${t.id}" title="Sửa task (E)" class="action-btn hover:text-[#0D3B38] dark:hover:text-[#F8FAFC]">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button data-act="prompt-del-task" data-id="${t.id}" title="Xóa task (Delete)" class="action-btn hover:text-[#E55353] dark:hover:text-[#F87171]">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <!-- ROW 2: Metadata Badges -->
        <div class="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#52605D] dark:text-[#94A3B8] min-w-0 flex-wrap">
          ${renderTop3SlotBadge(t.id)}
          ${isPaused && !t.checkpointNote ? `<span class="inline-flex items-center gap-1 font-bold uppercase tracking-[0.05em] rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 px-1.5 py-0.5 text-[10px]"><i data-lucide="pause" class="w-2.5 h-2.5"></i> Tạm dừng</span>` : ''}
          ${priorityBadgeHtml(t.priority)}
          
          ${phase ? `<span class="rounded-md bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-[#2A3B38] px-1.5 py-0.5 text-[10px] font-semibold truncate max-w-[110px]" title="Giai đoạn: ${esc(phase.name)}">${esc(phase.name)}</span>` : ''}
          ${t.tag ? `<span class="rounded-md bg-[#E6F0EC] text-[#0F766E] dark:bg-[#0D3B38]/80 dark:text-[#2DD4BF] border border-[#2DD4BF]/40 dark:border-[#2A3B38] px-1.5 py-0.5 text-[10px] font-mono font-semibold">#${esc(t.tag)}</span>` : ''}
          
          ${t.isExam ? `<span class="inline-flex items-center gap-0.5 text-[#92400E] dark:text-[#FBBF24] font-bold uppercase tracking-[0.05em] shrink-0 text-[10px]" title="Cột mốc quan trọng"><i data-lucide="trophy" class="w-3 h-3 text-[#FBBF24]"></i> MỐC</span>` : ''}

          <!-- Right Aligned: Timer & Deadline -->
          <div class="ml-auto flex items-center gap-2 shrink-0 font-mono text-[11px] text-[#52605D] dark:text-[#94A3B8] tabular-nums">
            <button data-act="open-timer" data-id="${t.id}" class="hover:text-[#0D3B38] dark:hover:text-[#2DD4BF] flex items-center gap-0.5 transition" title="Mở Timer">
              <i data-lucide="timer" class="w-3 h-3 text-[#0F766E] dark:text-[#2DD4BF]"></i>
              <span data-task-actual-text="${t.id}">${t.actualMin ? `${t.actualMin}/${t.min}′` : `${t.min}′`}</span>
            </button>

            ${deadline ? (
              isDone
                ? `<span data-task-deadline="${t.id}" class="flex items-center gap-0.5 text-[#0F766E] dark:text-[#2DD4BF] font-semibold" title="Đã hoàn thành (Hạn: ${fmt(new Date(deadline + 'T00:00:00'))})"><i data-lucide="check" class="w-3 h-3"></i> Đã hoàn thành</span>`
                : `<span data-task-deadline="${t.id}" class="flex items-center gap-0.5 text-[#E55353] dark:text-[#F87171] font-medium" title="Hạn chót"><i data-lucide="flag" class="w-3 h-3"></i> ${fmt(new Date(deadline + 'T00:00:00'))}</span>`
            ) : ''}
          </div>
        </div>

      </div>
    `;
  }

  // --- FINE-GRAINED OPTIMISTIC UPDATE ---
  function patchTaskCardActualMin(taskId) {
    if (taskId === null || taskId === undefined || taskId === '') return false;
    const store = window.EdenStore;
    const taskObj = store && store.getTask ? store.getTask(taskId) : null;
    if (!taskObj) return false;
    const actMin = Number(taskObj.actualMin) || 0;
    const estMin = Number(taskObj.min) || 0;
    let patched = false;

    const kanbanEls = $$(`[data-task-actual-text="${taskId}"]`);
    if (kanbanEls && kanbanEls.length > 0) {
      const label = actMin ? `${actMin}/${estMin}′` : `${estMin}′`;
      kanbanEls.forEach(el => {
        if (el.textContent !== label) el.textContent = label;
        patched = true;
      });
    }

    const tlEls = $$(`[data-task-timeline-actual="${taskId}"]`);
    if (tlEls && tlEls.length > 0) {
      const tlLabel = `⏱ Đã học: ${actMin}/${estMin}′`;
      tlEls.forEach(el => {
        const span = el.querySelector('span');
        if (span && span.textContent !== tlLabel) span.textContent = tlLabel;
        if (actMin > 0) {
          if (el.dataset && el.dataset.compactActual === '1') {
            el.classList.add('hidden', 'group-hover:flex');
            el.classList.remove('flex');
          } else {
            el.classList.remove('hidden', 'group-hover:flex');
            el.classList.add('flex');
          }
        } else {
          el.classList.add('hidden');
          el.classList.remove('flex', 'group-hover:flex');
        }
        patched = true;
      });
    }

    const todayEls = $$(`[data-task-today-actual="${taskId}"]`);
    if (todayEls && todayEls.length > 0) {
      const todayLabel = `⏱ Đã học: ${actMin}/${estMin}′`;
      todayEls.forEach(el => {
        if (el.textContent !== todayLabel) el.textContent = todayLabel;
        if (actMin > 0) el.classList.remove('hidden');
        else el.classList.add('hidden');
        patched = true;
      });
    }

    return patched;
  }

  function patchTaskCardStatus(taskId, newStatus) {
    const cards = $$(`[data-task-card="${taskId}"]`);
    if (!cards || cards.length === 0) return false;

    const store = window.EdenStore;
    const taskObj = store && store.getTask ? store.getTask(taskId) : null;
    const deadlineStr = taskObj ? (taskObj.deadline || (taskObj.isExam ? taskObj.d : '')) : '';

    cards.forEach(card => {
      const isCalBlock = card.classList.contains('cal-task-block');
      const titleEl = card.querySelector('.task-title');
      const cycleBtn = card.querySelector('.btn-status-cycle');
      const deadlineEl = card.querySelector(`[data-task-deadline="${taskId}"]`);

      if (deadlineEl && deadlineStr) {
        const formattedDl = fmt(new Date(deadlineStr + 'T00:00:00'));
        if (newStatus === 'done') {
          deadlineEl.className = 'flex items-center gap-0.5 text-[#0F766E] dark:text-[#2DD4BF] font-semibold';
          deadlineEl.title = `Đã hoàn thành (Hạn: ${formattedDl})`;
          deadlineEl.innerHTML = `<i data-lucide="check" class="w-3 h-3"></i> Đã hoàn thành`;
        } else {
          deadlineEl.className = 'flex items-center gap-0.5 text-[#E55353] dark:text-[#F87171] font-medium';
          deadlineEl.title = 'Hạn chót';
          deadlineEl.innerHTML = `<i data-lucide="flag" class="w-3 h-3"></i> ${formattedDl}`;
        }
      }

      if (isCalBlock) {
        card.classList.toggle('is-done', newStatus === 'done');
      }

      if (newStatus === 'done') {
        if (titleEl) {
          titleEl.classList.add('line-through');
          if (!isCalBlock) {
            titleEl.classList.add('text-[#94A3B8]', 'dark:text-[#52605D]');
          } else {
            titleEl.classList.add('opacity-75');
          }
        }
        if (cycleBtn) {
          const iconColor = isCalBlock ? 'text-white' : 'text-[#0F766E] dark:text-[#2DD4BF]';
          cycleBtn.innerHTML = `<i data-lucide="check-circle-2" class="w-3.5 h-3.5 ${iconColor}"></i>`;
        }
      } else if (newStatus === 'doing') {
        if (titleEl) {
          titleEl.classList.remove('line-through', 'text-[#94A3B8]', 'text-slate-400', 'dark:text-slate-500', 'dark:text-[#52605D]', 'opacity-75');
        }
        if (cycleBtn) {
          const iconColor = isCalBlock ? 'text-amber-200' : 'text-[#B45309] dark:text-[#FBBF24]';
          cycleBtn.innerHTML = `<i data-lucide="clock" class="w-3.5 h-3.5 ${iconColor}"></i>`;
        }
      } else if (newStatus === 'PAUSED') {
        if (titleEl) {
          titleEl.classList.remove('line-through', 'text-[#94A3B8]', 'text-slate-400', 'dark:text-slate-500', 'dark:text-[#52605D]', 'opacity-75');
        }
        if (cycleBtn) {
          const iconColor = isCalBlock ? 'text-amber-200' : 'text-[#B45309] dark:text-[#FBBF24]';
          cycleBtn.innerHTML = `<i data-lucide="pause-circle" class="w-3.5 h-3.5 ${iconColor}"></i>`;
        }
      } else {
        if (titleEl) {
          titleEl.classList.remove('line-through', 'text-[#94A3B8]', 'text-slate-400', 'dark:text-slate-500', 'dark:text-[#52605D]', 'opacity-75');
        }
        if (cycleBtn) {
          const iconColor = isCalBlock ? 'text-white/85' : 'text-[#94A3B8] dark:text-[#52605D]';
          cycleBtn.innerHTML = `<i data-lucide="circle" class="w-3.5 h-3.5 ${iconColor}"></i>`;
        }
      }
    });

    refreshLucideIcons();
    return true;
  }

  function hexToRgba(hex, alpha = 0.15) {
    if (!hex || typeof hex !== 'string') return `rgba(16, 185, 129, ${alpha})`;
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    if (c.length !== 6) return `rgba(16, 185, 129, ${alpha})`;
    const num = parseInt(c, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function isLightColor(hex) {
    if (!hex || typeof hex !== 'string') return false;
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    if (c.length !== 6) return false;
    const num = parseInt(c, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 170;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  // --- TIME-BLOCK OVERLAPPING ALGORITHM (GOOGLE CALENDAR SPEC) ---
  function computeTaskOverlaps(tasks) {
    const store = window.EdenStore;
    if (!tasks || !tasks.length) return [];

    const items = tasks.map(t => {
      const sMin = store.timeStringToMinutes(t.startTime) || 0;
      let dur = 45;
      if (t.endTime) {
        const eM = store.timeStringToMinutes(t.endTime);
        if (eM !== null && eM > sMin) dur = eM - sMin;
        else dur = t.min || 45;
      } else {
        dur = t.min || 45;
      }
      dur = Math.max(15, dur);
      const eMin = Math.min(1440, sMin + dur);
      dur = Math.max(15, eMin - sMin);
      return { task: t, sMin, eMin, dur, col: 0, totalCols: 1, colSpan: 1, leftPct: 0, widthPct: 100 };
    }).sort((a, b) => a.sMin - b.sMin || (b.dur - a.dur));

    // 1. Group into collision clusters (connected components of overlapping chains)
    const clusters = [];
    let currentCluster = [];
    let clusterEnd = -1;

    for (const item of items) {
      if (currentCluster.length === 0 || item.sMin < clusterEnd) {
        currentCluster.push(item);
        clusterEnd = Math.max(clusterEnd, item.eMin);
      } else {
        clusters.push(currentCluster);
        currentCluster = [item];
        clusterEnd = item.eMin;
      }
    }
    if (currentCluster.length > 0) clusters.push(currentCluster);

    const result = [];

    // 2. For each cluster, greedily assign columns (Google Calendar standard)
    for (const cluster of clusters) {
      const columns = [];
      for (const item of cluster) {
        let placedCol = -1;
        for (let i = 0; i < columns.length; i++) {
          const lastInCol = columns[i][columns[i].length - 1];
          if (lastInCol.eMin <= item.sMin) {
            columns[i].push(item);
            item.col = i;
            placedCol = i;
            break;
          }
        }
        if (placedCol === -1) {
          item.col = columns.length;
          columns.push([item]);
        }
      }

      const totalCols = columns.length;

      // 3. Google Calendar Staggered Cascade with Peek (Tự động mở rộng & phân tầng trực quan)
      for (const item of cluster) {
        item.totalCols = totalCols;

        if (totalCols === 1) {
          item.leftPct = 0;
          item.widthPct = 100;
        } else {
          // Khi các task trùng hoặc giao nhau:
          // Mỗi bậc trùng giờ được thụt lề thông minh (step = 20% - 22%),
          // đồng thời giữ chiều rộng thẻ rộng rãi (72% - 82%) để KHÔNG bị ép thành dải hẹp khó đọc.
          const step = Math.min(22, Math.floor(54 / totalCols));
          const leftPct = item.col * step;
          const widthPct = Math.min(100 - leftPct, Math.max(76, 100 - (totalCols - 1) * step));
          item.leftPct = leftPct;
          item.widthPct = widthPct;
        }
        result.push(item);
      }
    }

    return result;
  }

  // --- TIMELINE HOURLY VIEW (NOTION & GOOGLE CALENDAR SPEC) ---
  function renderTimeline(weeks) {
    const store = window.EdenStore;
    const state = store.getState();
    const todayIso = store.iso(new Date());

    if (state.wk >= weeks.length) store.setWeek(0);
    const selectedWeek = weeks[state.wk] || weeks[0];
    const { ts, done, total, pct } = store.calculateWeekStats(selectedWeek);

    // 1. Week Selector Tabs & Controls
    const weekTabsHtml = `
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          <button data-act="prev-wk" class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] p-1.5 text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] shadow-sm dark:shadow-none transition" title="Tuần trước">
            <i data-lucide="chevron-left" class="w-4 h-4"></i>
          </button>

          ${weeks.map((x, i) => {
            const p = store.calculateWeekStats(x).pct;
            const isSel = i === state.wk;
            return `
              <button data-act="select-wk" data-i="${i}"
                      class="rounded-xl border px-3 py-1.5 text-xs font-semibold transition shrink-0 ${isSel ? 'border-[#0D3B38] bg-[#0D3B38] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#121817] font-bold shadow-sm dark:shadow-none' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] text-[#52605D] dark:text-[#94A3B8] hover:bg-[#E6F0EC] hover:text-[#0D3B38] dark:hover:bg-[#141D1B] shadow-sm dark:shadow-none'}">
                Tuần ${i + 1} <span class="font-mono text-[11px] opacity-80">(${fmt(x[0])} – ${fmt(x[6])})</span>
              </button>
            `;
          }).join('')}

          <button data-act="next-wk" class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] p-1.5 text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] shadow-sm dark:shadow-none transition" title="Tuần sau">
            <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="font-semibold text-[#0D3B38] dark:text-[#F8FAFC] font-mono">
            ${done}/${total} xong · <span class="text-[#0F766E] dark:text-[#2DD4BF]">${pct}%</span>
          </span>
          <span class="text-[#DCE5E2] dark:text-[#2A3B38]">|</span>
          <span class="text-[#52605D] dark:text-[#94A3B8] font-medium hidden md:inline">💡 Kéo chọn khoảng giờ trên bảng để lên lịch cụ thể</span>
        </div>
      </div>
    `;

    // 2. Calendar Header (Day columns)
    const headerColsHtml = selectedWeek.map(d => {
      const k = store.iso(d);
      const isOut = d.getMonth() !== state.m;
      const isToday = k === todayIso;
      const dayTasks = ts.filter(t => t.d === k);

      return `
        <div class="flex-1 min-w-[150px] px-2 py-2.5 text-center border-l border-[#DCE5E2] dark:border-[#2A3B38] ${isOut ? 'opacity-45' : ''} ${isToday ? 'bg-[#E6F0EC] dark:bg-[#0D3B38]/40' : ''}">
          <div class="text-[11px] uppercase tracking-[0.05em] font-bold ${isToday ? 'text-[#0D3B38] dark:text-[#2DD4BF]' : 'text-[#52605D] dark:text-[#94A3B8]'}">
            ${DOW_SHORT[d.getDay()]}
          </div>
          <div class="mt-0.5 flex items-center justify-center gap-1.5">
            ${isToday ? `
              <span class="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] font-extrabold text-sm shadow-sm dark:shadow-none ring-2 ring-[#2DD4BF]/50 dark:ring-[#2DD4BF]/30">
                ${d.getDate()}
              </span>
            ` : `
              <span class="inline-flex h-7 w-7 items-center justify-center text-sm font-semibold text-[#0D3B38] dark:text-[#F8FAFC]">
                ${d.getDate()}
              </span>
            `}
            <span class="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FFFFFF] dark:bg-[#1A2422] border border-[#DCE5E2] dark:border-[#2A3B38] px-1 text-[10px] font-mono font-bold text-[#52605D] dark:text-[#94A3B8]" title="${dayTasks.length} nhiệm vụ">
              ${dayTasks.length}
            </span>
          </div>
        </div>
      `;
    }).join('');

    // 3. Time Axis Labels (24 hours)
    let timeAxisLabelsHtml = '';
    for (let h = 0; h < 24; h++) {
      const isFirst = h === 0;
      const isLast = h === 23;
      timeAxisLabelsHtml += `
        <div class="h-[60px] relative text-right pr-2">
          <span class="font-mono text-[10px] text-[#52605D] dark:text-[#52605D] absolute ${isFirst ? 'top-1' : '-top-2.5'} right-2">
            ${pad2(h)}:00
          </span>
          ${isLast ? `
            <span class="font-mono text-[10px] text-[#52605D] dark:text-[#52605D] absolute bottom-0.5 right-2">
              24:00
            </span>
          ` : ''}
        </div>
      `;
    }

    // 5. Hourly Day Columns
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const hourlyColsHtml = selectedWeek.map(d => {
      const k = store.iso(d);
      const isToday = k === todayIso;
      const timedTasks = ts.filter(t => t.d === k && t.startTime);
      const overlappedItems = computeTaskOverlaps(timedTasks);

      let cellsHtml = '';
      for (let h = 0; h < 24; h++) {
        cellsHtml += `
          <div class="cal-hour-cell h-[60px] border-b border-[#DCE5E2]/65 dark:border-[#2A3B38]/60 relative hover:bg-[#E6F0EC]/55 dark:hover:bg-[#2DD4BF]/[0.05] transition-colors cursor-pointer"
               data-drop="${k}" data-drop-time="${pad2(h)}:00" data-hour="${h}" data-day="${k}"
               title="Bấm hoặc kéo để đặt lịch ${pad2(h)}:00 (${DOW_SHORT[d.getDay()]})">
            <div class="cal-half-hour-line absolute left-0 right-0 top-[30px] border-b border-dashed border-[#DCE5E2]/55 dark:border-[#2A3B38]/35 pointer-events-none"></div>
          </div>
        `;
      }

      // Time Block Cards (Google Calendar Overlap Standard)
      const blocksHtml = overlappedItems.map(item => {
        const t = item.task;
        const g = store.getGoal(t.g);
        const isDone = t.s === 'done';
        const isDoing = t.s === 'doing';
        const isPaused = t.s === 'PAUSED';
        const widthPct = item.widthPct;
        const leftPct = item.leftPct;
        const topPx = Math.max(2, item.sMin);
        const heightPx = Math.max(16, item.dur - 2);
        const isShort = heightPx < 26; // 15-20 mins
        const isCompact = heightPx >= 26 && heightPx < 42; // 25-35 mins (e.g. 30m tasks)

        const taskColor = store.getTaskColor(t);
        const isLight = isLightColor(taskColor);
        const textColor = isLight ? '#0f172a' : '#ffffff';
        const subTextColor = isLight ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.9)';
        const mutedTextColor = isLight ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.72)';

        let prioBadge = `<span class="inline-flex rounded px-1 text-[9px] font-bold ${isLight ? 'bg-black/15 text-slate-900 border border-black/10' : 'bg-black/25 text-white border border-white/25'}">${t.priority === 'HARD' ? 'H' : (t.priority === 'EASY' ? 'E' : 'M')}</span>`;

        return `
          <div draggable="true" data-drag="${t.id}" data-task-card="${t.id}"
               class="cal-task-block group absolute select-none ${isDone ? 'is-done' : ''}"
               style="top: ${topPx}px; height: ${heightPx}px; --task-h: ${heightPx}px; left: calc(${leftPct.toFixed(2)}% + 1px); width: calc(${widthPct.toFixed(2)}% - 3px); z-index: ${10 + item.col * 5}; background-color: ${taskColor}; color: ${textColor};"
               title="${esc(t.title)} (${t.startTime}${t.endTime ? ` – ${t.endTime}` : ''})">
            
            <!-- Quick Action Buttons (Hiện gọn khi hover ở góc trên phải) -->
            <div class="touch-actions-overlay absolute right-1 top-1 z-20 flex items-center gap-0.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity bg-black/45 rounded shadow-sm border border-white/20 px-0.5 py-0.5 text-white">
              <button data-act="open-timer" data-id="${t.id}" class="action-btn p-0.5 text-white hover:text-emerald-300 rounded" title="Bấm giờ">
                <i data-lucide="timer" class="w-3 h-3"></i>
              </button>
              <button data-act="edit-task" data-id="${t.id}" class="action-btn p-0.5 text-white hover:text-sky-300 rounded" title="Sửa (E)">
                <i data-lucide="pencil" class="w-3 h-3"></i>
              </button>
            </div>

            ${isShort ? `
              <!-- IDLE VIEW (15-20 PHÚT): 1 dòng tinh gọn có cả Checkbox + Tên + Giờ -->
              <div class="flex items-center gap-1.5 min-w-0 h-full leading-none pr-0.5 group-hover:hidden">
                <button data-act="cycle-task" data-id="${t.id}" class="btn-status-cycle shrink-0 focus:outline-none transition-transform active:scale-125" title="Đổi trạng thái">
                  <i data-lucide="${isDone ? 'check-circle-2' : (isPaused ? 'pause-circle' : (isDoing ? 'clock' : 'circle'))}"
                     class="w-3.5 h-3.5 ${isLight ? (isDone ? 'text-emerald-700' : (isPaused ? 'text-amber-700' : 'text-slate-700')) : (isDone ? 'text-white' : (isPaused ? 'text-amber-200' : 'text-white/85'))}"></i>
                </button>
                <span class="task-title font-bold text-[11px] leading-none truncate flex-1 min-w-0 ${isDone ? 'line-through opacity-75' : ''}">
                  ${esc(t.title)}
                </span>
                <span class="text-[9.5px] font-mono font-bold opacity-90 shrink-0 ml-auto whitespace-nowrap pl-1" style="color: ${textColor};">
                  ${t.startTime}${t.endTime ? `–${t.endTime}` : ''}
                </span>
              </div>
            ` : (isCompact ? `
              <!-- IDLE VIEW (25-35 PHÚT): 2 dòng tối ưu không gian cho Tên & Giờ -->
              <div class="flex flex-col justify-between h-full min-w-0 py-0.5 overflow-hidden group-hover:hidden">
                <div class="flex items-center gap-1.5 min-w-0">
                  <button data-act="cycle-task" data-id="${t.id}" class="btn-status-cycle shrink-0 focus:outline-none transition-transform active:scale-125" title="Đổi trạng thái">
                    <i data-lucide="${isDone ? 'check-circle-2' : (isPaused ? 'pause-circle' : (isDoing ? 'clock' : 'circle'))}"
                       class="w-3.5 h-3.5 ${isLight ? (isDone ? 'text-emerald-700' : (isPaused ? 'text-amber-700' : 'text-slate-700')) : (isDone ? 'text-white' : (isPaused ? 'text-amber-200' : 'text-white/85'))}"></i>
                  </button>
                  <span class="task-title font-bold text-[11.5px] leading-tight truncate flex-1 min-w-0 ${isDone ? 'line-through opacity-75' : ''}">
                    ${esc(t.title)}
                  </span>
                </div>
                <div class="flex items-center gap-1.5 text-[10px] font-mono font-medium pl-5 leading-none" style="color: ${subTextColor};">
                  <span class="tracking-tight font-bold" style="color: ${textColor};">
                    ${t.startTime}${t.endTime ? ` – ${t.endTime}` : ''}
                  </span>
                  ${t.min ? `<span class="opacity-80">(${t.min}′)</span>` : ''}
                  ${prioBadge}
                  ${isPaused ? `<span class="bg-amber-300 text-amber-950 font-bold px-1 rounded text-[8.5px]">Tạm dừng</span>` : ''}
                  ${t.isExam ? `<span class="bg-amber-300 text-amber-950 font-bold px-1 rounded text-[8.5px]">Mốc</span>` : ''}
                </div>
              </div>
            ` : '')}

            <!-- FULL / HOVER VIEW: Tự động bung mở toàn bộ tên đầy đủ & khung giờ rõ nét -->
            <div class="${(isShort || isCompact) ? 'hidden group-hover:flex' : 'flex'} flex-col justify-start min-h-full min-w-0 pr-0.5 overflow-hidden group-hover:overflow-visible">
              <!-- DÒNG 1: Checkbox trạng thái + Tên task đầy đủ (rộng rãi 100%, dễ nhìn nhất) -->
              <div class="flex items-start gap-1.5 min-w-0">
                <button data-act="cycle-task" data-id="${t.id}" class="btn-status-cycle shrink-0 mt-0.5 focus:outline-none transition-transform active:scale-125" title="Đổi trạng thái">
                  <i data-lucide="${isDone ? 'check-circle-2' : (isPaused ? 'pause-circle' : (isDoing ? 'clock' : 'circle'))}"
                     class="w-3.5 h-3.5 ${isLight ? (isDone ? 'text-emerald-700' : (isPaused ? 'text-amber-700' : 'text-slate-700')) : (isDone ? 'text-white' : (isPaused ? 'text-amber-200' : 'text-white/85'))}"></i>
                </button>
                <span class="task-title font-bold text-xs leading-snug break-words flex-1 min-w-0 ${isDone ? 'line-through opacity-75' : ''}">
                  ${esc(t.title)}
                </span>
              </div>

              <!-- DÒNG 2: Khoảng thời gian in đậm rõ ràng ở DƯỚI tên task -->
              <div class="mt-1 flex items-center flex-wrap gap-1.5 text-[10.5px] font-mono font-medium pl-5" style="color: ${subTextColor};">
                <span class="tracking-tight font-bold" style="color: ${textColor};">
                  ${t.startTime}${t.endTime ? ` – ${t.endTime}` : ''}
                </span>
                ${t.min ? `<span class="opacity-85 font-semibold">(${t.min}′)</span>` : ''}
                ${prioBadge}
                ${isPaused ? `<span class="bg-amber-300 text-amber-950 font-bold px-1 rounded text-[9px] inline-flex items-center gap-0.5 shadow-sm"><i data-lucide="pause" class="w-2.5 h-2.5"></i> Tạm dừng</span>` : ''}
                ${t.isExam ? `<span class="bg-amber-300 text-amber-950 font-bold px-1 rounded text-[9px] inline-flex items-center gap-0.5 shadow-sm"><i data-lucide="award" class="w-2.5 h-2.5"></i> Mốc</span>` : ''}
              </div>

              <!-- DÒNG 3 (Luôn bung mở khi hover hoặc khi block đủ cao): Ghi chú điểm dừng hoặc Tiến độ -->
              ${t.checkpointNote ? `
                <div class="${heightPx < 65 ? 'hidden group-hover:flex' : 'flex'} mt-1 items-center gap-1 text-[10px] pl-5 opacity-90 truncate" title="Điểm dừng: ${esc(t.checkpointNote)}">
                  <i data-lucide="bookmark" class="w-2.5 h-2.5 shrink-0"></i>
                  <span class="truncate italic">${esc(t.checkpointNote)}</span>
                </div>
              ` : ''}
              <div data-task-timeline-actual="${t.id}" data-compact-actual="${heightPx < 75 ? '1' : '0'}" class="${t.actualMin ? (heightPx < 75 ? 'hidden group-hover:flex' : 'flex') : 'hidden'} mt-1 items-center gap-1 text-[10px] font-mono pl-5" style="color: ${mutedTextColor};">
                <span>⏱ Đã học: ${t.actualMin || 0}/${t.min}′</span>
              </div>
            </div>
          </div>
        `;
      }).join('');

      // Now Indicator (Current time coral/red line)
      const nowIndicatorHtml = isToday ? `
        <div class="cal-now-indicator absolute left-0 right-0 z-20 pointer-events-none flex items-center" style="top: ${nowMinutes}px;">
          <span class="w-2.5 h-2.5 -ml-1 rounded-full bg-[#E55353] dark:bg-[#F87171] ring-2 ring-[#FFFFFF] dark:ring-[#1A2422] shadow-sm dark:shadow-none"></span>
          <div class="flex-1 h-[2px] bg-[#E55353] dark:bg-[#F87171]"></div>
        </div>
      ` : '';

      return `
        <div class="cal-day-column relative flex-1 min-w-[150px] border-l border-[#DCE5E2] dark:border-[#2A3B38] select-none min-h-[1440px] h-[1440px] ${isToday ? 'bg-[#E6F0EC]/45 dark:bg-[#0D3B38]/25 is-today' : ''}"
             data-grid-day="${k}" data-drop="${k}">
          ${cellsHtml}
          ${blocksHtml}
          ${nowIndicatorHtml}
        </div>
      `;
    }).join('');

    return `
      <div class="relative space-y-3">
        ${weekTabsHtml}

        <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] shadow-sm dark:shadow-none overflow-hidden">
          
          <!-- Calendar Outer Horizontal Scroller for smaller displays -->
          <div class="overflow-x-auto">
            <div class="min-w-[1110px]">
              
              <!-- HEADER ROW -->
              <div class="flex items-stretch border-b border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/60 dark:bg-[#141D1B]">
                <div class="w-[56px] shrink-0 p-2 text-center flex flex-col justify-center text-[10px] font-mono font-bold text-[#52605D] dark:text-[#52605D] border-r border-[#DCE5E2] dark:border-[#2A3B38]">
                  GMT+7
                </div>
                <div class="flex-1 flex">
                  ${headerColsHtml}
                </div>
              </div>

              <!-- 24-HOUR SCROLLABLE TIME GRID -->
              <div class="cal-grid-scroll relative max-h-[660px] overflow-y-auto flex items-stretch">
                <!-- Time Column -->
                <div class="w-[56px] shrink-0 py-0 border-r border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] select-none min-h-[1440px] h-[1440px]">
                  ${timeAxisLabelsHtml}
                </div>

                <!-- 7 Day Columns -->
                <div class="flex-1 flex relative min-h-[1440px] h-[1440px]">
                  ${hourlyColsHtml}
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    `;
  }

  // --- INTERACTIVE DRAG SELECTION ON HOURLY GRID ---
  function initTimelineInteractions() {
    const container = document.querySelector('.cal-grid-scroll');
    if (!container) return;

    // Auto-scroll to morning/current hour on initial load, or restore preserved scroll position
    if (preservedTimelineScrollTop !== null) {
      container.scrollTop = preservedTimelineScrollTop;
    } else {
      const now = new Date();
      const curH = now.getHours();
      const targetH = (curH >= 6 && curH <= 21) ? Math.max(0, curH - 1) : 7;
      container.scrollTop = targetH * 60;
      preservedTimelineScrollTop = container.scrollTop;
    }

    container.addEventListener('scroll', () => {
      preservedTimelineScrollTop = container.scrollTop;
    }, { passive: true });

    // Interactive Range Selection with Mouse
    let isDragging = false;
    let startDay = null;
    let startMinutes = 0;
    let activeCol = null;
    let ghostEl = null;
    let ghostTimeSpan = null;
    let ghostDurSpan = null;
    let ghostHintSpan = null;
    let cachedColTop = 0;
    let rAFId = null;
    let latestClientY = 0;

    const onMouseDown = e => {
      if (e.button !== 0) return; // Left click only
      // Do not initiate selection if clicking on existing task card, button or action
      if (e.target.closest('.cal-task-block, .btn-status-cycle, .action-btn, button, [data-act], [data-drag]')) return;

      const col = e.target.closest('.cal-day-column');
      if (!col) return;

      const day = col.dataset.gridDay;
      if (!day) return;

      e.preventDefault();

      const colRect = col.getBoundingClientRect();
      cachedColTop = colRect.top;
      const offsetY = e.clientY - cachedColTop;

      // Snap to 15-minute slot
      const snapMinutes = Math.min(1425, Math.max(0, Math.floor(offsetY / 15) * 15));

      isDragging = true;
      startDay = day;
      startMinutes = snapMinutes;
      activeCol = col;

      ghostEl = document.createElement('div');
      ghostEl.className = 'time-selection-ghost absolute left-1 right-1 z-30 rounded-xl border-2 border-[#2DD4BF] dark:border-[#2DD4BF] bg-[#E6F0EC]/90 dark:bg-[#0D3B38]/65 backdrop-blur-[1px] pointer-events-none p-1.5 flex flex-col justify-between text-[#0D3B38] dark:text-[#2DD4BF] font-semibold text-xs shadow-sm dark:shadow-none select-none';
      ghostEl.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="ghost-time font-mono font-bold"></span>
          <span class="ghost-dur text-[10px] opacity-80 font-mono"></span>
        </div>
        <span class="ghost-hint text-[10px] font-normal opacity-90 truncate">Nhả chuột để tạo task</span>
      `;
      ghostTimeSpan = ghostEl.querySelector('.ghost-time');
      ghostDurSpan = ghostEl.querySelector('.ghost-dur');
      ghostHintSpan = ghostEl.querySelector('.ghost-hint');

      updateGhostFast(startMinutes, startMinutes + 30);
      col.appendChild(ghostEl);

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    };

    const onMouseMove = e => {
      if (!isDragging || !activeCol || !ghostEl) return;
      latestClientY = e.clientY;
      if (!rAFId) {
        rAFId = requestAnimationFrame(() => {
          rAFId = null;
          if (!isDragging || !activeCol || !ghostEl) return;
          const offsetY = latestClientY - cachedColTop;
          const currentM = Math.min(1440, Math.max(0, Math.round(offsetY / 15) * 15));
          const minY = Math.min(startMinutes, currentM);
          const maxY = Math.max(startMinutes, currentM);
          const dur = Math.max(15, maxY - minY);
          updateGhostFast(minY, minY + dur);
        });
      }
    };

    const onMouseUp = e => {
      if (!isDragging) return;
      isDragging = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      if (rAFId) {
        cancelAnimationFrame(rAFId);
        rAFId = null;
      }

      if (ghostEl && ghostEl.parentNode) {
        ghostEl.parentNode.removeChild(ghostEl);
      }

      if (!activeCol) return;
      const offsetY = e.clientY - cachedColTop;
      const currentM = Math.min(1440, Math.max(0, Math.round(offsetY / 15) * 15));

      let finalStart = Math.min(startMinutes, currentM);
      let finalEnd = Math.max(startMinutes, currentM);
      let duration = finalEnd - finalStart;

      // If just single click without dragging or tiny drag: default to 45 mins
      if (duration < 15) {
        duration = 45;
        finalEnd = Math.min(1440, finalStart + duration);
      }

      const store = window.EdenStore;
      const startStr = store.minutesToTimeString(finalStart);
      const endStr = store.minutesToTimeString(finalEnd);

      if (window.EdenApp && window.EdenApp.openTaskModal) {
        window.EdenApp.openTaskModal(null, startDay, false, null, null, startStr, endStr);
      }

      activeCol = null;
      ghostEl = null;
      ghostTimeSpan = null;
      ghostDurSpan = null;
      ghostHintSpan = null;
    };

    function updateGhostFast(sM, eM) {
      if (!ghostEl) return;
      const top = sM;
      const height = Math.max(22, eM - sM);
      const dur = eM - sM;
      const store = window.EdenStore;
      const sStr = store.minutesToTimeString(sM);
      const eStr = store.minutesToTimeString(eM);

      ghostEl.style.top = `${top}px`;
      ghostEl.style.height = `${height}px`;
      if (ghostTimeSpan) ghostTimeSpan.textContent = `${sStr} – ${eStr}`;
      if (ghostDurSpan) ghostDurSpan.textContent = `${dur}′`;
      if (ghostHintSpan) ghostHintSpan.style.display = height >= 38 ? 'block' : 'none';
    }

    container.addEventListener('mousedown', onMouseDown);
  }

  // --- KANBAN VIEW ---
  function renderKanban(weeks) {
    const store = window.EdenStore;
    const state = store.getState();
    if (state.wk >= weeks.length) store.setWeek(0);
    const selectedWeek = weeks[state.wk] || weeks[0];
    const todayIso = store.iso(new Date());

    const tabsHtml = `
      <div class="mb-4 flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
        ${weeks.map((x, i) => {
          const p = store.calculateWeekStats(x).pct;
          const isSel = i === state.wk;
          return `
            <button data-act="select-wk" data-i="${i}"
                    class="rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${isSel ? 'border-[#0D3B38] bg-[#0D3B38] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#121817] font-bold shadow-sm dark:shadow-none' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] text-[#52605D] dark:text-[#94A3B8] hover:bg-[#E6F0EC] hover:text-[#0D3B38] dark:hover:bg-[#141D1B] shadow-sm dark:shadow-none'}">
              Tuần ${i + 1} <span class="font-mono text-[11px] opacity-80">(${p}%)</span>
            </button>
          `;
        }).join('')}
        <span class="ml-auto text-xs text-[#52605D] dark:text-[#94A3B8] font-medium hidden sm:inline">💡 Kéo thả thẻ để chuyển ngày · Bấm 1/2 để đổi chế độ</span>
      </div>
    `;

    const colsHtml = selectedWeek.map(d => {
      const k = store.iso(d);
      const dayTasks = store.getVisibleTasks().filter(t => t.d === k);
      const isOut = d.getMonth() !== state.m;
      const isToday = k === todayIso;

      return `
        <div data-drop="${k}" class="flex flex-col min-h-[380px] rounded-2xl border ${isToday ? 'border-[#2DD4BF] dark:border-[#2DD4BF]/50 bg-[#E6F0EC]/80 dark:bg-[#0D3B38]/35' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/45 dark:bg-[#141D1B]'} p-2.5 transition">
          <div class="mb-2.5 flex items-center justify-between gap-1 px-1 pb-2 border-b border-[#DCE5E2] dark:border-[#2A3B38] ${isOut ? 'opacity-45' : ''}">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="text-xs font-bold ${isToday ? 'text-[#0D3B38] dark:text-[#2DD4BF]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'}">
                ${DOW_SHORT[d.getDay()]} <span class="font-mono text-[11px] font-medium opacity-80">${fmt(d)}</span>
              </span>
              <span class="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-[#FFFFFF] dark:bg-[#1A2422] border border-[#DCE5E2] dark:border-[#2A3B38] px-1 text-[10px] font-bold text-[#0D3B38] dark:text-[#94A3B8] font-mono">
                ${dayTasks.length}
              </span>
            </div>
            <button data-act="add-task" data-d="${k}" class="shrink-0 rounded-lg p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#FFFFFF] dark:hover:bg-[#1A2422] transition" title="Thêm task vào ngày này">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <div class="space-y-2.5 flex-1">
            ${dayTasks.map(t => renderTaskCard(t, true)).join('')}
          </div>
        </div>
      `;
    }).join('');

    return tabsHtml + `<div class="overflow-x-auto pb-2"><div class="grid min-w-[1080px] grid-cols-7 gap-2.5">${colsHtml}</div></div>`;
  }

  function renderTop3SlotCard(t, slotIdx, totalSlots, isHeroSlot) {
    const store = window.EdenStore;
    const g = store.getGoal(t.g);
    const phase = store.getPhase(t.phaseId);
    const taskColor = store.getTaskColor(t);
    const isDone = t.s === 'done';
    const isDoing = t.s === 'doing';
    const isPaused = t.s === 'PAUSED';

    const statusIcon = isDone
      ? 'check-circle-2'
      : (isPaused ? 'pause-circle' : (isDoing ? 'clock' : 'circle'));

    if (isHeroSlot && !isDone) {
      return `
        <div draggable="true" data-drag-top3="${t.id}" data-task-card="${t.id}"
             class="rounded-2xl border border-[#0D3B38] dark:border-[#2DD4BF]/45 bg-[#0D3B38] dark:bg-gradient-to-br dark:from-[#0D3B38] dark:via-[#0D3B38] dark:to-[#141D1B] p-3.5 shadow-sm dark:shadow-none space-y-2.5 text-white relative"
             style="border-left: 5px solid ${taskColor};">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span class="inline-flex items-center gap-1 rounded-md bg-[#FBBF24] text-[#0D3B38] px-1.5 py-0.5 text-[10px] font-mono font-extrabold uppercase tracking-[0.04em]">
                ★ TOP ${slotIdx + 1}
              </span>
              <span class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-[#2DD4BF]"></span>
              </span>
              <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#2DD4BF]">Việc cốt lõi #${slotIdx + 1}</span>
              ${priorityBadgeHtml(t.priority, true, t.id)}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${slotIdx > 0 ? `
                <button type="button" data-act="reorder-top3" data-id="${t.id}" data-dir="-1" title="Đưa lên ô #${slotIdx}" class="rounded-lg p-1 bg-white/10 hover:bg-white/20 text-white transition">
                  <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                </button>
              ` : ''}
              ${totalSlots > 1 && slotIdx < totalSlots - 1 ? `
                <button type="button" data-act="reorder-top3" data-id="${t.id}" data-dir="1" title="Đẩy xuống ô #${slotIdx + 2}" class="rounded-lg p-1 bg-white/10 hover:bg-white/20 text-white transition">
                  <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                </button>
              ` : ''}
              <button type="button" data-act="unpin-top3" data-id="${t.id}" title="Bỏ ghim khỏi Top 3" class="rounded-lg p-1 bg-white/10 hover:bg-white/20 text-[#E6F0EC] hover:text-white transition">
                <i data-lucide="pin-off" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>

          <div class="space-y-1 min-w-0">
            <h3 class="task-title text-sm sm:text-[15px] font-bold tracking-[-0.02em] text-white dark:text-[#F8FAFC] leading-snug break-words">
              ${esc(t.title)}
            </h3>
            <div class="flex items-center gap-1.5 flex-wrap text-[11px] text-[#E6F0EC] dark:text-[#94A3B8]">
              ${g ? `
                <span class="inline-flex items-center gap-1 font-semibold rounded-md px-1.5 py-0.5 bg-white/15 text-white border border-white/15">
                  <span class="h-1.5 w-1.5 rounded-full" style="background-color:${taskColor}"></span>
                  ${esc(g.name)}
                </span>
              ` : `<span class="text-[#E6F0EC]/80 dark:text-[#94A3B8]">Việc tự do</span>`}
              ${phase ? `<span class="rounded-md bg-[#121817]/35 text-[#2DD4BF] border border-white/15 px-1.5 py-0.5 truncate max-w-[120px]">${esc(phase.name)}</span>` : ''}
              ${t.startTime ? `<span class="font-mono">⏰ ${t.startTime}${t.endTime ? `–${t.endTime}` : ''}</span>` : `<span class="font-mono">⏱ ${t.min || 45}′</span>`}
              <span data-task-today-actual="${t.id}" class="${t.actualMin ? '' : 'hidden '}font-mono text-[#CCFBF1]">⏱ Đã học: ${t.actualMin || 0}/${t.min}′</span>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-2 border-t border-white/15 dark:border-[#2A3B38]">
            <button data-act="open-timer" data-id="${t.id}" class="flex-1 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#0D3B38] dark:text-[#121817] font-bold text-xs py-1.5 px-3 flex items-center justify-center gap-1.5 shadow-sm dark:shadow-none transition">
              <i data-lucide="timer" class="w-3.5 h-3.5"></i>
              <span>Bật Bấm giờ Focus</span>
            </button>
            <button data-act="cycle-task" data-id="${t.id}" class="btn-status-cycle rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs py-1.5 px-3 flex items-center gap-1.5 transition" title="Đánh dấu đã xong">
              <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-[#2DD4BF]"></i>
              <span>Xong</span>
            </button>
            <button data-act="edit-task" data-id="${t.id}" class="rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white p-1.5 transition" title="Sửa (E)">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      `;
    }

    const iconColor = isDone
      ? 'text-[#0F766E] dark:text-[#2DD4BF]'
      : (isPaused || isDoing ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#94A3B8] dark:text-[#52605D]');

    return `
      <div draggable="true" data-drag-top3="${t.id}" data-task-card="${t.id}"
           class="group flex items-center justify-between gap-2 p-2.5 rounded-xl border ${isDone ? 'border-[#2DD4BF]/40 dark:border-[#2DD4BF]/25 bg-[#E6F0EC]/45 dark:bg-[#141D1B]/75 opacity-80' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF]'} transition shadow-sm dark:shadow-none"
           style="border-left: 4px solid ${taskColor};">
        <div class="flex items-center gap-2 min-w-0 flex-1">
          <div class="drag-handle text-[#94A3B8] hover:text-[#0D3B38] dark:text-[#52605D] dark:hover:text-[#F8FAFC] cursor-grab active:cursor-grabbing shrink-0 opacity-60 group-hover:opacity-100 transition-opacity" title="Kéo thả để đổi thứ tự Top 3">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>
          </div>
          <span class="inline-flex h-5 w-5 items-center justify-center rounded-md ${isDone ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#121817]' : 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#F59E0B]/40'} text-[10px] font-mono font-extrabold shrink-0">
            ${slotIdx + 1}
          </span>
          <button data-act="cycle-task" data-id="${t.id}" title="Đổi trạng thái" class="btn-status-cycle shrink-0 transition-transform active:scale-125 focus:outline-none">
            <i data-lucide="${statusIcon}" class="w-4 h-4 ${iconColor}"></i>
          </button>
          <div class="min-w-0 flex-1">
            <p class="task-title text-xs font-semibold text-[#0D3B38] dark:text-[#F8FAFC] truncate ${isDone ? 'line-through text-[#52605D] dark:text-[#94A3B8]' : ''}" title="${esc(t.title)}">
              ${esc(t.title)}
            </p>
            <div class="flex items-center gap-1.5 flex-wrap text-[10px] text-[#52605D] dark:text-[#94A3B8] mt-0.5">
              ${g ? `<span class="font-medium text-[#0D3B38] dark:text-[#F8FAFC] truncate max-w-[100px]">${esc(g.name)}</span><span>•</span>` : ''}
              <span class="font-mono">${t.startTime ? `⏰ ${t.startTime}` : `⏱ ${t.min || 45}′`}</span>
              <span data-task-today-actual="${t.id}" class="${t.actualMin ? '' : 'hidden '}font-mono text-[#0F766E] dark:text-[#2DD4BF]">⏱ Đã học: ${t.actualMin || 0}/${t.min}′</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          ${priorityBadgeHtml(t.priority, true, t.id)}
          ${!isDone ? `
            <button data-act="open-timer" data-id="${t.id}" title="Bấm giờ Focus" class="rounded-lg bg-[#E6F0EC] hover:bg-[#DCEAE4] dark:bg-[#0D3B38] dark:hover:bg-[#134E4A] text-[#0D3B38] dark:text-[#2DD4BF] p-1.5 transition shrink-0">
              <i data-lucide="timer" class="w-3.5 h-3.5"></i>
            </button>
          ` : `
            <span class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#0F766E] dark:text-[#2DD4BF] shrink-0" title="Đã hoàn thành">
              <i data-lucide="check" class="w-3.5 h-3.5"></i>
            </span>
          `}
          <div class="touch-actions-overlay flex items-center gap-0.5 pl-0.5 border-l border-[#DCE5E2] dark:border-[#2A3B38] shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-150">
            <button type="button" data-act="edit-task" data-id="${t.id}" title="Sửa / Xóa task"
                    class="rounded p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#141D1B] transition">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-act="reorder-top3" data-id="${t.id}" data-dir="-1"
                    ${slotIdx > 0 ? '' : 'disabled'}
                    title="${slotIdx > 0 ? `Đưa lên ô #${slotIdx}` : 'Đang ở vị trí đầu'}"
                    class="rounded p-1 transition ${slotIdx > 0 ? 'text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#141D1B]' : 'text-[#CBD5E1] dark:text-[#2A3B38] cursor-not-allowed'}">
              <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-act="reorder-top3" data-id="${t.id}" data-dir="1"
                    ${slotIdx < totalSlots - 1 ? '' : 'disabled'}
                    title="${slotIdx < totalSlots - 1 ? `Đưa xuống ô #${slotIdx + 2}` : 'Đang ở vị trí cuối'}"
                    class="rounded p-1 transition ${slotIdx < totalSlots - 1 ? 'text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#141D1B]' : 'text-[#CBD5E1] dark:text-[#2A3B38] cursor-not-allowed'}">
              <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-act="unpin-top3" data-id="${t.id}" title="Bỏ ghim khỏi Top 3"
                    class="rounded p-1 text-[#52605D] dark:text-[#94A3B8] hover:text-[#E55353] dark:hover:text-[#F87171] hover:bg-[#FEE2E2]/50 dark:hover:bg-[#F87171]/10 transition">
              <i data-lucide="pin-off" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // --- TOP DASHBOARD: TOP 3 HÔM NAY (HERO #1 + SLOTS #2/#3 ONLY) ---
  function renderTodayFocus() {
    const store = window.EdenStore;
    const today = new Date();
    const top3 = typeof store.getTodayTop3 === 'function'
      ? store.getTodayTop3(today)
      : { maxSlots: 3, ids: [], tasks: [], doneCount: 0, totalCount: 0, remainingSlots: 3, isFull: false, isAllDone: false, leftoverYesterdayTasks: [] };
    const winSummary = typeof store.computeTop3StreakSummary === 'function'
      ? store.computeTop3StreakSummary(today)
      : { currentWinStreak: 0, bestWinStreak: 0, perfectDaysTotal: 0 };

    const doneCount = top3.doneCount;
    const pct = Math.round((doneCount / top3.maxSlots) * 100);

    const dateBadge = $('#today-date-badge');
    if (dateBadge) dateBadge.textContent = `${DOW_SHORT[today.getDay()]}, ${fmt(today)}`;

    const top3Badge = $('#top3-win-badge');
    if (top3Badge) {
      if (top3.totalCount > 0 || winSummary.perfectDaysTotal > 0) {
        top3Badge.classList.remove('hidden');
        if (top3.isAllDone) {
          top3Badge.className = 'rounded-full px-2 py-0.5 text-[10.5px] font-mono font-bold border bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#F59E0B]/60 dark:border-[#FBBF24]/40 shrink-0';
          top3Badge.textContent = `🏆 3/3 Toàn thắng${winSummary.currentWinStreak > 1 ? ` · 🔥${winSummary.currentWinStreak}d` : ''}`;
        } else {
          top3Badge.className = 'rounded-full px-2 py-0.5 text-[10.5px] font-mono font-bold border bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/50 dark:border-[#2A3B38] shrink-0';
          top3Badge.textContent = top3.totalCount > 0
            ? `${top3.doneCount}/3${winSummary.currentWinStreak > 0 ? ` · 🔥${winSummary.currentWinStreak}d` : ''}`
            : `🏆 ${winSummary.perfectDaysTotal} ngày 3/3`;
        }
        top3Badge.title = `Ngày toàn thắng 3/3: ${winSummary.perfectDaysTotal} ngày · Chuỗi 3/3 liên tiếp: ${winSummary.currentWinStreak} ngày (Kỷ lục: ${winSummary.bestWinStreak} ngày)`;
      } else {
        top3Badge.classList.add('hidden');
      }
    }

    const statsEl = $('#today-stats');
    if (statsEl) statsEl.textContent = `${doneCount}/${top3.maxSlots} xong`;

    const pctText = $('#today-pct-text');
    if (pctText) pctText.textContent = `${pct}%`;

    const bar = $('#today-progress-bar');
    if (bar) bar.style.width = `${pct}%`;

    const container = $('#today-tasks-list');
    if (!container) return;

    const carryBannerHtml = (top3.leftoverYesterdayTasks && top3.leftoverYesterdayTasks.length > 0 && top3.remainingSlots > 0) ? `
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/45 dark:border-[#FBBF24]/30 bg-[#FEF3C7]/60 dark:bg-[#FBBF24]/10 px-2.5 py-1.5 text-[11px]">
        <span class="text-[#92400E] dark:text-[#FBBF24] font-medium">↩ Hôm qua còn <b>${top3.leftoverYesterdayTasks.length}</b> việc Top 3 chưa xong</span>
        <button type="button" data-act="carry-top3-yesterday" class="rounded-lg bg-[#92400E] hover:bg-[#78350F] dark:bg-[#FBBF24] dark:hover:bg-[#FCD34D] text-white dark:text-[#121817] px-2 py-0.5 text-[10.5px] font-bold transition">
          Đưa tiếp vào hôm nay
        </button>
      </div>
    ` : '';

    const firstUnfinishedTop3 = top3.tasks.find(t => t.s !== 'done');
    const heroId = firstUnfinishedTop3 ? firstUnfinishedTop3.id : null;

    let slotsHtml = '';
    for (let i = 0; i < top3.maxSlots; i++) {
      const slotTask = top3.tasks[i];
      if (slotTask) {
        slotsHtml += renderTop3SlotCard(slotTask, i, top3.totalCount, slotTask.id === heroId);
      } else {
        slotsHtml += `
          <div class="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B]/70 px-3 py-2 text-xs">
            <div class="flex items-center gap-2 min-w-0">
              <span class="flex h-5 w-5 items-center justify-center rounded-md bg-[#E6F0EC] dark:bg-[#0D3B38] text-[10px] font-mono font-bold text-[#0D3B38] dark:text-[#2DD4BF] shrink-0">${i + 1}</span>
              <span class="text-[#52605D] dark:text-[#94A3B8] truncate">${i === 0 ? 'Chưa chọn việc quan trọng #1' : `Ô Top 3 #${i + 1} đang trống`}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-act="open-top3-picker" class="rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] px-2 py-1 text-[11px] font-semibold text-[#0D3B38] dark:text-[#2DD4BF] transition">+ Chọn</button>
              <button type="button" data-act="add-today-top3" class="rounded-lg bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:text-[#2DD4BF] border border-transparent dark:border-[#2DD4BF]/35 px-2 py-1 text-[11px] font-bold transition">+ Tạo</button>
            </div>
          </div>
        `;
      }
    }

    const winBannerHtml = top3.isAllDone ? `
      <div class="rounded-xl border border-[#2DD4BF]/50 bg-[#E6F0EC] dark:bg-[#0D3B38]/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-lg">🏆</span>
          <div class="min-w-0">
            <p class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC]">Hôm nay đã thắng trọn vẹn 3/3 việc cốt lõi!</p>
            <p class="text-[10.5px] text-[#52605D] dark:text-[#94A3B8]">Ngày toàn thắng 3/3 thứ ${winSummary.perfectDaysTotal}</p>
          </div>
        </div>
        ${winSummary.currentWinStreak > 0 ? `<span class="rounded-full bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/20 dark:text-[#FBBF24] border border-[#F59E0B]/40 px-2 py-0.5 text-[10.5px] font-mono font-bold">🔥 Chuỗi ${winSummary.currentWinStreak} ngày 3/3</span>` : ''}
      </div>
    ` : '';

    container.innerHTML = `
      <div id="top3-slots-board" class="space-y-2">
        ${carryBannerHtml}
        ${winBannerHtml}
        <div class="space-y-2">${slotsHtml}</div>
      </div>
    `;
    refreshLucideIcons();
  }

  function renderMilestonesWidget() {
    const store = window.EdenStore;
    const container = $('#milestones-list');
    if (!container) return;

    const state = store.getState();
    const monthBadge = $('#milestones-month-badge');
    if (monthBadge) {
      monthBadge.textContent = `T${state.m + 1}/${state.y}`;
    }

    const milestones = store.processMilestones();
    const viewedYM = store.currentYM();
    const fmtYM = ymStr => (ymStr && ymStr.includes('-')) ? `T${ymStr.slice(5)}/${ymStr.slice(0, 4)}` : '';

    if (milestones.length === 0) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center py-6 text-center border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] rounded-xl bg-[#E6F0EC]/65 dark:bg-[#141D1B] px-4">
          <span class="text-[#52605D] dark:text-[#52605D] mb-1.5 flex items-center justify-center"><i data-lucide="calendar" class="w-5 h-5"></i></span>
          <p class="text-xs font-semibold text-[#0D3B38] dark:text-[#F8FAFC]">Chưa có bài kiểm tra / cột mốc nào trong Tháng ${state.m + 1}/${state.y}</p>
          <p class="text-[11px] text-[#52605D] dark:text-[#94A3B8] mt-0.5 mb-3">Thêm task trong tháng và bật "Cột mốc cần đếm ngược" để theo dõi.</p>
          <button data-act="add-exam-task" class="rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-3.5 py-2 text-xs font-bold transition shadow-sm dark:shadow-none flex items-center gap-1">
            <i data-lucide="plus" class="w-3.5 h-3.5 text-[#2DD4BF] dark:text-current"></i> <span>Thêm Cột mốc</span>
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = milestones.map(m => {
      const t = m.task;
      const diffDays = m.daysRemaining;
      const g = store.getGoal(t.g);
      const isDone = t.s === 'done';

      let badgeHtml = '';
      if (isDone) {
        badgeHtml = `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.05em] bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 font-mono">✓ Đã hoàn thành</span>`;
      } else if (diffDays === 0) {
        badgeHtml = `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E55353] text-white dark:bg-[#F87171]/20 dark:text-[#F87171] dark:border dark:border-[#F87171]/40 shadow-sm dark:shadow-none font-mono animate-pulse">🔥 HÔM NAY!</span>`;
      } else if (diffDays === 1) {
        badgeHtml = `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 font-mono">⚡ Ngày mai</span>`;
      } else if (diffDays > 1 && diffDays <= 7) {
        badgeHtml = `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.05em] bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 font-mono">Còn ${diffDays} ngày</span>`;
      } else if (diffDays > 7) {
        badgeHtml = `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2A3B38] font-mono">Còn ${diffDays} ngày</span>`;
      } else {
        badgeHtml = `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.05em] bg-[#E2E8F0] text-[#94A3B8] dark:bg-[#141D1B] dark:text-[#52605D] border border-[#DCE5E2] dark:border-[#2A3B38] font-mono">Quá ${Math.abs(diffDays)} ngày</span>`;
      }

      const milestoneDate = t.deadline || t.d;
      const dt = new Date(milestoneDate + 'T00:00:00');
      const dateFormatted = !isNaN(dt.getTime()) ? fmt(dt) + '/' + dt.getFullYear() : milestoneDate;
      const originYM = m.originYM || String(milestoneDate || '').slice(0, 7);
      const isCarriedOver = Boolean(m.isCarriedOver && !isDone && originYM !== viewedYM);
      const isPastCarry = isCarriedOver && (m.isFromPastMonth || originYM < viewedYM);

      let originBadgeHtml = '';
      if (isCarriedOver) {
        originBadgeHtml = isPastCarry
          ? `<span class="inline-flex items-center gap-0.5 rounded bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-1.5 py-0.2 text-[10px] font-bold font-mono" title="Cột mốc chưa hoàn thành từ ${fmtYM(originYM)} — khi xong sẽ chỉ hiện hoàn thành ở ${fmtYM(originYM)}">Từ ${fmtYM(originYM)}</span>`
          : `<span class="inline-flex items-center gap-0.5 rounded bg-[#E6F0EC] text-[#0F766E] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2DD4BF]/30 px-1.5 py-0.2 text-[10px] font-bold font-mono" title="Cột mốc sắp tới thuộc ${fmtYM(originYM)} — khi xong sẽ chỉ hiện hoàn thành ở ${fmtYM(originYM)}">${fmtYM(originYM)}</span>`;
      } else if (isDone && m.isCompletedLate && m.completedYM) {
        originBadgeHtml = `<span class="inline-flex items-center gap-0.5 rounded bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-1.5 py-0.2 text-[10px] font-bold font-mono" title="Hoàn thành ở tháng sau">Hoàn thành sau · ${fmtYM(m.completedYM)}</span>`;
      }

      const taskColor = store.getTaskColor(t);
      const cardToneCls = isPastCarry
        ? 'border-[#FBBF24]/65 dark:border-[#FBBF24]/35 bg-[#FFFBEB]/55 dark:bg-[#FBBF24]/5'
        : '';

      return `
        <div class="group task-card flex items-center justify-between gap-2.5 p-3 ${cardToneCls}" style="border-left: 3px solid ${taskColor};">
          <button data-act="cycle-task" data-id="${t.id}" title="Đổi trạng thái" class="btn-status-cycle shrink-0 transition-transform active:scale-125">
            ${isDone ? '<i data-lucide="check-circle-2" class="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]"></i>' : (t.s === 'doing' ? '<i data-lucide="clock" class="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]"></i>' : '<i data-lucide="circle" class="w-4 h-4 text-[#94A3B8] dark:text-[#52605D]"></i>')}
          </button>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-semibold ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'} truncate">${esc(t.title)}</span>
            </div>
            <div class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#52605D] dark:text-[#94A3B8] font-mono tabular-nums">
              <span class="inline-flex items-center gap-1 font-semibold text-[#0D3B38] dark:text-[#F8FAFC]">
                <span class="h-1.5 w-1.5 rounded-full" style="background-color:${taskColor}"></span>
                ${esc(g.name)}
              </span>
              <span>·</span>
              <span class="flex items-center gap-1 text-[#52605D] dark:text-[#94A3B8]"><i data-lucide="flag" class="w-3 h-3 text-[#E55353] dark:text-[#F87171]"></i> ${dateFormatted}</span>
              ${originBadgeHtml}
            </div>
          </div>

          <div class="shrink-0 flex items-center gap-1">
            ${badgeHtml}
            <div class="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-150">
              <button data-act="open-timer" data-id="${t.id}" title="Bấm giờ" class="action-btn">
                <i data-lucide="timer" class="w-3.5 h-3.5"></i>
              </button>
              <button data-act="edit-task" data-id="${t.id}" title="Sửa" class="action-btn">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // --- GOALS OVERVIEW ---
  function renderGoalsOverview() {
    const store = window.EdenStore;
    const container = $('#goals');
    const archiveCountEl = $('#goals-archive-count');
    if (archiveCountEl && store.getCompletedGoalsArchive) {
      const archiveData = store.getCompletedGoalsArchive('all');
      archiveCountEl.textContent = String(archiveData.allCompletedGoalsCount || 0);
    }
    if (!container) return;

    const goalSummaries = store.processGoals();

    if (!goalSummaries.length) {
      container.innerHTML = `
        <div class="col-span-full rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/55 dark:bg-[#141D1B] p-6 text-center">
          <p class="text-sm font-bold tracking-[-0.02em] text-[#0D3B38] dark:text-[#F8FAFC]">Chưa có mục tiêu cho tháng này</p>
          <p class="mt-1 text-xs font-medium text-[#52605D] dark:text-[#94A3B8]">Tạo mục tiêu để định hình lộ trình các giai đoạn và bước thực hiện.</p>
          <button data-act="manage-goals" class="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-3.5 py-2 text-xs font-bold text-white shadow-sm dark:shadow-none transition">
            <i data-lucide="plus" class="w-3.5 h-3.5 text-[#2DD4BF] dark:text-current"></i> Tạo mục tiêu
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = goalSummaries.map(({ goal: g, doneCount, totalCount, pct, examCount, completedExamCount, unscheduledCount, isCompleted, isCarriedOver, originYM, isCompletedLate, completedYM }) => {
      const phases = store.getGoalPhases(g.id);
      const fmtYM = ymStr => (ymStr && ymStr.includes('-')) ? `T${ymStr.slice(5)}/${ymStr.slice(0, 4)}` : '';
      const cardAccentCls = isCompleted
        ? 'border-[#2DD4BF]/70 dark:border-[#2DD4BF]/50 bg-[#F0FDFA]/60 dark:bg-[#0D3B38]/25'
        : (isCarriedOver ? 'border-[#FBBF24]/70 dark:border-[#FBBF24]/40 bg-[#FFFBEB]/60 dark:bg-[#FBBF24]/5' : '');

      return `
        <button data-act="open-stepper" data-id="${g.id}"
                class="task-card text-left transition hover:border-[#2DD4BF] dark:hover:border-[#2DD4BF]/50 flex flex-col justify-between p-4 ${cardAccentCls}"
                style="border-top: 3px solid ${g.c};">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="flex items-center gap-2 text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] min-w-0">
                <span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background-color: ${g.c}"></span>
                <span class="truncate">${esc(g.name)}</span>
              </span>
              <div class="flex items-center gap-1.5 shrink-0">
                ${isCompleted ? `
                  <span class="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]">
                    <i data-lucide="check-circle-2" class="w-3 h-3"></i> Hoàn thành
                  </span>
                ` : ''}
                <span class="text-[11px] font-mono font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#E6F0EC] dark:bg-[#141D1B] text-[#0D3B38] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38]">
                  ${doneCount}/${totalCount}
                </span>
              </div>
            </div>

            ${isCarriedOver ? `
              <div class="mt-1 mb-1 inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-2 py-0.5 text-[10px] font-bold font-mono" title="Mục tiêu chưa xong từ tháng trước, chuyển tạm sang tháng này cho đến khi hoàn thành">
                <i data-lucide="corner-down-right" class="w-3 h-3"></i>
                <span>Tạm chuyển từ ${fmtYM(originYM)}</span>
              </div>
            ` : ''}

            ${isCompleted && isCompletedLate && completedYM ? `
              <div class="mt-1 mb-1 inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-2 py-0.5 text-[10px] font-bold font-mono" title="Mục tiêu được hoàn thành sang tháng sau">
                <i data-lucide="clock" class="w-3 h-3"></i>
                <span>Hoàn thành sau · ${fmtYM(completedYM)}</span>
              </div>
            ` : ''}

            ${examCount > 0 ? `
              <div class="mt-1 flex items-center gap-1 text-[11px] text-[#92400E] dark:text-[#FBBF24] font-semibold font-mono">
                <i data-lucide="trophy" class="w-3 h-3 text-[#FBBF24]"></i> <span>${isCompleted ? `${completedExamCount}/${examCount} Cột mốc đã xong` : `${examCount} Cột mốc`}</span>
              </div>
            ` : ''}

            ${unscheduledCount > 0 ? `
              <div class="mt-1 flex items-center gap-1 text-[11px] text-[#0F766E] dark:text-[#2DD4BF] font-semibold font-mono">
                <i data-lucide="inbox" class="w-3 h-3"></i> <span>${unscheduledCount} chưa lên lịch</span>
              </div>
            ` : ''}

            ${g.outcome ? `<p class="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#52605D] dark:text-[#94A3B8]">${esc(g.outcome)}</p>` : ''}
          </div>

          <div class="mt-4 pt-2.5 border-t border-[#DCE5E2] dark:border-[#2A3B38]">
            <div class="flex justify-between text-[11px] text-[#52605D] dark:text-[#94A3B8] mb-1.5 font-semibold font-mono tabular-nums">
              <span>Lộ trình (${phases.length} giai đoạn)</span>
              <span class="text-[#0D3B38] dark:text-[#F8FAFC]">${pct}%</span>
            </div>
            <div class="h-1.5 w-full rounded-full bg-[#E6F0EC] dark:bg-[#141D1B] overflow-hidden">
              <div class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background-color:${g.c}"></div>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  // --- INBOX / PARKING LOT ---
  function renderInbox() {
    const store = window.EdenStore;
    const container = $('#inbox-list');
    const countEl = $('#inbox-count');
    const content = $('#inbox-content');
    const chevron = $('#inbox-chevron');
    const fabBadge = $('#fab-inbox-badge');
    const mobileFabBadge = $('#mobile-fab-inbox-badge');
    if (!container) return;

    if (content) content.classList.toggle('hidden', !isInboxExpanded);
    if (chevron) chevron.style.transform = isInboxExpanded ? 'rotate(180deg)' : 'rotate(0deg)';

    const inbox = store.getInbox ? store.getInbox() : (store.getState().inbox || []);

    if (countEl) countEl.textContent = `${inbox.length} việc`;

    [fabBadge, mobileFabBadge].forEach(badgeEl => {
      if (!badgeEl) return;
      if (inbox.length > 0) {
        badgeEl.textContent = inbox.length > 99 ? '99+' : inbox.length;
        badgeEl.classList.remove('hidden');
      } else {
        badgeEl.classList.add('hidden');
      }
    });

    if (!inbox.length) {
      container.innerHTML = `
        <div class="sm:col-span-2 lg:col-span-3 rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF]/80 dark:bg-[#141D1B] p-5 text-center">
          <span class="text-[#0F766E] dark:text-[#2DD4BF] mb-1.5 flex items-center justify-center"><i data-lucide="zap" class="w-5 h-5"></i></span>
          <p class="text-xs font-semibold text-[#0D3B38] dark:text-[#F8FAFC]">Hộp thư đến đang trống</p>
          <p class="mt-0.5 text-[11px] text-[#52605D] dark:text-[#94A3B8]">Bấm <b>Ctrl+Shift+Space</b> hoặc nút tia sét ở góc dưới để ghi nhanh việc phát sinh.</p>
        </div>
      `;
      refreshLucideIcons();
      return;
    }

    container.innerHTML = inbox.map(item => {
      let timeStr = '';
      if (item.createdAt) {
        try {
          const d = new Date(item.createdAt);
          timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        } catch (e) {
          timeStr = '';
        }
      }

      return `
        <article class="task-card flex flex-col justify-between border-l-4 border-l-[#0D3B38] dark:border-l-[#2DD4BF] bg-[#FFFFFF] dark:bg-[#1A2422] p-3.5 rounded-2xl shadow-sm dark:shadow-none border border-[#DCE5E2] dark:border-[#2A3B38] transition dark:hover:border-[#2DD4BF]/40">
          <div>
            <div class="flex items-center justify-between text-[10px] text-[#52605D] dark:text-[#94A3B8] mb-1.5">
              <span class="flex items-center gap-1 font-mono text-[#52605D] dark:text-[#94A3B8]">
                <i data-lucide="clock" class="w-3 h-3"></i>
                <span>${timeStr || 'Vừa xong'}</span>
              </span>
              <span class="rounded-md bg-[#E6F0EC] dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-transparent font-bold uppercase tracking-[0.05em] px-1.5 py-0.5 text-[10px]">Ghi nhanh</span>
            </div>
            <p class="text-xs font-semibold leading-relaxed text-[#0D3B38] dark:text-[#F8FAFC] break-words">
              ${esc(item.text)}
            </p>
          </div>

          <div class="mt-3 flex items-center justify-between border-t border-[#DCE5E2] dark:border-[#2A3B38] pt-2.5">
            <button data-act="convert-inbox" data-id="${esc(item.id)}" class="action-btn text-xs font-semibold text-[#0D3B38] hover:text-[#134E4A] dark:text-[#2DD4BF] dark:hover:text-[#5EEAD4] flex items-center gap-1" title="Chuyển thành Task chính thức để phân loại và lên lịch">
              <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
              <span>Chuyển thành Task chính thức</span>
            </button>
            <button data-act="del-inbox" data-id="${esc(item.id)}" class="action-btn text-xs font-semibold text-[#E55353] hover:text-[#B91C1C] dark:text-[#F87171] dark:hover:text-[#FCA5A5] flex items-center gap-1 p-1" title="Xóa khỏi Inbox">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              <span class="hidden sm:inline">Xóa</span>
            </button>
          </div>
        </article>
      `;
    }).join('');

    refreshLucideIcons();
  }

  // --- UNSCHEDULED BACKLOG ---
  function renderBacklog() {
    const store = window.EdenStore;
    const container = $('#backlog-list');
    const countEl = $('#backlog-count');
    const content = $('#backlog-content');
    const chevron = $('#backlog-chevron');
    if (!container) return;

    if (content) content.classList.toggle('hidden', !isBacklogExpanded);
    if (chevron) chevron.style.transform = isBacklogExpanded ? 'rotate(180deg)' : 'rotate(0deg)';

    const activeGoalIds = new Set(store.processGoals().map(item => item.goal.id));

    const backlog = store.getState().tasks
      .filter(t => !t.d && (activeGoalIds.has(t.g) || !t.g))
      .sort((a, b) => {
        const goalCompare = (a.g || '').localeCompare(b.g || '');
        if (goalCompare) return goalCompare;
        const aPhase = store.getPhase(a.phaseId), bPhase = store.getPhase(b.phaseId);
        const phaseCompare = (aPhase?.order ?? 9999) - (bPhase?.order ?? 9999);
        if (phaseCompare) return phaseCompare;
        const priorityCompare = (store.PRIORITIES[a.priority]?.rank ?? 1) - (store.PRIORITIES[b.priority]?.rank ?? 1);
        return priorityCompare || (a.id || 0) - (b.id || 0);
      });

    if (countEl) countEl.textContent = `${backlog.length} bước`;

    if (!backlog.length) {
      container.innerHTML = `
        <div class="sm:col-span-2 lg:col-span-3 rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF]/80 dark:bg-[#141D1B] p-5 text-center">
          <span class="text-[#52605D] dark:text-[#52605D] mb-1.5 flex items-center justify-center"><i data-lucide="inbox" class="w-5 h-5"></i></span>
          <p class="text-xs font-semibold text-[#0D3B38] dark:text-[#F8FAFC]">Kho chưa lên lịch đang trống</p>
          <p class="mt-0.5 text-[11px] text-[#52605D] dark:text-[#94A3B8]">Lưu trước các bước cần làm và xếp ngày khi sẵn sàng.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = backlog.map(t => {
      const g = store.getGoal(t.g);
      const isDone = t.s === 'done';
      const isPaused = t.s === 'PAUSED';
      const phase = store.getPhase(t.phaseId);
      const taskColor = store.getTaskColor(t);

      return `
        <article class="task-card flex flex-col justify-between p-3.5" style="border-left: 3px solid ${taskColor};">
          <div class="flex items-start gap-2">
            <button data-act="cycle-task" data-id="${t.id}" title="Đổi trạng thái" class="btn-status-cycle mt-0.5 shrink-0 transition-transform active:scale-125">
              ${isDone ? '<i data-lucide="check-circle-2" class="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]"></i>' : (isPaused ? '<i data-lucide="pause-circle" class="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]"></i>' : (t.s === 'doing' ? '<i data-lucide="clock" class="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]"></i>' : '<i data-lucide="circle" class="w-4 h-4 text-[#94A3B8] dark:text-[#52605D]"></i>'))}
            </button>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-semibold leading-relaxed text-[#0D3B38] dark:text-[#F8FAFC] line-clamp-2 ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : ''}">
                ${esc(t.title)}
              </p>
              ${t.checkpointNote ? `
                <div class="mt-1.5 flex items-start gap-1 rounded-xl bg-[#FEF3C7] dark:bg-[#141D1B] border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 px-2.5 py-1.5 text-[11px] text-[#92400E] dark:text-[#FBBF24]">
                  <i data-lucide="bookmark" class="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#FBBF24]"></i>
                  <div class="min-w-0 flex-1">
                    <span class="font-bold">Điểm dừng:</span>
                    <span class="break-words font-medium">${esc(t.checkpointNote)}</span>
                  </div>
                </div>
              ` : ''}
              <div class="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-[#52605D] dark:text-[#94A3B8]">
                ${isPaused ? `<span class="inline-flex items-center gap-1 font-bold uppercase tracking-[0.05em] rounded-md bg-[#FEF3C7] dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24] border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 px-1.5 py-0.5 text-[10px]"><i data-lucide="pause" class="w-2.5 h-2.5"></i> Tạm dừng</span>` : ''}
                <span class="inline-flex items-center gap-1 font-semibold rounded-md px-1.5 py-0.5 bg-[#E6F0EC] dark:bg-[#141D1B] text-[#0D3B38] dark:text-[#F8FAFC] border border-[#DCE5E2] dark:border-[#2A3B38]">
                  <span class="h-1.5 w-1.5 rounded-full" style="background-color:${taskColor}"></span>
                  ${esc(g.name)}
                </span>
                ${phase ? `<span class="rounded-md bg-[#E6F0EC] dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-[#2A3B38] px-1.5 py-0.5 truncate max-w-[120px]">${esc(phase.name)}</span>` : ''}
                ${priorityBadgeHtml(t.priority)}
                <span class="font-mono tabular-nums flex items-center gap-0.5 text-[#52605D] dark:text-[#94A3B8]"><i data-lucide="clock" class="w-3 h-3"></i> ${t.min}′</span>
              </div>
            </div>
          </div>

          <div class="mt-3 flex items-center justify-between border-t border-[#DCE5E2] dark:border-[#2A3B38] pt-2.5 gap-2">
            <div class="flex items-center gap-2">
              <button data-act="open-timer" data-id="${t.id}" class="action-btn text-xs font-semibold flex items-center gap-1">
                <i data-lucide="timer" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i> Bấm giờ
              </button>
              <button data-act="edit-task" data-id="${t.id}" class="action-btn text-xs font-semibold flex items-center gap-1">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Sửa
              </button>
              <button data-act="toggle-top3" data-id="${t.id}" class="action-btn text-xs font-semibold flex items-center gap-1 text-[#92400E] dark:text-[#FBBF24]" title="Đưa thẳng vào Top 3 hôm nay">
                <i data-lucide="pin" class="w-3.5 h-3.5"></i> Top 3
              </button>
            </div>
            <button data-act="schedule-task" data-id="${t.id}" class="inline-flex items-center gap-1 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-2.5 py-1 text-[11px] font-bold transition shadow-sm dark:shadow-none">
              <i data-lucide="calendar" class="w-3 h-3 text-[#2DD4BF] dark:text-current"></i> Chọn ngày
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  // --- STEPPER ROADMAP VIEW STATE & HELPERS ---
  let stepperViewMode = 'journey';
  try {
    const savedMode = localStorage.getItem('eden_stepper_view_mode');
    if (savedMode === 'grid' || savedMode === 'journey') {
      stepperViewMode = savedMode;
    }
  } catch (e) {}

  function setStepperViewMode(mode) {
    if (mode !== 'journey' && mode !== 'grid') return;
    stepperViewMode = mode;
    try {
      localStorage.setItem('eden_stepper_view_mode', mode);
    } catch (e) {}
    renderStepperModal();
  }

  function getStepperViewMode() {
    return stepperViewMode;
  }

  const EXAM_KEYWORD_REGEX = /(^|\b|\s)(test|exam|thi|kiểm tra|checkpoint|quiz|đánh giá|khảo sát|ôn tập|review)(\b|\s|$)/i;

  function isExamTask(t) {
    if (!t) return false;
    return !!(t.isExam || t.isMilestone || EXAM_KEYWORD_REGEX.test(t.title || ''));
  }

  function buildSplinePath(pts) {
    if (!pts || pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const dx = p1.x - p0.x;
      const c1x = Math.round(p0.x + dx * 0.5);
      const c1y = p0.y;
      const c2x = Math.round(p0.x + dx * 0.5);
      const c2y = p1.y;
      d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1.x} ${p1.y}`;
    }
    return d;
  }

  function renderJourneyPathForGroup({ phase, tasks, globalStartIndex, activeTask, goalColor, groupIdx }) {
    if (!tasks.length) {
      return `
        <div class="rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] px-4 py-8 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
          <i data-lucide="sparkles" class="w-6 h-6 mx-auto mb-2 text-[#94A3B8] dark:text-[#52605D]"></i>
          Chưa có bước nào trong giai đoạn này. Bấm <span class="font-bold text-[#0D3B38] dark:text-[#2DD4BF]">"Thêm bước"</span> để bắt đầu lộ trình.
        </div>
      `;
    }

    const STEP_X = 205;
    const START_X = 100;
    const Y_CREST = 70;
    const Y_TROUGH = 115;

    const points = tasks.map((t, i) => ({
      x: START_X + i * STEP_X,
      y: (i % 2 === 0) ? Y_CREST : Y_TROUGH
    }));

    const finishIdx = tasks.length;
    const finishX = START_X + finishIdx * STEP_X;
    const finishY = (finishIdx % 2 === 0) ? Y_CREST : Y_TROUGH;
    const allPoints = points.concat({ x: finishX, y: finishY });
    const trackWidth = Math.max(780, finishX + 125);
    const canvasHeight = 325;

    const fullTrackPath = buildSplinePath(allPoints);

    // Calculate animated active subpath
    const allDone = tasks.length > 0 && tasks.every(t => t.s === 'done');
    let activeTrackPath = '';
    if (allDone) {
      activeTrackPath = buildSplinePath(allPoints);
    } else {
      let furthestProgressIdx = -1;
      for (let i = tasks.length - 1; i >= 0; i--) {
        if (tasks[i].s === 'done' || tasks[i].s === 'doing' || tasks[i].s === 'PAUSED') {
          furthestProgressIdx = i;
          break;
        }
      }
      if (furthestProgressIdx >= 0) {
        activeTrackPath = buildSplinePath(allPoints.slice(0, furthestProgressIdx + 1));
      }
    }

    const phaseKey = phase ? esc(phase.id) : `ungrouped_${groupIdx}`;
    const phaseDone = tasks.filter(t => t.s === 'done').length;

    // Build milestone nodes, stems, and cards
    const nodesHtml = tasks.map((t, i) => {
      const isExam = isExamTask(t);
      const nodeIdx = globalStartIndex + i + 1;
      const isDone = t.s === 'done';
      const isDoing = t.s === 'doing';
      const isPaused = t.s === 'PAUSED';
      const isActive = !!activeTask && t.id === activeTask.id;
      const isLocked = !isDone && !isActive && !isDoing && !isPaused;
      const canMoveBack = i > 0;
      const canMoveForward = i < tasks.length - 1;
      const x = points[i].x;
      const y = points[i].y;

      let nodeRadius = 26;
      if (isExam) {
        nodeRadius = (isDoing || isActive || isPaused) ? 37 : (isDone ? 34 : 33);
      } else {
        nodeRadius = (isDoing || isActive || isPaused) ? 33 : (isDone ? 29 : 26);
      }
      const stemTop = y + nodeRadius + 3;
      const stemHeight = 18;
      const cardTop = stemTop + stemHeight;

      let nodeBtnHtml = '';
      if (isExam) {
        // --- EXAM / MINI-GOAL MILESTONE (BOSS LEVEL) ---
        if (isDone) {
          nodeBtnHtml = `
            <!-- Pedestal Glow -->
            <div class="journey-node-pedestal" style="left:${x}px; top:${y}px; background: rgba(245, 158, 11, 0.45);"></div>
            <!-- Crown Crest -->
            <div class="journey-node-exam-crest" style="left:${x}px; top:${y - 35}px;">
              <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-amber-950 shadow-md font-bold text-xs" title="Mini-Goal đã vượt qua!">👑</span>
            </div>
            <!-- Conquered Floating Badge -->
            <span class="journey-badge-exam is-done" style="left:${x}px; top:${y - 48}px;">
              <i data-lucide="award" class="w-3 h-3 text-amber-300"></i> ĐÃ VƯỢT QUA KỲ THI
            </span>
            <!-- 3D Conquered Exam Button -->
            <button data-act="cycle-task" data-id="${t.id}" title="Đã vượt qua kỳ thi mốc · Bấm để đổi trạng thái"
                    class="journey-node-btn journey-node-exam-done ring-4 ring-amber-400 dark:ring-amber-300"
                    style="left:${x}px; top:${y}px;">
              <i data-lucide="award" class="w-8 h-8 text-amber-100 drop-shadow"></i>
            </button>
          `;
        } else if (isPaused) {
          nodeBtnHtml = `
            <div class="absolute" style="left:${x}px; top:${y}px; z-index:12;">
              <!-- Pedestal Glow -->
              <div class="journey-node-pedestal" style="left:0; top:0; background: rgba(245, 158, 11, 0.65);"></div>
              <!-- Crown Crest -->
              <div class="journey-node-exam-crest" style="left:0; top:-38px;">
                <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-amber-950 shadow-md font-bold text-sm">👑</span>
              </div>
              <!-- Floating Paused Exam Beacon -->
              <span class="journey-badge-exam is-doing" style="left:0; top:-52px; background: rgba(245, 158, 11, 0.9);">
                <i data-lucide="pause" class="w-3 h-3"></i> KỲ THI MINI-GOAL · TẠM DỪNG
              </span>
              <!-- 3D Paused Exam Button -->
              <button data-act="cycle-task" data-id="${t.id}" title="Kỳ thi mốc đang tạm dừng · Bấm để tiếp tục"
                      class="journey-node-btn journey-node-exam-doing ring-4 ring-amber-300 dark:ring-amber-400"
                      style="left:0; top:0; background: linear-gradient(135deg, #f59e0b, #d97706);">
                <i data-lucide="pause" class="w-8 h-8 text-white drop-shadow"></i>
              </button>
            </div>
          `;
        } else if (isDoing) {
          nodeBtnHtml = `
            <div class="absolute" style="left:${x}px; top:${y}px; z-index:12;">
              <!-- Pedestal Glow -->
              <div class="journey-node-pedestal" style="left:0; top:0; background: rgba(234, 88, 12, 0.65);"></div>
              <!-- Dual Fiery Halos -->
              <div class="journey-pulse-halo border-amber-400"></div>
              <div class="journey-pulse-halo-secondary border-rose-500"></div>
              <!-- Crown Crest -->
              <div class="journey-node-exam-crest" style="left:0; top:-38px;">
                <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-amber-950 shadow-md font-bold text-sm">👑</span>
              </div>
              <!-- Floating Active Exam Beacon -->
              <span class="journey-badge-exam is-doing" style="left:0; top:-52px;">
                <span class="w-2 h-2 rounded-full bg-white animate-ping"></span>
                <i data-lucide="flame" class="w-3 h-3 fill-amber-300"></i> KỲ THI MINI-GOAL · ĐANG LÀM
              </span>
              <!-- 3D In-Progress Exam Button -->
              <button data-act="cycle-task" data-id="${t.id}" title="Đang làm bài thi mốc · Bấm để hoàn thành"
                       class="journey-node-btn journey-node-exam-doing ring-4 ring-amber-300 dark:ring-amber-400"
                       style="left:0; top:0;">
                <i data-lucide="graduation-cap" class="w-9 h-9 fill-white text-white drop-shadow animate-pulse"></i>
              </button>
            </div>
          `;
        } else if (isActive) {
          nodeBtnHtml = `
            <div class="absolute" style="left:${x}px; top:${y}px; z-index:12;">
              <!-- Pedestal Glow -->
              <div class="journey-node-pedestal" style="left:0; top:0; background: rgba(168, 85, 247, 0.55);"></div>
              <!-- Dual Violet Halos -->
              <div class="journey-pulse-halo border-purple-400"></div>
              <div class="journey-pulse-halo-secondary border-fuchsia-500"></div>
              <!-- Crown Crest -->
              <div class="journey-node-exam-crest" style="left:0; top:-38px;">
                <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 text-amber-950 shadow-md font-bold text-sm">👑</span>
              </div>
              <!-- Floating Active Exam Beacon -->
              <span class="journey-badge-exam is-active" style="left:0; top:-52px;">
                <span class="w-2 h-2 rounded-full bg-white animate-ping"></span>
                <i data-lucide="sparkles" class="w-3 h-3 text-amber-300"></i> KỲ THI MINI-GOAL · TIẾP THEO
              </span>
              <!-- 3D Next Exam Button -->
              <button data-act="cycle-task" data-id="${t.id}" title="Kỳ thi mốc tiếp theo · Bấm để bắt đầu"
                      class="journey-node-btn journey-node-exam-next ring-4 ring-purple-300 dark:ring-purple-400"
                      style="left:0; top:0;">
                <i data-lucide="graduation-cap" class="w-9 h-9 text-white drop-shadow"></i>
              </button>
            </div>
          `;
        } else {
          nodeBtnHtml = `
            <!-- Crown Crest -->
            <div class="journey-node-exam-crest" style="left:${x}px; top:${y - 34}px;">
              <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-500 text-white shadow-sm text-[10px]">👑</span>
            </div>
            <!-- Upcoming Exam Floating Badge -->
            <span class="journey-badge-exam is-locked" style="left:${x}px; top:${y - 48}px;">
              <i data-lucide="shield-alert" class="w-3 h-3 text-purple-200"></i> KỲ THI MINI-GOAL
            </span>
            <!-- 3D Upcoming Exam Button -->
            <button data-act="cycle-task" data-id="${t.id}" title="Kỳ thi mốc ${nodeIdx} · Bấm để đổi trạng thái"
                    class="journey-node-btn journey-node-exam-locked ring-4 ring-purple-300 dark:ring-purple-700"
                    style="left:${x}px; top:${y}px;">
              <div class="flex flex-col items-center leading-none">
                <i data-lucide="graduation-cap" class="w-6 h-6 mb-0.5"></i>
                <span class="text-[10px] font-mono font-extrabold tracking-tight">${String(nodeIdx).padStart(2, '0')}</span>
              </div>
            </button>
          `;
        }
      } else {
        // --- REGULAR LESSON MILESTONE ---
        if (isDone) {
          nodeBtnHtml = `
            <!-- Pedestal Glow -->
            <div class="journey-node-pedestal" style="left:${x}px; top:${y}px; background: rgba(16, 185, 129, 0.4);"></div>
            <!-- 3D Completed Milestone Button -->
            <button data-act="cycle-task" data-id="${t.id}" title="Đã xong · Bấm để đổi trạng thái"
                    class="journey-node-btn journey-node-done ring-4 ring-white dark:ring-[#141D1B]"
                    style="left:${x}px; top:${y}px;">
              <i data-lucide="check" class="w-7 h-7 stroke-[3.5] text-white drop-shadow"></i>
            </button>
          `;
        } else if (isPaused) {
          nodeBtnHtml = `
            <div class="absolute" style="left:${x}px; top:${y}px; z-index:12;">
              <!-- Pedestal Glow -->
              <div class="journey-node-pedestal" style="left:0; top:0; background: rgba(251, 191, 36, 0.45);"></div>
              <!-- Dual Amber Halos -->
              <div class="journey-pulse-halo border-amber-400"></div>
              <!-- Floating Paused Beacon -->
              <span class="journey-badge-active bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30 dark:shadow-none flex items-center gap-1.5">
                <i data-lucide="pause" class="w-3 h-3"></i>
                Tạm dừng
              </span>
              <!-- 3D Paused Button -->
              <button data-act="cycle-task" data-id="${t.id}" title="Đang tạm dừng · Bấm để tiếp tục"
                      class="journey-node-btn ring-4 ring-amber-300 dark:ring-[#141D1B]"
                      style="left:0; top:0; background: linear-gradient(135deg, #f59e0b, #d97706);">
                <i data-lucide="pause" class="w-7 h-7 text-white drop-shadow"></i>
              </button>
            </div>
          `;
        } else if (isDoing) {
          nodeBtnHtml = `
            <div class="absolute" style="left:${x}px; top:${y}px; z-index:12;">
              <!-- Pedestal Glow -->
              <div class="journey-node-pedestal" style="left:0; top:0; background: rgba(45, 212, 191, 0.45);"></div>
              <!-- Dual Pulsing Halos -->
              <div class="journey-pulse-halo border-sky-400 dark:border-[#2DD4BF]"></div>
              <div class="journey-pulse-halo-secondary border-blue-500 dark:border-[#2DD4BF]/70"></div>
              <!-- Floating Active Beacon -->
              <span class="journey-badge-active bg-gradient-to-r from-sky-500 to-blue-600 dark:from-[#2DD4BF] dark:to-[#14B8A6] text-white dark:text-[#121817] shadow-lg shadow-sky-500/30 dark:shadow-none flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-white dark:bg-[#121817] animate-ping"></span>
                Đang học
              </span>
              <!-- 3D In-Progress Button -->
              <button data-act="cycle-task" data-id="${t.id}" title="Đang học · Bấm để hoàn thành"
                      class="journey-node-btn journey-node-doing ring-4 ring-white dark:ring-[#141D1B]"
                      style="left:0; top:0;">
                <i data-lucide="play" class="w-7 h-7 fill-white text-white translate-x-0.5 drop-shadow"></i>
              </button>
            </div>
          `;
        } else if (isActive) {
          nodeBtnHtml = `
            <div class="absolute" style="left:${x}px; top:${y}px; z-index:12;">
              <!-- Pedestal Glow -->
              <div class="journey-node-pedestal" style="left:0; top:0; background: rgba(45, 212, 191, 0.45);"></div>
              <!-- Dual Pulsing Halos -->
              <div class="journey-pulse-halo border-emerald-400 dark:border-[#2DD4BF]"></div>
              <div class="journey-pulse-halo-secondary border-teal-500 dark:border-[#2DD4BF]/70"></div>
              <!-- Floating Active Beacon -->
              <span class="journey-badge-active bg-gradient-to-r from-emerald-500 to-teal-600 dark:from-[#2DD4BF] dark:to-[#14B8A6] text-white dark:text-[#121817] shadow-lg shadow-emerald-500/30 dark:shadow-none flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-white dark:bg-[#121817] animate-ping"></span>
                Bước tiếp theo
              </span>
              <!-- 3D Next Step Button -->
              <button data-act="cycle-task" data-id="${t.id}" title="Bước tiếp theo · Bấm để bắt đầu"
                      class="journey-node-btn journey-node-next ring-4 ring-white dark:ring-[#141D1B]"
                      style="left:0; top:0;">
                <i data-lucide="sparkles" class="w-7 h-7 text-white drop-shadow animate-pulse"></i>
              </button>
            </div>
          `;
        } else {
          nodeBtnHtml = `
            <!-- 3D Upcoming Milestone Button -->
            <button data-act="cycle-task" data-id="${t.id}" title="Mốc ${nodeIdx} · Bấm để đổi trạng thái"
                    class="journey-node-btn journey-node-locked ring-4 ring-white dark:ring-[#141D1B] font-extrabold text-sm font-mono tracking-tight"
                    style="left:${x}px; top:${y}px;">
              <span>${String(nodeIdx).padStart(2, '0')}</span>
            </button>
          `;
        }
      }

      const stemClass = isDone ? 'is-done' : (isDoing || isPaused ? 'is-doing' : (isActive ? 'is-active' : ''));
      const cardClass = `${isDone ? 'is-done' : (isDoing || isPaused ? 'is-doing' : (isActive ? 'is-active' : 'is-locked'))} ${isExam ? 'is-exam' : ''}`;

      let statusBadgeHtml = '';
      if (isExam) {
        if (isDone) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500/20 to-emerald-500/20 text-amber-700 dark:text-[#FBBF24] border border-amber-500/30 dark:border-[#FBBF24]/40 text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5"><i data-lucide="award" class="w-3 h-3 text-amber-500 dark:text-[#FBBF24]"></i> Đã thi đỗ</span>`;
        } else if (isPaused) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-700 dark:text-[#FBBF24] border border-amber-500/40 dark:border-[#FBBF24]/40 text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5"><i data-lucide="pause" class="w-3 h-3 text-amber-500 dark:text-[#FBBF24]"></i> Tạm dừng</span>`;
        } else if (isDoing) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500/20 to-rose-500/20 text-rose-700 dark:text-[#F87171] border border-rose-500/40 dark:border-[#F87171]/40 text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5 animate-pulse"><i data-lucide="flame" class="w-3 h-3 text-amber-500 fill-amber-500 dark:text-[#FBBF24] dark:fill-[#FBBF24]"></i> Đang thi</span>`;
        } else if (isActive) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500/20 to-amber-500/20 text-purple-700 dark:text-[#2DD4BF] border border-purple-500/40 dark:border-[#2DD4BF]/40 text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5"><i data-lucide="sparkles" class="w-3 h-3 text-amber-500 dark:text-[#FBBF24]"></i> Thi tiếp theo</span>`;
        } else {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-full bg-purple-500/15 text-purple-700 dark:bg-[#0D3B38] dark:text-[#FBBF24] border border-purple-500/30 dark:border-[#2A3B38] text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5"><i data-lucide="graduation-cap" class="w-3 h-3 text-purple-500 dark:text-[#FBBF24]"></i> Kỳ thi mốc</span>`;
        }
      } else {
        if (isDone) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-md bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#DCE5E2] dark:border-transparent font-bold uppercase tracking-[0.05em] text-[10px] px-1.5 py-0.5"><i data-lucide="check-circle-2" class="w-3 h-3 text-[#0F766E] dark:text-current"></i> Đã xong</span>`;
        } else if (isPaused) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/50 dark:border-transparent font-bold uppercase tracking-[0.05em] text-[10px] px-1.5 py-0.5"><i data-lucide="pause" class="w-3 h-3 text-[#FBBF24]"></i> Tạm dừng</span>`;
        } else if (isDoing) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-md bg-[#0D3B38] text-[#2DD4BF] dark:bg-[#0D3B38] dark:text-[#2DD4BF] font-bold uppercase tracking-[0.05em] text-[10px] px-1.5 py-0.5 animate-pulse"><i data-lucide="play" class="w-3 h-3 fill-current"></i> Đang học</span>`;
        } else if (isActive) {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-md bg-[#2DD4BF] text-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] font-bold uppercase tracking-[0.05em] text-[10px] px-1.5 py-0.5"><i data-lucide="sparkles" class="w-3 h-3"></i> Tiếp theo</span>`;
        } else {
          statusBadgeHtml = `<span class="inline-flex items-center gap-1 rounded-md bg-[#E2E8F0] dark:bg-[#141D1B] text-[#94A3B8] dark:text-[#52605D] text-[10px] px-1.5 py-0.5 font-bold uppercase tracking-[0.05em]">Bước ${nodeIdx}</span>`;
        }
      }

      const dateLabel = t.d
        ? `<span class="flex items-center gap-1 font-mono tabular-nums text-[#52605D] dark:text-[#94A3B8]" title="Ngày dự kiến"><i data-lucide="calendar" class="w-3 h-3"></i> ${fmt(new Date(t.d + 'T00:00:00'))}</span>`
        : (t.min ? `<span class="flex items-center gap-1 font-mono text-[#52605D] dark:text-[#94A3B8]" title="Thời gian ước tính"><i data-lucide="clock" class="w-3 h-3"></i> ${t.min}′</span>` : `<span class="text-[#94A3B8] dark:text-[#52605D] flex items-center gap-1"><i data-lucide="inbox" class="w-3 h-3"></i> Chưa lên lịch</span>`);

      return `
        <!-- Node Element -->
        ${nodeBtnHtml}

        <!-- Connecting stem -->
        <div class="journey-stem ${stemClass}" style="left:${x}px; top:${stemTop}px; height:${stemHeight}px;"></div>

        <!-- Suspended Card -->
        <article ${isActive ? 'id="stepper-active-node"' : ''} class="journey-card ${cardClass}" style="left:${x}px; top:${cardTop}px;">
          <div class="flex items-center justify-between gap-1">
            ${statusBadgeHtml}
            <div class="flex items-center gap-1">${priorityBadgeHtml(t.priority)}</div>
          </div>

          <p class="mt-1.5 text-xs font-semibold leading-snug line-clamp-2 ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'}" title="${esc(t.title)}">${esc(t.title)}</p>
          ${t.checkpointNote ? `
            <div class="mt-1 flex items-start gap-1 rounded-md bg-[#FEF3C7] dark:bg-[#141D1B] border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 px-1.5 py-0.5 text-[10px] text-[#92400E] dark:text-[#FBBF24]">
              <i data-lucide="bookmark" class="w-3 h-3 shrink-0 text-[#FBBF24]"></i>
              <span class="truncate font-medium italic">${esc(t.checkpointNote)}</span>
            </div>
          ` : ''}

          <div class="mt-2.5 pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38] text-[10px] flex items-center justify-between">
            ${dateLabel}
            <div class="flex items-center gap-0.5">
              ${canMoveBack ? `
                <button data-act="reorder-task" data-dir="-1" data-id="${t.id}"
                        title="Đổi vị trí: Lùi lại trước 1 bước"
                        class="action-btn text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#2DD4BF] p-1">
                  <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
                </button>
              ` : ''}
              ${canMoveForward ? `
                <button data-act="reorder-task" data-dir="1" data-id="${t.id}"
                        title="Đổi vị trí: Tiến ra sau 1 bước"
                        class="action-btn text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#2DD4BF] p-1">
                  <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                </button>
              ` : ''}
              <button data-act="open-timer" data-id="${t.id}" class="action-btn text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#E6F0EC] dark:hover:bg-[#0D3B38] p-1" title="${isExam ? 'Bấm giờ làm bài thi' : 'Bấm giờ Pomodoro'}">
                <i data-lucide="timer" class="w-3.5 h-3.5"></i>
              </button>
              <button data-act="edit-task" data-id="${t.id}" class="action-btn font-semibold text-[#52605D] dark:text-[#94A3B8] px-1 py-0.5 text-[10px]">Sửa</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Finish milestone node
    let finishNodeHtml = '';
    const finishStemTop = finishY + (allDone ? 33 : 28) + 3;
    const finishStemHeight = 18;
    const finishCardTop = finishStemTop + finishStemHeight;

    if (allDone) {
      finishNodeHtml = `
        <div class="journey-node-pedestal" style="left:${finishX}px; top:${finishY}px; background: rgba(251, 191, 36, 0.45);"></div>
        <div class="journey-node-btn journey-node-trophy ring-4 ring-[#FFFFFF] dark:ring-[#141D1B]"
             style="left:${finishX}px; top:${finishY}px;" title="Giai đoạn đã hoàn thành xuất sắc!">
          <i data-lucide="trophy" class="w-8 h-8 stroke-[2.2] text-amber-950 drop-shadow"></i>
        </div>
        <div class="journey-stem is-done" style="left:${finishX}px; top:${finishStemTop}px; height:${finishStemHeight}px;"></div>
        <div class="journey-card is-done text-center" style="left:${finishX}px; top:${finishCardTop}px; width:168px;">
          <span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.05em] text-[#92400E] dark:text-[#FBBF24]">
            <i data-lucide="award" class="w-3.5 h-3.5 text-[#FBBF24]"></i> Về đích
          </span>
          <p class="mt-1 text-xs font-extrabold text-[#0D3B38] dark:text-[#F8FAFC]">Hoàn tất giai đoạn!</p>
          <p class="mt-0.5 text-[10px] text-[#52605D] dark:text-[#94A3B8] font-mono">${tasks.length}/${tasks.length} bước đã xong</p>
        </div>
      `;
    } else {
      finishNodeHtml = `
        <div class="journey-node-btn journey-node-locked ring-4 ring-[#FFFFFF] dark:ring-[#141D1B] w-[56px] h-[56px]"
             style="left:${finishX}px; top:${finishY}px;" title="Mục tiêu đích đến của giai đoạn">
          <i data-lucide="flag" class="w-6 h-6 text-[#94A3B8] dark:text-[#52605D]"></i>
        </div>
        <div class="journey-stem" style="left:${finishX}px; top:${finishStemTop}px; height:${finishStemHeight}px;"></div>
        <div class="journey-card is-locked text-center" style="left:${finishX}px; top:${finishCardTop}px; width:168px;">
          <span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.05em] text-[#94A3B8] dark:text-[#52605D]">
            <i data-lucide="flag" class="w-3.5 h-3.5"></i> Đích đến
          </span>
          <p class="mt-1 text-xs font-bold text-[#0D3B38] dark:text-[#94A3B8]">Hoàn thành mốc</p>
          <p class="mt-0.5 text-[10px] text-[#52605D] dark:text-[#52605D] font-mono">${phaseDone}/${tasks.length} bước</p>
        </div>
      `;
    }

    return `
      <div class="journey-canvas-container">
        <div class="relative" style="width:${trackWidth}px; min-height:${canvasHeight}px;">
          <svg class="absolute inset-0 pointer-events-none" width="${trackWidth}" height="${canvasHeight}" viewBox="0 0 ${trackWidth} ${canvasHeight}" fill="none">
            <defs>
              <linearGradient id="journey-grad-${phaseKey}" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#2DD4BF" />
                <stop offset="50%" stop-color="#14B8A6" />
                <stop offset="100%" stop-color="#FBBF24" />
              </linearGradient>
            </defs>
            <path d="${fullTrackPath}" class="journey-bg-track" />
            ${activeTrackPath ? `<path d="${activeTrackPath}" class="journey-active-track" stroke="url(#journey-grad-${phaseKey})" />` : ''}
          </svg>
          ${nodesHtml}
          ${finishNodeHtml}
        </div>
      </div>
    `;
  }

  // --- STEPPER ROADMAP MODAL ---
  function renderStepperModal() {
    const store = window.EdenStore;
    const state = store.getState();
    if ((!state.activeStepperGoal || !state.goals.some(g => g.id === state.activeStepperGoal)) && state.goals.length > 0) {
      const incompleteGoalItem = typeof store.processGoals === 'function'
        ? store.processGoals().find(it => !it.isCompleted)
        : null;
      const firstActiveGoal = (incompleteGoalItem && incompleteGoalItem.goal)
        || state.goals.find(g => typeof store.isGoalCompleted === 'function' && !store.isGoalCompleted(g.id))
        || state.goals[0];
      if (firstActiveGoal) {
        store.setActiveStepperGoal(firstActiveGoal.id);
      }
    }
    const goal = store.getGoal(state.activeStepperGoal);
    const goalTasks = store.getGoalTasks ? store.getGoalTasks(state.activeStepperGoal) : state.tasks.filter(t => t.g === state.activeStepperGoal).sort((a, b) => {
      if (!a.d && b.d) return 1;
      if (a.d && !b.d) return -1;
      if (a.d && b.d) return a.d.localeCompare(b.d);
      return (a.id || 0) - (b.id || 0);
    });

    const doneCount = goalTasks.filter(t => t.s === 'done').length;
    const totalCount = goalTasks.length;
    const pct = totalCount ? Math.round((100 * doneCount) / totalCount) : 0;
    const activeTask = goalTasks.find(t => t.s !== 'done') || goalTasks[goalTasks.length - 1] || null;

    const colorBadge = $('#st-goal-color-badge');
    if (colorBadge) colorBadge.style.backgroundColor = goal.c || '#64748b';
    const titleEl = $('#st-goal-title');
    if (titleEl) titleEl.textContent = goal.name || 'Mục tiêu';
    const pctBadge = $('#st-goal-pct-badge');
    if (pctBadge) pctBadge.textContent = `${doneCount}/${totalCount} bước (${pct}%)`;

    const countInfo = $('#st-count-info');
    if (countInfo) {
      const hardCount = goalTasks.filter(t => t.priority === 'HARD' || t.priority === 'MUST').length;
      const mediumCount = goalTasks.filter(t => t.priority === 'MEDIUM' || t.priority === 'SHOULD').length;
      const easyCount = goalTasks.filter(t => t.priority === 'EASY' || t.priority === 'BONUS').length;
      countInfo.textContent = `${totalCount} bước · HARD ${hardCount} · MEDIUM ${mediumCount} · EASY ${easyCount}`;
    }

    // Update view mode toggle buttons
    const btnJourney = $('#btn-stepper-view-journey');
    const btnGrid = $('#btn-stepper-view-grid');
    if (btnJourney && btnGrid) {
      if (stepperViewMode === 'journey') {
        btnJourney.className = 'rounded-lg px-2.5 py-1 font-bold transition flex items-center gap-1.5 bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 dark:shadow-none';
        btnGrid.className = 'rounded-lg px-2.5 py-1 font-semibold transition flex items-center gap-1.5 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC]';
      } else {
        btnJourney.className = 'rounded-lg px-2.5 py-1 font-semibold transition flex items-center gap-1.5 text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC]';
        btnGrid.className = 'rounded-lg px-2.5 py-1 font-bold transition flex items-center gap-1.5 bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 dark:shadow-none';
      }
    }

    const tabsContainer = $('#stepper-goal-tabs');
    if (tabsContainer) {
      const activeGoalsInView = store.processGoals().map(item => item.goal);
      const tabGoals = activeGoalsInView.some(g => g.id === goal.id)
        ? activeGoalsInView
        : state.goals.filter(g => store.goalYM(g) === store.goalYM(goal));
      const viewedYM = store.currentYM();

      tabsContainer.innerHTML = tabGoals.map(g => {
        const isSelected = g.id === state.activeStepperGoal;
        const gTasks = state.tasks.filter(t => t.g === g.id);
        const gDone = gTasks.filter(t => t.s === 'done').length;
        const gOriginYM = store.goalYM(g);
        const isCarried = gOriginYM < viewedYM && !(gTasks.length > 0 && gDone === gTasks.length);
        return `
          <button data-act="switch-stepper-goal" data-id="${g.id}"
                  class="rounded-xl px-3 py-1.5 text-xs font-semibold transition flex items-center gap-2 shrink-0 border ${isSelected ? 'bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] font-bold border-[#0D3B38] dark:border-transparent shadow-sm dark:shadow-none' : 'bg-[#FFFFFF] dark:bg-transparent text-[#52605D] dark:text-[#94A3B8] hover:bg-[#E6F0EC] hover:text-[#0D3B38] dark:hover:bg-[#141D1B] border-[#DCE5E2] dark:border-[#2A3B38]'}">
            <span class="h-2 w-2 rounded-full" style="background-color:${g.c}"></span>
            <span>${esc(g.name)}</span>
            ${isCarried ? `<span class="text-[10px] font-mono opacity-80">(Từ T${gOriginYM.slice(5)})</span>` : ''}
            <span class="text-[10px] opacity-80 font-mono">(${gDone}/${gTasks.length})</span>
          </button>
        `;
      }).join('');
    }

    const roadmapContainer = $('#stepper-roadmap-content');
    if (!roadmapContainer) return;

    const phases = store.getGoalPhases(state.activeStepperGoal);
    const grouped = phases.map(phase => ({
      phase,
      tasks: goalTasks.filter(t => t.phaseId === phase.id)
    }));
    const ungrouped = goalTasks.filter(t => !t.phaseId || !store.getPhase(t.phaseId));
    if (ungrouped.length || !grouped.length) {
      grouped.push({ phase: null, tasks: ungrouped });
    }

    let globalIndex = 0;
    const sectionsHtml = grouped.map(({ phase, tasks }, groupIdx) => {
      const phaseDone = tasks.filter(t => t.s === 'done').length;
      const phasePct = tasks.length ? Math.round((phaseDone / tasks.length) * 100) : 0;
      const currentGlobalStart = globalIndex;

      const header = phase ? `
        <div class="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-[#DCE5E2] dark:border-[#2A3B38] pb-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1"><i data-lucide="layers" class="w-3 h-3"></i> Giai đoạn</span>
              <h4 class="text-sm font-extrabold tracking-[-0.02em] text-[#0D3B38] dark:text-[#F8FAFC]">${esc(phase.name)}</h4>
              <span class="text-[11px] text-[#52605D] dark:text-[#94A3B8] font-mono tabular-nums">${phaseDone}/${tasks.length} bước · ${phasePct}%</span>
            </div>
            ${phase.description ? `<p class="mt-1 text-xs font-medium text-[#52605D] dark:text-[#94A3B8]">${esc(phase.description)}</p>` : ''}
            <div class="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-[#FFFFFF] dark:bg-[#141D1B] border border-[#DCE5E2]/70 dark:border-transparent"><div class="h-full rounded-full bg-[#2DD4BF] transition-all duration-300" style="width:${phasePct}%"></div></div>
          </div>
          <div class="flex shrink-0 flex-wrap gap-1.5">
            <button data-act="move-phase" data-dir="-1" data-id="${esc(phase.id)}" title="Đưa lên" class="action-btn bg-[#FFFFFF] dark:bg-transparent border border-[#DCE5E2] dark:border-[#2A3B38]"><i data-lucide="arrow-up" class="w-3.5 h-3.5"></i></button>
            <button data-act="move-phase" data-dir="1" data-id="${esc(phase.id)}" title="Đưa xuống" class="action-btn bg-[#FFFFFF] dark:bg-transparent border border-[#DCE5E2] dark:border-[#2A3B38]"><i data-lucide="arrow-down" class="w-3.5 h-3.5"></i></button>
            <button data-act="add-phase-task" data-phase-id="${esc(phase.id)}" class="inline-flex items-center gap-1 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-2.5 py-1 text-[11px] font-bold text-white transition shadow-sm dark:shadow-none"><i data-lucide="plus" class="w-3 h-3 text-[#2DD4BF] dark:text-current"></i> Thêm bước</button>
            <button data-act="edit-phase" data-id="${esc(phase.id)}" class="action-btn bg-[#FFFFFF] dark:bg-transparent border border-[#DCE5E2] dark:border-[#2A3B38]"><i data-lucide="pencil" class="w-3 h-3"></i></button>
            <button data-act="prompt-del-phase" data-id="${esc(phase.id)}" class="action-btn bg-[#FFFFFF] dark:bg-transparent border border-[#E55353]/40 dark:border-[#F87171]/35 text-[#E55353] dark:text-[#F87171]"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
          </div>
        </div>
      ` : `
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE5E2] dark:border-[#2A3B38] pb-3">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8] flex items-center gap-1"><i data-lucide="inbox" class="w-3 h-3"></i> Chưa phân giai đoạn</span>
          </div>
          <button data-act="add-stepper-task" class="inline-flex items-center gap-1 rounded-xl border border-dashed border-[#0D3B38]/40 dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-transparent px-2.5 py-1 text-[11px] font-semibold text-[#0D3B38] dark:text-[#94A3B8] hover:bg-[#E6F0EC] dark:hover:bg-[#0D3B38] dark:hover:text-[#2DD4BF] transition"><i data-lucide="plus" class="w-3.5 h-3.5"></i> Thêm bước</button>
        </div>
      `;

      let contentHtml = '';
      if (stepperViewMode === 'journey') {
        contentHtml = renderJourneyPathForGroup({
          phase,
          tasks,
          globalStartIndex: currentGlobalStart,
          activeTask,
          goalColor: goal.c,
          groupIdx
        });
        globalIndex += tasks.length;
      } else {
        // Classic Grid View
        const cards = tasks.length ? tasks.map((t, taskIdx) => {
          globalIndex += 1;
          const idx = globalIndex;
          const isDone = t.s === 'done';
          const isPaused = t.s === 'PAUSED';
          const isActive = !!activeTask && t.id === activeTask.id;
          const canMoveBack = taskIdx > 0;
          const canMoveForward = taskIdx < tasks.length - 1;
          const dateLabel = t.d ? `<span class="flex items-center gap-1 font-mono tabular-nums text-[#52605D] dark:text-[#94A3B8]"><i data-lucide="calendar" class="w-3 h-3"></i> ${fmt(new Date(t.d + 'T00:00:00'))}</span>` : `<span class="flex items-center gap-1 text-[#94A3B8] dark:text-[#52605D]"><i data-lucide="inbox" class="w-3 h-3"></i> Chưa lên lịch</span>`;

          const connectorHtml = taskIdx < tasks.length - 1 ? `
            <div class="hidden sm:flex items-center justify-center text-[#94A3B8] dark:text-[#52605D] shrink-0 self-center">
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </div>
          ` : '';

          return `
            <div class="flex items-center gap-2">
              <article ${isActive ? 'id="stepper-active-node"' : ''} class="task-card w-full sm:w-[220px] shrink-0 ${isActive ? 'ring-2 ring-[#2DD4BF] shadow-sm dark:shadow-none' : ''}">
                <div class="flex items-center justify-between gap-1">
                  <button data-act="cycle-task" data-id="${t.id}" class="btn-status-cycle flex h-6 w-6 items-center justify-center rounded-full border ${isDone ? 'border-[#0D3B38] bg-[#0D3B38] text-[#2DD4BF] dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#121817]' : (isPaused ? 'border-[#FBBF24] bg-[#FBBF24] text-[#0D3B38] dark:border-[#FBBF24] dark:bg-[#FBBF24] dark:text-[#121817]' : 'border-[#CBD5E1] bg-[#E2E8F0] text-[#94A3B8] dark:bg-transparent dark:border-[#2A3B38] dark:text-[#94A3B8]')} text-xs font-bold font-mono">
                    ${isDone ? '<i data-lucide="check" class="w-3 h-3"></i>' : (isPaused ? '<i data-lucide="pause" class="w-3 h-3"></i>' : idx)}
                  </button>
                  <div class="flex items-center gap-1">
                    ${isPaused ? `<span class="rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]">Tạm dừng</span>` : ''}
                    ${priorityBadgeHtml(t.priority)}
                  </div>
                </div>

                ${isActive ? '<div class="mt-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 bg-[#2DD4BF]/25 text-[#0D3B38] dark:bg-transparent text-[10px] font-bold uppercase tracking-[0.05em] dark:text-[#2DD4BF] animate-pulse"><i data-lucide="sparkles" class="w-3 h-3"></i> Bước tiếp theo</div>' : ''}

                <p class="mt-1.5 text-xs font-semibold leading-relaxed text-[#0D3B38] dark:text-[#F8FAFC] line-clamp-2 ${isDone ? 'line-through text-[#94A3B8] dark:text-[#52605D]' : ''}">${esc(t.title)}</p>
                ${t.checkpointNote ? `
                  <div class="mt-1 flex items-start gap-1 rounded-md bg-[#FEF3C7] dark:bg-[#141D1B] border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 px-1.5 py-0.5 text-[10px] text-[#92400E] dark:text-[#FBBF24]">
                    <i data-lucide="bookmark" class="w-3 h-3 shrink-0 text-[#FBBF24]"></i>
                    <span class="truncate font-medium italic">${esc(t.checkpointNote)}</span>
                  </div>
                ` : ''}

                <div class="mt-2.5 pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38] text-[10px] flex items-center justify-between">
                  ${dateLabel}
                  <div class="flex items-center gap-0.5">
                    ${canMoveBack ? `
                      <button data-act="reorder-task" data-dir="-1" data-id="${t.id}"
                              title="Đổi vị trí: Lùi lại trước 1 bước"
                              class="action-btn text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#2DD4BF] p-1">
                        <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
                      </button>
                    ` : ''}
                    ${canMoveForward ? `
                      <button data-act="reorder-task" data-dir="1" data-id="${t.id}"
                              title="Đổi vị trí: Tiến ra sau 1 bước"
                              class="action-btn text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#2DD4BF] p-1">
                        <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                      </button>
                    ` : ''}
                    <button data-act="open-timer" data-id="${t.id}" class="action-btn text-[#0F766E] dark:text-[#2DD4BF] font-semibold p-1" title="Bấm giờ">
                      <i data-lucide="timer" class="w-3.5 h-3.5"></i>
                    </button>
                    <button data-act="edit-task" data-id="${t.id}" class="action-btn font-semibold px-1 py-0.5 text-[10px]">Sửa</button>
                  </div>
                </div>
              </article>
              ${connectorHtml}
            </div>
          `;
        }).join('') : `<div class="rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF]/70 dark:bg-transparent px-4 py-5 text-center text-[11px] text-[#52605D] dark:text-[#94A3B8]">Chưa có bước nào trong giai đoạn này.</div>`;

        contentHtml = `<div class="flex flex-wrap items-stretch gap-2.5 overflow-x-auto pb-1">${cards}</div>`;
      }

      return `<section class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/55 dark:bg-[#141D1B] p-4">${header}${contentHtml}</section>`;
    }).join('');

    roadmapContainer.innerHTML = sectionsHtml;
    refreshLucideIcons();

    // Auto-scroll active lesson milestone into view
    const scheduleFrame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb => setTimeout(cb, 16));
    scheduleFrame(() => {
      const activeEl = roadmapContainer.querySelector('#stepper-active-node') || roadmapContainer.querySelector('.journey-card.is-active') || roadmapContainer.querySelector('.journey-card.is-doing');
      if (activeEl && typeof activeEl.scrollIntoView === 'function') {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  // --- MODAL TRANSITION HELPERS ---
  function openModal(modalSelector) {
    const modal = $(modalSelector);
    if (!modal) return;
    const box = modal.querySelector('.modal-box') || modal.firstElementChild;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    requestAnimationFrame(() => {
      modal.classList.remove('opacity-0');
      if (box) {
        box.classList.remove('scale-95', 'opacity-0');
        box.classList.add('scale-100', 'opacity-100');
      }
      refreshLucideIcons();
    });
  }

  function closeModal(modalSelector) {
    const modal = $(modalSelector);
    if (!modal) return;
    const box = modal.querySelector('.modal-box') || modal.firstElementChild;
    modal.classList.add('opacity-0');
    if (box) {
      box.classList.remove('scale-100', 'opacity-100');
      box.classList.add('scale-95', 'opacity-0');
    }
    setTimeout(() => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }, 180);
  }

  // --- TOAST HELPER ---
  let toastTimer = null;
  function showToast(msg, icon = 'sparkles') {
    const t = $('#toast');
    if (!t) return;
    const msgEl = $('#toast-msg');
    if (msgEl) msgEl.textContent = msg;

    const iconEl = $('#toast-icon');
    if (iconEl) {
      if (icon.length > 2) {
        iconEl.innerHTML = `<i data-lucide="${icon}" class="w-4 h-4 text-[#2DD4BF]"></i>`;
        refreshLucideIcons();
      } else {
        iconEl.textContent = icon;
      }
    }

    t.classList.remove('hidden');
    requestAnimationFrame(() => {
      t.classList.remove('translate-y-2', 'opacity-0');
    });

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.add('translate-y-2', 'opacity-0');
      setTimeout(() => t.classList.add('hidden'), 250);
    }, 2800);
  }

  // --- DAILY HABITS STRIP RENDERER (CÔNG KHÓA HÔM NAY) ---
  let showAllHabits = false;
  let habitsDayOffset = 0; // 0 = ngày hiệu lực hiện tại, -1 = hôm qua
  let isCutoffBarOpen = false;
  let lastRenderedEffectiveHabitDate = '';

  function getHabitsViewDateStr() {
    const store = window.EdenStore;
    if (!store) return '';
    const base = typeof store.getEffectiveDate === 'function'
      ? store.getEffectiveDate(new Date())
      : new Date();
    if (habitsDayOffset < 0) {
      base.setDate(base.getDate() + habitsDayOffset);
    }
    return store.iso(base);
  }

  function toggleHabitsDayMode(forceOffset = null) {
    if (typeof forceOffset === 'number') {
      habitsDayOffset = forceOffset < 0 ? -1 : 0;
    } else {
      habitsDayOffset = habitsDayOffset < 0 ? 0 : -1;
    }
    renderHabitsWidget();
    refreshLucideIcons();
  }

  function toggleHabitsCutoffBar(forceState = null) {
    isCutoffBarOpen = typeof forceState === 'boolean' ? forceState : !isCutoffBarOpen;
    renderHabitsWidget();
    refreshLucideIcons();
  }

  function toggleHabitsShowAll(forceState) {
    showAllHabits = typeof forceState === 'boolean' ? forceState : !showAllHabits;
    renderHabitsWidget();
    refreshLucideIcons();
  }

  function formatHabitMetaLabel(h, todayMin, todayCount = 0) {
    if (h.trackMode === 'count') {
      return `${todayCount}/${h.targetCount || 1} ${h.unit || 'lần'}`;
    }
    if (h.trackMode === 'check') {
      return 'Chỉ Tick';
    }
    if (h.targetMin > 0) {
      return todayMin > 0 ? `${todayMin}/${h.targetMin}′` : `${h.targetMin}′`;
    }
    return todayMin > 0 ? `${todayMin}′` : 'Chỉ Tick';
  }

  function patchHabitCardActualMin(habitId) {
    if (habitsDayOffset < 0) return false;
    const store = window.EdenStore;
    if (!store || !store.getHabit) return false;
    const h = store.getHabit(habitId);
    if (!h) return false;
    const todayIso = typeof store.getEffectiveIsoDate === 'function'
      ? store.getEffectiveIsoDate(new Date())
      : store.iso(new Date());
    const log = (h.logs && h.logs[todayIso]) ? h.logs[todayIso] : { done: false, skipped: false, min: 0, count: 0 };
    const todayMin = Number(log.min) || 0;
    const todayCount = Number(log.count) || 0;
    const els = $$(`[data-habit-actual-text="${h.id}"]`);
    if (!els || els.length === 0) return false;
    const lbl = formatHabitMetaLabel(h, todayMin, todayCount);
    els.forEach(el => {
      if (el.textContent !== lbl) el.textContent = lbl;
    });
    const ach = (typeof store.getHabitDayAchievement === 'function')
      ? store.getHabitDayAchievement(h, log)
      : (log.done ? 'done' : (log.skipped ? 'skipped' : 'none'));
    const cardEl = document.querySelector(`[data-habit-card="${h.id}"]`);
    const prevStatus = cardEl && cardEl.dataset ? cardEl.dataset.habitStatus : '';
    if (log.done || (prevStatus && prevStatus !== ach)) {
      renderHabitsWidget();
      refreshLucideIcons();
    }
    return true;
  }

  function renderHabitsWidget() {
    const listEl = $('#habits-today-list');
    const badgeEl = $('#habits-today-badge');
    const nightBadgeEl = $('#habits-night-badge');
    const btnDayToggle = $('#btn-habits-day-toggle');
    const btnCutoff = $('#btn-habits-cutoff');
    const cutoffBar = $('#habits-cutoff-bar');
    const btnShowAll = $('#btn-habits-show-all');
    if (!listEl) return;

    const store = window.EdenStore;
    if (!store || typeof store.getHabitSummaryList !== 'function') return;

    const now = new Date();
    const effectiveTodayIso = typeof store.getEffectiveIsoDate === 'function'
      ? store.getEffectiveIsoDate(now)
      : store.iso(now);
    lastRenderedEffectiveHabitDate = effectiveTodayIso;
    const isViewingYesterday = habitsDayOffset < 0;
    const viewDateStr = getHabitsViewDateStr() || effectiveTodayIso;
    const shortViewDate = `${viewDateStr.slice(8)}/${viewDateStr.slice(5, 7)}`;
    const cutoffHour = typeof store.getDayCutoffHour === 'function' ? store.getDayCutoffHour() : 0;
    const isOvernight = typeof store.isInOvernightWindow === 'function' ? store.isInOvernightWindow(now) : false;

    if (nightBadgeEl) {
      if (!isViewingYesterday && isOvernight) {
        nightBadgeEl.textContent = `🌙 Đêm ${effectiveTodayIso.slice(8)}/${effectiveTodayIso.slice(5, 7)} (qua ngày ${String(cutoffHour).padStart(2, '0')}:00)`;
        nightBadgeEl.title = `Đang trong khung giờ thức khuya: hoạt động trước ${String(cutoffHour).padStart(2, '0')}:00 sáng vẫn tính vào ngày ${effectiveTodayIso}`;
        nightBadgeEl.classList.remove('hidden');
      } else {
        nightBadgeEl.classList.add('hidden');
      }
    }

    if (btnDayToggle) {
      if (isViewingYesterday) {
        btnDayToggle.textContent = '← Về hôm nay';
        btnDayToggle.title = `Đang xem công khóa hôm qua (${shortViewDate}) · Bấm để quay về hôm nay`;
        btnDayToggle.className = 'rounded-xl border border-[#F59E0B]/50 dark:border-[#FBBF24]/40 bg-[#FEF3C7] dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24] px-2.5 py-1 text-[11px] font-bold transition cursor-pointer';
      } else {
        btnDayToggle.textContent = 'Hôm qua';
        btnDayToggle.title = 'Xem hoặc chốt bù thói quen của hôm qua (nếu quên tick trước khi ngủ)';
        btnDayToggle.className = 'rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] hover:border-[#2DD4BF] px-2.5 py-1 text-[11px] font-semibold text-[#52605D] dark:text-[#94A3B8] transition cursor-pointer';
      }
    }

    if (btnCutoff) {
      btnCutoff.textContent = `🌙 ${String(cutoffHour).padStart(2, '0')}:00`;
      const activeCutoffUi = cutoffHour > 0 || isCutoffBarOpen;
      btnCutoff.className = activeCutoffUi
        ? 'rounded-xl border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/40 bg-[#E6F0EC] dark:bg-[#0D3B38] px-2 py-1 text-[11px] font-mono font-bold text-[#0D3B38] dark:text-[#2DD4BF] transition cursor-pointer'
        : 'rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] hover:border-[#2DD4BF] px-2 py-1 text-[11px] font-mono font-semibold text-[#52605D] dark:text-[#94A3B8] transition cursor-pointer';
    }

    if (cutoffBar) {
      cutoffBar.classList.toggle('hidden', !isCutoffBarOpen);
      cutoffBar.classList.toggle('flex', isCutoffBarOpen);
      $$('#habits-cutoff-options [data-act="set-day-cutoff"]').forEach(btn => {
        const isSel = Number(btn.dataset.val) === cutoffHour;
        btn.className = isSel
          ? 'rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] font-bold'
          : 'rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer bg-[#FFFFFF] dark:bg-[#1A2422] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#2DD4BF]';
      });
    }

    const allSummaries = store.getHabitSummaryList(now, isViewingYesterday ? viewDateStr : null);
    const scheduledToday = allSummaries.filter(it => it.scheduledToday || it.logToday.done || it.statusOnDate === 'partial' || it.statusOnDate === 'skipped' || it.statusOnDate === 'frozen');
    const fullDoneCount = scheduledToday.filter(it => it.logToday.done).length;
    const partialTodayCount = scheduledToday.filter(it => !it.logToday.done && it.statusOnDate === 'partial').length;
    const skippedTodayCount = scheduledToday.filter(it => !it.logToday.done && it.statusOnDate === 'skipped').length;
    const handledTodayCount = fullDoneCount + partialTodayCount + skippedTodayCount;

    if (badgeEl) {
      const extraParts = [];
      if (partialTodayCount > 0) extraParts.push(`${partialTodayCount} tối thiểu`);
      if (skippedTodayCount > 0) extraParts.push(`${skippedTodayCount} ☕`);
      const extraSuffix = extraParts.length > 0 ? ` · ${extraParts.join(' · ')}` : '';

      if (allSummaries.length === 0) {
        badgeEl.textContent = 'Chưa có thói quen';
        badgeEl.className = 'rounded-full bg-[#E6F0EC] text-[#52605D] dark:bg-[#141D1B] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38] px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums shrink-0';
      } else if (isViewingYesterday) {
        badgeEl.textContent = `⏳ Hôm qua (${shortViewDate}): ${fullDoneCount}/${scheduledToday.length}${extraSuffix}`;
        badgeEl.className = 'rounded-full bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#F59E0B]/45 dark:border-[#FBBF24]/35 px-2.5 py-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0';
      } else if (scheduledToday.length > 0 && fullDoneCount === scheduledToday.length) {
        badgeEl.textContent = `✨ ${fullDoneCount}/${scheduledToday.length} xong hết!`;
        badgeEl.className = 'rounded-full bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/40 px-2.5 py-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0';
      } else if (scheduledToday.length > 0 && handledTodayCount === scheduledToday.length) {
        badgeEl.textContent = `✓ ${fullDoneCount}/${scheduledToday.length} (${extraParts.join(', ')} · giữ chuỗi)`;
        badgeEl.className = 'rounded-full bg-[#F0FDFA] text-[#0F766E] dark:bg-[#0D3B38] dark:text-[#5EEAD4] border border-[#14B8A6]/50 dark:border-[#2DD4BF]/35 px-2.5 py-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0';
      } else {
        badgeEl.textContent = `${fullDoneCount}/${scheduledToday.length} hôm nay${extraSuffix}`;
        badgeEl.className = 'rounded-full bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2A3B38] px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0';
      }
    }

    if (btnShowAll) {
      if (allSummaries.length > scheduledToday.length) {
        btnShowAll.classList.remove('hidden');
        btnShowAll.textContent = showAllHabits
          ? `Chỉ ${isViewingYesterday ? 'hôm qua' : 'hôm nay'} (${scheduledToday.length})`
          : `Xem tất cả (${allSummaries.length})`;
      } else {
        btnShowAll.classList.add('hidden');
      }
    }

    if (allSummaries.length === 0) {
      listEl.innerHTML = `
        <div class="w-full flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B] px-3.5 py-2.5">
          <span class="text-xs text-[#52605D] dark:text-[#94A3B8]">Thêm nhanh công khóa hằng ngày (tick, đếm số lượng hoặc bấm giờ):</span>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" data-act="quick-seed-habit" data-title="Dậy sớm đúng giờ" data-mode="check" data-color="#f59e0b"
                    class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] px-2.5 py-1 text-[11px] font-semibold text-[#0D3B38] dark:text-[#F8FAFC] transition cursor-pointer">
              + Dậy sớm (Tick)
            </button>
            <button type="button" data-act="quick-seed-habit" data-title="Đọc sách" data-mode="count" data-count="20" data-min-count="5" data-unit="trang" data-color="#8b5cf6"
                    title="Mục tiêu 20 trang/ngày · Mốc tối thiểu ngày bận: 5 trang"
                    class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] px-2.5 py-1 text-[11px] font-semibold text-[#0D3B38] dark:text-[#F8FAFC] transition cursor-pointer">
              + Đọc 20 trang sách
            </button>
            <button type="button" data-act="quick-seed-habit" data-title="Giải 1 bài LeetCode" data-mode="timer" data-min="30" data-min-min="10" data-tag="dsa" data-color="#10b981"
                    title="Mục tiêu 30p/buổi · Mốc tối thiểu ngày bận: 10p"
                    class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] px-2.5 py-1 text-[11px] font-semibold text-[#0D3B38] dark:text-[#F8FAFC] transition cursor-pointer">
              + LeetCode (30p)
            </button>
            <button type="button" data-act="quick-seed-habit" data-title="Dictation Tiếng Anh" data-mode="timer" data-min="20" data-min-min="10" data-tag="english" data-color="#3b82f6"
                    title="Mục tiêu 20p/buổi · Mốc tối thiểu ngày bận: 10p"
                    class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] px-2.5 py-1 text-[11px] font-semibold text-[#0D3B38] dark:text-[#F8FAFC] transition cursor-pointer">
              + Dictation (20p)
            </button>
          </div>
        </div>
      `;
      return;
    }

    const rankOf = x => x.logToday.done ? 3 : (x.statusOnDate === 'skipped' ? 2 : (x.statusOnDate === 'partial' ? 1 : 0));
    const items = (showAllHabits ? allSummaries : scheduledToday)
      .slice()
      .sort((a, b) => {
        if (a.scheduledToday !== b.scheduledToday) return a.scheduledToday ? -1 : 1;
        const ra = rankOf(a), rb = rankOf(b);
        if (ra !== rb) return ra - rb;
        return (a.habit.order ?? 0) - (b.habit.order ?? 0);
      });

    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="w-full rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B] px-3.5 py-2.5 text-xs text-[#52605D] dark:text-[#94A3B8]">
          ${isViewingYesterday ? `Hôm qua (${shortViewDate})` : 'Hôm nay'} không có thói quen nào theo lịch · Bấm <b>Xem tất cả</b> để bật lại hoặc chỉnh ngày tập.
        </div>
      `;
      return;
    }

    listEl.innerHTML = items.map(item => {
      const h = item.habit;
      const mode = h.trackMode || (h.targetMin > 0 ? 'timer' : (h.targetCount > 0 ? 'count' : 'check'));
      const isDone = item.logToday.done;
      const stOnDate = item.statusOnDate || 'none';
      const isPartial = stOnDate === 'partial' && !isDone;
      const isSkipped = stOnDate === 'skipped' && !isDone && !isPartial;
      const isFrozenOnDate = isViewingYesterday && stOnDate === 'frozen';
      const todayStatus = isDone ? 'done' : (isPartial ? 'partial' : (isSkipped ? 'skipped' : (isFrozenOnDate ? 'frozen' : 'none')));
      const todayMin = Number(item.logToday.min) || 0;
      const todayCount = Number(item.logToday.count) || 0;
      const streak = item.streak.currentStreak || 0;
      const freezes = item.streak ? (item.streak.freezesAvailable || 0) : 0;
      const daysToFreeze = item.streak ? (item.streak.daysTowardsFreeze || 0) : 0;
      const metaLabel = formatHabitMetaLabel(h, todayMin, todayCount);
      const isOffDay = !item.scheduledToday && !h.paused;
      const dayPhrase = isViewingYesterday ? `hôm qua (${shortViewDate})` : 'hôm nay';

      const cardCls = isDone
        ? 'border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 bg-[#E6F0EC]/70 dark:bg-[#0D3B38]/60'
        : (isPartial
          ? 'border-[#14B8A6]/50 dark:border-[#2DD4BF]/30 bg-[#F0FDFA] dark:bg-[#0D3B38]/40'
          : (isSkipped
            ? 'border-[#F59E0B]/45 dark:border-[#FBBF24]/30 bg-[#FEF3C7]/45 dark:bg-[#FBBF24]/10'
            : (isFrozenOnDate
              ? 'border-[#38BDF8]/60 dark:border-[#38BDF8]/40 bg-[#E0F2FE]/60 dark:bg-[#0C4A6E]/35'
              : (h.paused || isOffDay
                ? 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B] opacity-75'
                : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] hover:border-[#2DD4BF]/70 shadow-sm dark:shadow-none'))));

      const countTarget = Math.max(1, Number(h.targetCount) || 1);
      const countPct = mode === 'count' ? Math.min(100, Math.round((todayCount / countTarget) * 100)) : 0;
      const minCountPct = (mode === 'count' && h.minCount > 0 && h.minCount < countTarget)
        ? Math.round((h.minCount / countTarget) * 100)
        : 0;

      const rightControlsHtml = (mode === 'timer' && !isViewingYesterday)
        ? `
          <button type="button" data-act="open-habit-timer" data-id="${esc(h.id)}"
                  class="rounded-lg p-1.5 text-[#0F766E] hover:bg-[#E6F0EC] dark:text-[#2DD4BF] dark:hover:bg-[#0D3B38] transition cursor-pointer"
                  title="${h.minMin > 0 ? `Bật Focus Timer (Mốc tối thiểu: ${h.minMin}p)` : 'Bật Focus Timer cho thói quen này'}">
            <i data-lucide="timer" class="w-3.5 h-3.5"></i>
          </button>
        `
        : (mode === 'count'
          ? `
            <div data-habit-count-wrap="${esc(h.id)}" class="flex items-center gap-0.5 rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#121817] px-1 py-0.5">
              <button type="button" data-act="step-habit-count" data-id="${esc(h.id)}" data-delta="-1"
                      class="rounded px-1 text-xs font-bold text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
                      title="Giảm 1 ${esc(h.unit || 'lần')} (${dayPhrase})">−</button>
              <button type="button" data-act="edit-habit-count" data-id="${esc(h.id)}"
                      class="px-1 font-mono text-[10.5px] font-bold tabular-nums text-[#0D3B38] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
                      title="Bấm để nhập nhanh số ${esc(h.unit || 'lần')} cho ${dayPhrase}${h.minCount > 0 ? ` · Tối thiểu: ${h.minCount}` : ''}">${todayCount}/${countTarget}</button>
              <button type="button" data-act="step-habit-count" data-id="${esc(h.id)}" data-delta="1"
                      class="rounded px-1 text-xs font-bold text-[#0F766E] hover:bg-[#E6F0EC] dark:text-[#2DD4BF] dark:hover:bg-[#0D3B38] cursor-pointer"
                      title="Tăng 1 ${esc(h.unit || 'lần')} (${dayPhrase})">+</button>
            </div>
          `
          : '');

      const skipBtnHtml = (!isDone && !isPartial && !h.paused)
        ? `
          <button type="button" data-act="toggle-habit-skip" data-id="${esc(h.id)}"
                  class="rounded-lg px-1.5 py-1 text-[11px] leading-none transition cursor-pointer ${isSkipped ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/20 dark:text-[#FBBF24] font-bold' : 'text-[#94A3B8] hover:text-[#B45309] dark:hover:text-[#FBBF24] hover:bg-[#FEF3C7]/60 dark:hover:bg-[#FBBF24]/15'}"
                  title="${isSkipped ? `Bỏ xin nghỉ ${dayPhrase}` : `Xin nghỉ ${dayPhrase} (bận/mệt — giữ nguyên chuỗi, không tốn khiên, 0 XP)`}">
            ☕
          </button>
        `
        : '';

      const metaSubHtml = mode === 'count'
        ? `<span data-habit-actual-text="${esc(h.id)}" class="font-semibold ${todayCount > 0 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : ''}" title="${h.minCount > 0 ? `Mốc tối thiểu ngày bận: ${h.minCount} ${h.unit || 'lần'}` : ''}">${esc(metaLabel)}</span>`
        : (mode === 'timer'
          ? `<span data-habit-actual-text="${esc(h.id)}" class="font-semibold ${todayMin > 0 ? 'text-[#0F766E] dark:text-[#2DD4BF]' : ''}" title="${h.minMin > 0 ? `Mốc tối thiểu ngày bận: ${h.minMin}p` : ''}">${esc(metaLabel)}</span>`
          : `<span data-habit-actual-text="${esc(h.id)}" class="font-medium ${isDone ? 'text-[#0F766E] dark:text-[#2DD4BF]' : ''}">${isDone ? '✓ Đã xong' : 'Chỉ Tick'}</span>`);

      const toggleTitle = isDone
        ? `Bỏ đánh dấu ${dayPhrase}`
        : (isPartial ? `Đạt mốc tối thiểu ${dayPhrase} · Bấm để đánh dấu hoàn thành đủ` : `Đánh dấu hoàn thành ${dayPhrase}`);
      const toggleIconHtml = isPartial
        ? `<span class="inline-flex items-center justify-center w-4 h-4 rounded-full border border-dashed border-[#14B8A6] dark:border-[#5EEAD4] bg-[#CCFBF1]/70 dark:bg-[#0D3B38] text-[#0F766E] dark:text-[#5EEAD4]"><i data-lucide="check" class="w-2.5 h-2.5"></i></span>`
        : `<i data-lucide="${isDone ? 'check-circle-2' : 'circle'}" class="w-4 h-4 ${isDone ? 'text-[#0F766E] dark:text-[#2DD4BF]' : (isSkipped ? 'text-[#D97706] dark:text-[#FBBF24]' : (isFrozenOnDate ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#94A3B8] dark:text-[#52605D]'))}"></i>`;

      return `
        <div data-habit-card="${esc(h.id)}" data-habit-status="${esc(todayStatus)}" style="border-left: 3px solid ${esc(h.color)};"
             class="group flex flex-col justify-center gap-1 rounded-xl border px-3 py-2 transition ${cardCls} min-w-[215px] max-w-full">
          <div class="flex items-center gap-2">
            <button type="button" data-act="toggle-habit" data-id="${esc(h.id)}"
                    class="shrink-0 transition-transform active:scale-125 cursor-pointer"
                    title="${toggleTitle}">
              ${toggleIconHtml}
            </button>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="text-xs font-bold truncate ${isDone ? 'line-through text-[#52605D] dark:text-[#94A3B8]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'}" title="${esc(h.title)}">${esc(h.title)}</span>
                ${h.tag && mode === 'timer' ? `<span class="rounded bg-[#E6F0EC] dark:bg-[#0D3B38] text-[#0F766E] dark:text-[#2DD4BF] px-1 py-0.5 text-[9.5px] font-mono font-semibold shrink-0">#${esc(h.tag)}</span>` : ''}
              </div>
              ${item.logToday && item.logToday.checkpointNote ? `
                <div class="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#92400E] dark:text-[#FBBF24]" title="Ghi chú điểm dừng: ${esc(item.logToday.checkpointNote)}">
                  <i data-lucide="pause-circle" class="w-3 h-3 text-[#FBBF24] shrink-0"></i>
                  <span class="truncate italic">${esc(item.logToday.checkpointNote)}</span>
                </div>
              ` : ''}
              <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono text-[#52605D] dark:text-[#94A3B8] tabular-nums">
                ${metaSubHtml}
                ${isPartial ? '<span class="rounded bg-[#CCFBF1] dark:bg-[#0D3B38] text-[#0F766E] dark:text-[#5EEAD4] px-1 py-0.5 text-[9.5px] font-bold" title="Đạt mốc tối thiểu ngày bận (+10 Công khóa, giữ chuỗi)">Tối thiểu ✓</span>' : ''}
                ${isSkipped ? `<span class="rounded bg-[#FEF3C7] dark:bg-[#FBBF24]/20 text-[#92400E] dark:text-[#FBBF24] px-1 py-0.5 text-[9.5px] font-bold" title="Xin nghỉ ${dayPhrase}: giữ chuỗi, không tốn khiên, 0 XP">☕ Nghỉ ${isViewingYesterday ? 'hôm qua' : 'hôm nay'}</span>` : ''}
                ${isFrozenOnDate ? '<span class="rounded bg-[#E0F2FE] dark:bg-[#0C4A6E]/60 text-[#0284C7] dark:text-[#38BDF8] px-1 py-0.5 text-[9.5px] font-bold" title="Hôm qua tự động dùng 1 Khiên · Bấm ✓ nếu thực ra bạn đã làm để hoàn lại Khiên!">🛡️ Dùng Khiên</span>' : ''}
                ${streak > 0 ? `<span class="font-bold text-[#B45309] dark:text-[#FBBF24]" title="Chuỗi duy trì liên tiếp (Kỷ lục: ${item.streak.bestStreak} ngày · Tiến độ khiên: ${daysToFreeze}/7)">🔥 ${streak}d</span>` : ''}
                ${freezes > 0 ? `<span class="font-bold text-[#0284C7] dark:text-[#38BDF8]" title="Khiên Hộ Thân tự bảo vệ chuỗi nếu lỡ 1 buổi (${freezes}/2 khiên)">🛡️${freezes > 1 ? `×${freezes}` : ''}</span>` : ''}
                ${h.paused ? '<span class="text-[#92400E] dark:text-[#FBBF24]">Tạm nghỉ</span>' : (isOffDay && !isSkipped && !isFrozenOnDate ? '<span>Nghỉ lịch</span>' : '')}
              </div>
            </div>

            <div class="flex items-center gap-0.5 shrink-0">
              ${rightControlsHtml}
              ${skipBtnHtml}
              <button type="button" data-act="edit-habit" data-id="${esc(h.id)}"
                      class="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] hover:bg-[#E6F0EC] dark:hover:bg-[#0D3B38] transition cursor-pointer"
                      title="Chỉnh sửa thói quen">
                <i data-lucide="pencil" class="w-3 h-3"></i>
              </button>
            </div>
          </div>
          ${mode === 'count' ? `
            <div class="relative h-1 w-full rounded-full bg-[#E6F0EC] dark:bg-[#121817] overflow-hidden">
              <div class="h-full rounded-full transition-all duration-200" style="width: ${countPct}%; background-color: ${esc(h.color || '#10b981')};"></div>
              ${minCountPct > 0 ? `<span class="absolute top-0 bottom-0 w-0.5 bg-[#0F766E]/50 dark:bg-[#F8FAFC]/50" style="left: ${minCountPct}%;" title="Mốc tối thiểu: ${h.minCount} ${esc(h.unit || 'lần')}"></span>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  // --- MAIN RENDER ORCHESTRATOR ---
  function renderApp() {
    const store = window.EdenStore;
    const state = store.getState();
    const weeks = store.weeksInMonth(state.y, state.m);

    // Month Label
    const mlabel = $('#mlabel');
    if (mlabel) mlabel.textContent = `Tháng ${state.m + 1}/${state.y}`;

    // View toggle styles
    $$('[data-v]').forEach(btn => {
      const isActive = btn.dataset.v === state.view;
      btn.className = `rounded-lg px-2.5 py-1 text-xs font-semibold transition flex items-center gap-1 ${isActive ? 'bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 font-bold dark:shadow-none' : 'text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'}`;
    });

    // Render Sub-sections
    renderStreakWidget();
    renderCultivationWidget();
    renderHabitsWidget();
    renderGoalsOverview();
    renderTodayFocus();
    renderMilestonesWidget();
    renderInbox();
    renderBacklog();

    // Render Active View
    const viewContainer = $('#view-container');
    if (viewContainer) {
      viewContainer.innerHTML = state.view === 'kanban' ? renderKanban(weeks) : renderTimeline(weeks);
      if (state.view === 'timeline') {
        setTimeout(initTimelineInteractions, 10);
      }
    }

    // If Stepper modal is open, re-render its content
    const stepperModal = $('#modal-stepper');
    if (stepperModal && !stepperModal.classList.contains('hidden')) {
      renderStepperModal();
    }

    refreshLucideIcons();
  }

  // --- CULTIVATION EMBLEMS & HEADER WIDGET (ĐỘNG PHỦ TU LUYỆN) ---
  const REALM_VISUALS = {
    mist: {
      accent: '#0F766E',
      accentDark: '#2DD4BF',
      glow: 'rgba(45, 212, 191, 0.25)',
      pillCls: 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC] dark:bg-[#1A2422] text-[#0D3B38] dark:text-[#2DD4BF] hover:bg-[#DCEAE4] dark:hover:bg-[#141D1B]',
      barStyle: 'background: linear-gradient(90deg, #0F766E, #2DD4BF);',
      tagCls: 'bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/50 dark:border-[#2DD4BF]/35'
    },
    jade: {
      accent: '#0D9488',
      accentDark: '#5EEAD4',
      glow: 'rgba(45, 212, 191, 0.35)',
      pillCls: 'border-[#2DD4BF]/60 dark:border-[#2DD4BF]/40 bg-[#CCFBF1]/70 dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#5EEAD4] hover:bg-[#CCFBF1] dark:hover:bg-[#0D3B38]/80',
      barStyle: 'background: linear-gradient(90deg, #0D9488, #2DD4BF, #99F6E4);',
      tagCls: 'bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#5EEAD4] border-[#2DD4BF]/60 dark:border-[#2DD4BF]/40'
    },
    gold: {
      accent: '#B45309',
      accentDark: '#FBBF24',
      glow: 'rgba(251, 191, 36, 0.38)',
      pillCls: 'border-[#FBBF24]/60 dark:border-[#FBBF24]/45 bg-[#FEF3C7] dark:bg-[#FBBF24]/15 text-[#92400E] dark:text-[#FBBF24] hover:bg-[#FDE68A]/80 dark:hover:bg-[#FBBF24]/20',
      barStyle: 'background: linear-gradient(90deg, #D97706, #FBBF24, #FDE68A);',
      tagCls: 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#FBBF24]/60 dark:border-[#FBBF24]/40'
    },
    azure: {
      accent: '#0369A1',
      accentDark: '#38BDF8',
      glow: 'rgba(56, 189, 248, 0.38)',
      pillCls: 'border-[#38BDF8]/60 dark:border-[#38BDF8]/40 bg-[#E0F2FE] dark:bg-[#38BDF8]/15 text-[#0C4A6E] dark:text-[#38BDF8] hover:bg-[#BAE6FD]/70 dark:hover:bg-[#38BDF8]/20',
      barStyle: 'background: linear-gradient(90deg, #0284C7, #38BDF8, #7DD3FC);',
      tagCls: 'bg-[#E0F2FE] text-[#0C4A6E] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8] border-[#38BDF8]/60 dark:border-[#38BDF8]/40'
    },
    violet: {
      accent: '#6D28D9',
      accentDark: '#A78BFA',
      glow: 'rgba(167, 139, 250, 0.40)',
      pillCls: 'border-[#A78BFA]/60 dark:border-[#A78BFA]/45 bg-[#EDE9FE] dark:bg-[#A78BFA]/15 text-[#4C1D95] dark:text-[#C4B5FD] hover:bg-[#DDD6FE]/80 dark:hover:bg-[#A78BFA]/20',
      barStyle: 'background: linear-gradient(90deg, #7C3AED, #A78BFA, #2DD4BF);',
      tagCls: 'bg-[#EDE9FE] text-[#4C1D95] dark:bg-[#A78BFA]/15 dark:text-[#C4B5FD] border-[#A78BFA]/60 dark:border-[#A78BFA]/40'
    },
    crimson: {
      accent: '#BE123C',
      accentDark: '#FB7185',
      glow: 'rgba(251, 113, 133, 0.40)',
      pillCls: 'border-[#FB7185]/60 dark:border-[#FB7185]/45 bg-[#FFE4E6] dark:bg-[#FB7185]/15 text-[#881337] dark:text-[#FDA4AF] hover:bg-[#FECDD3]/80 dark:hover:bg-[#FB7185]/20',
      barStyle: 'background: linear-gradient(90deg, #E11D48, #FB7185, #FBBF24);',
      tagCls: 'bg-[#FFE4E6] text-[#881337] dark:bg-[#FB7185]/15 dark:text-[#FDA4AF] border-[#FB7185]/60 dark:border-[#FB7185]/40'
    },
    amber_gold: {
      accent: '#B45309',
      accentDark: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.42)',
      pillCls: 'border-[#F59E0B]/70 dark:border-[#FBBF24]/55 bg-[#FEF3C7] dark:bg-[#F59E0B]/20 text-[#78350F] dark:text-[#FDE68A] hover:bg-[#FDE68A] dark:hover:bg-[#F59E0B]/25',
      barStyle: 'background: linear-gradient(90deg, #B45309, #F59E0B, #FDE68A);',
      tagCls: 'bg-[#FEF3C7] text-[#78350F] dark:bg-[#F59E0B]/20 dark:text-[#FDE68A] border-[#F59E0B]/60 dark:border-[#FBBF24]/45'
    },
    celestial: {
      accent: '#0D3B38',
      accentDark: '#F8FAFC',
      glow: 'rgba(45, 212, 191, 0.42)',
      pillCls: 'border-[#2DD4BF]/70 dark:border-[#FBBF24]/50 bg-[#0D3B38] dark:bg-[#141D1B] text-[#CCFBF1] dark:text-[#F8FAFC] hover:bg-[#134E4A] dark:hover:bg-[#0D3B38]',
      barStyle: 'background: linear-gradient(90deg, #2DD4BF, #FBBF24, #F8FAFC);',
      tagCls: 'bg-[#0D3B38] text-[#CCFBF1] dark:bg-[#0D3B38] dark:text-[#FDE68A] border-[#2DD4BF]/60 dark:border-[#FBBF24]/45'
    },
    immortal: {
      accent: '#0D3B38',
      accentDark: '#FDE68A',
      glow: 'rgba(251, 191, 36, 0.45)',
      pillCls: 'border-[#FBBF24]/80 dark:border-[#2DD4BF]/65 bg-[#0D3B38] dark:bg-[#0D3B38] text-[#FDE68A] dark:text-[#CCFBF1] hover:bg-[#134E4A] dark:hover:bg-[#134E4A]',
      barStyle: 'background: linear-gradient(90deg, #2DD4BF, #FBBF24, #FFFFFF, #2DD4BF);',
      tagCls: 'bg-[#0D3B38] text-[#FDE68A] dark:bg-[#0D3B38] dark:text-[#FDE68A] border-[#FBBF24]/70 dark:border-[#2DD4BF]/50'
    }
  };

  function getRealmPalette(themeKey) {
    return REALM_VISUALS[themeKey] || REALM_VISUALS.mist;
  }

  function renderCultivationEmblemSvg(realmId, themeKey, size = 'sm', animated = false, uid = 'em', ringPct = null) {
    const pal = getRealmPalette(themeKey);
    const isDark = typeof document !== 'undefined' && document.documentElement && document.documentElement.classList.contains('dark');
    const c1 = isDark ? pal.accentDark : pal.accent;
    const c2 = '#2DD4BF';
    const cGold = '#FBBF24';

    if (size === 'sm') {
      let glyph = '';
      switch (realmId) {
        case 'truc_co':
          glyph = `<polygon points="12,3 18.5,6 21,12 18.5,18 12,21 5.5,18 3,12 5.5,6" stroke="${c1}" stroke-width="1.8"/><polygon points="12,7 15.5,12 12,17 8.5,12" fill="${c1}" fill-opacity="0.32" stroke="${c1}" stroke-width="1.3"/>`;
          break;
        case 'kim_dan':
          glyph = `<circle cx="12" cy="12" r="4.5" fill="${c1}" fill-opacity="0.35" stroke="${c1}" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-25 12 12)" stroke="${c1}" stroke-width="1.4"/>`;
          break;
        case 'nguyen_anh':
          glyph = `<path d="M12 4C13.8 7.5 13.8 10 12 12C10.2 10 10.2 7.5 12 4Z" fill="${c1}" fill-opacity="0.35" stroke="${c1}" stroke-width="1.5"/><path d="M12 12C15 8.5 18.2 9 19.5 11.5C17.2 13.8 14.6 13.8 12 12Z" stroke="${c1}" stroke-width="1.4"/><path d="M12 12C9 8.5 5.8 9 4.5 11.5C6.8 13.8 9.4 13.8 12 12Z" stroke="${c1}" stroke-width="1.4"/><circle cx="12" cy="14.5" r="2.6" fill="${c1}" fill-opacity="0.35" stroke="${c1}" stroke-width="1.5"/>`;
          break;
        case 'hoa_than':
          glyph = `<circle cx="12" cy="12" r="8.2" stroke="${c1}" stroke-width="1.5" stroke-dasharray="3 2"/><polygon points="12,5 14.2,9.8 19,12 14.2,14.2 12,19 9.8,14.2 5,12 9.8,9.8" fill="${c1}" fill-opacity="0.32" stroke="${c1}" stroke-width="1.4"/>`;
          break;
        case 'luyen_hu':
        case 'hop_the':
          glyph = `<polygon points="12,3.5 19.5,16.5 4.5,16.5" stroke="${c1}" stroke-width="1.5"/><polygon points="12,20.5 19.5,7.5 4.5,7.5" stroke="${c1}" stroke-width="1.5"/><circle cx="12" cy="12" r="2.3" fill="${c1}"/>`;
          break;
        case 'dai_thua':
        case 'chan_tien':
          glyph = `<path d="M12 3L14.3 8.8L20.5 9.4L15.8 13.4L17.3 19.5L12 16.2L6.7 19.5L8.2 13.4L3.5 9.4L9.7 8.8L12 3Z" fill="${cGold}" fill-opacity="0.35" stroke="${cGold}" stroke-width="1.5"/><circle cx="12" cy="12" r="2.6" fill="${c2}"/>`;
          break;
        default: // luyen_khi
          glyph = `<circle cx="12" cy="12" r="8.2" stroke="${c1}" stroke-width="1.6"/><path d="M12 7C14.3 9.8 15.3 11.8 15.3 13.5a3.3 3.3 0 1 1-6.6 0c0-1.7 1-3.7 3.3-6.5Z" fill="${c1}" fill-opacity="0.3" stroke="${c1}" stroke-width="1.4"/>`;
      }
      if (typeof ringPct === 'number') {
        const clamped = Math.max(0, Math.min(100, ringPct));
        const dash = ((clamped / 100) * 66).toFixed(1);
        return `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10.5" stroke="${c1}" stroke-opacity="0.2" stroke-width="1.8"/><circle cx="12" cy="12" r="10.5" stroke="${c1}" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="${dash} 66" transform="rotate(-90 12 12)"/><g transform="translate(3.8 3.8) scale(0.68)">${glyph}</g></svg>`;
      }
      return `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none">${glyph}</svg>`;
    }

    const gradId = `cg_${uid}_${realmId}`;
    const spinA = animated ? 'realm-halo-spin' : '';
    const spinB = animated ? 'realm-halo-spin-rev' : '';
    const breathe = animated ? 'realm-aura-breathe' : '';
    const sparkle = animated ? 'realm-sparkle' : '';

    let innerSvg = '';
    if (realmId === 'luyen_khi') {
      innerSvg = `
        <circle cx="48" cy="48" r="36" fill="url(#${gradId})" class="${breathe}"/>
        <circle cx="48" cy="48" r="28" stroke="${c1}" stroke-width="1.5" stroke-opacity="0.6"/>
        <circle cx="48" cy="48" r="22" stroke="${c2}" stroke-width="1" stroke-dasharray="4 4" class="${spinA}"/>
        <path d="M48 27C55 36.5 58 43 58 49a10 10 0 1 1-20 0c0-6 3-12.5 10-22Z" fill="${c1}" fill-opacity="0.24" stroke="${c1}" stroke-width="2"/>
        <circle cx="48" cy="50" r="3.5" fill="${c2}"/>
      `;
    } else if (realmId === 'truc_co') {
      innerSvg = `
        <circle cx="48" cy="48" r="38" fill="url(#${gradId})" class="${breathe}"/>
        <polygon points="48,14 72,24 82,48 72,72 48,82 24,72 14,48 24,24" stroke="${c1}" stroke-width="1.8" fill="none"/>
        <circle cx="48" cy="48" r="26" stroke="${c2}" stroke-width="1.2" stroke-dasharray="6 4" class="${spinA}"/>
        <polygon points="48,26 62,48 48,70 34,48" fill="${c1}" fill-opacity="0.28" stroke="${c1}" stroke-width="2"/>
        <circle cx="48" cy="48" r="5" fill="${c2}"/>
      `;
    } else if (realmId === 'kim_dan') {
      innerSvg = `
        <circle cx="48" cy="48" r="40" fill="url(#${gradId})" class="${breathe}"/>
        <g class="${spinA}">
          <ellipse cx="48" cy="48" rx="34" ry="14" transform="rotate(-24 48 48)" stroke="${c1}" stroke-width="1.6"/>
          <circle cx="17" cy="61" r="2.6" fill="${c1}"/>
        </g>
        <g class="${spinB}">
          <ellipse cx="48" cy="48" rx="34" ry="14" transform="rotate(32 48 48)" stroke="${c2}" stroke-width="1.4" stroke-opacity="0.75"/>
        </g>
        <circle cx="48" cy="48" r="15" fill="${c1}" fill-opacity="0.32" stroke="${c1}" stroke-width="2.2"/>
        <circle cx="48" cy="48" r="6.5" fill="${cGold}"/>
      `;
    } else if (realmId === 'nguyen_anh') {
      innerSvg = `
        <circle cx="48" cy="48" r="40" fill="url(#${gradId})" class="${breathe}"/>
        <circle cx="48" cy="48" r="34" stroke="${c1}" stroke-width="1.2" stroke-dasharray="3 4" class="${spinA}"/>
        <path d="M48 20C54 31 54 40 48 47C42 40 42 31 48 20Z" fill="${c1}" fill-opacity="0.28" stroke="${c1}" stroke-width="1.8"/>
        <path d="M48 47C59 35 69 36 74 44C66 52 57 52 48 47Z" fill="${c1}" fill-opacity="0.22" stroke="${c1}" stroke-width="1.8"/>
        <path d="M48 47C37 35 27 36 22 44C30 52 39 52 48 47Z" fill="${c1}" fill-opacity="0.22" stroke="${c1}" stroke-width="1.8"/>
        <path d="M48 48C61 52 67 60 64 68C55 66 50 58 48 48Z" stroke="${c1}" stroke-width="1.6"/>
        <path d="M48 48C35 52 29 60 32 68C41 66 46 58 48 48Z" stroke="${c1}" stroke-width="1.6"/>
        <circle cx="48" cy="52" r="7.5" fill="${c1}" fill-opacity="0.35" stroke="${c2}" stroke-width="2"/>
        <circle cx="24" cy="26" r="2" fill="${c1}" class="${sparkle}"/>
        <circle cx="73" cy="29" r="1.8" fill="${c2}" class="${sparkle}"/>
      `;
    } else if (realmId === 'hoa_than') {
      innerSvg = `
        <circle cx="48" cy="48" r="40" fill="url(#${gradId})" class="${breathe}"/>
        <g class="${spinA}">
          <circle cx="48" cy="48" r="35" stroke="${c1}" stroke-width="1.5" stroke-dasharray="8 4"/>
          <rect x="23" y="23" width="50" height="50" rx="6" transform="rotate(45 48 48)" stroke="${c1}" stroke-width="1.3" stroke-opacity="0.7"/>
        </g>
        <g class="${spinB}">
          <circle cx="48" cy="48" r="24" stroke="${c2}" stroke-width="1.4" stroke-dasharray="4 4"/>
        </g>
        <polygon points="48,25 54,42 71,48 54,54 48,71 42,54 25,48 42,42" fill="${c1}" fill-opacity="0.3" stroke="${c1}" stroke-width="2"/>
        <circle cx="48" cy="48" r="5" fill="${c2}"/>
      `;
    } else if (realmId === 'luyen_hu' || realmId === 'hop_the') {
      innerSvg = `
        <circle cx="48" cy="48" r="41" fill="url(#${gradId})" class="${breathe}"/>
        <g class="${spinA}">
          <circle cx="48" cy="48" r="36" stroke="${c1}" stroke-width="1.6" stroke-dasharray="5 3"/>
          <polygon points="48,14 77,64 19,64" stroke="${c1}" stroke-width="1.7" fill="none"/>
        </g>
        <g class="${spinB}">
          <polygon points="48,82 77,32 19,32" stroke="${cGold}" stroke-width="1.5" fill="none"/>
        </g>
        <circle cx="48" cy="48" r="10" fill="${c1}" fill-opacity="0.35" stroke="${cGold}" stroke-width="2"/>
        <circle cx="48" cy="48" r="4" fill="${cGold}"/>
        <circle cx="19" cy="22" r="2.2" fill="${cGold}" class="${sparkle}"/>
        <circle cx="77" cy="72" r="2.2" fill="${c1}" class="${sparkle}"/>
      `;
    } else {
      // dai_thua & chan_tien
      innerSvg = `
        <circle cx="48" cy="48" r="42" fill="url(#${gradId})" class="${breathe}"/>
        <g class="${spinA}">
          <circle cx="48" cy="48" r="38" stroke="${cGold}" stroke-width="1.6" stroke-dasharray="4 3"/>
          <circle cx="48" cy="10" r="2.5" fill="${cGold}"/>
          <circle cx="48" cy="86" r="2.5" fill="${cGold}"/>
          <circle cx="10" cy="48" r="2.5" fill="${c2}"/>
          <circle cx="86" cy="48" r="2.5" fill="${c2}"/>
        </g>
        <g class="${spinB}">
          <rect x="21" y="21" width="54" height="54" rx="4" transform="rotate(45 48 48)" stroke="${c2}" stroke-width="1.4" stroke-opacity="0.8"/>
        </g>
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
        ${innerSvg}
      </svg>
    `;
  }

  function toggleCultivationPopover(forceState) {
    const popover = $('#cultivation-popover');
    if (!popover) return;
    const next = typeof forceState === 'boolean' ? forceState : popover.classList.contains('hidden');
    if (next) {
      toggleStreakPopover(false);
      renderCultivationWidget();
      popover.classList.remove('hidden');
    } else {
      popover.classList.add('hidden');
    }
    refreshLucideIcons();
  }

  function renderCultivationWidget() {
    const store = window.EdenStore;
    if (!store || typeof store.getCultivationSummary !== 'function') return;

    const btn = $('#btn-cultivation-pill');
    const popover = $('#cultivation-popover');
    const c = store.getCultivationSummary();
    const pal = getRealmPalette(c.realm.theme);

    if (btn) {
      let pillBase = pal.pillCls;
      if (c.isReadyToAscend) {
        pillBase = 'border-[#2DD4BF] dark:border-[#FBBF24] bg-[#CCFBF1] dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#FBBF24] hover:bg-[#99F6E4]/80 dark:hover:bg-[#134E4A] realm-bottleneck-pill';
      } else if (c.isBottleneck) {
        pillBase = 'border-[#FBBF24] dark:border-[#FBBF24]/70 bg-[#FEF3C7] dark:bg-[#0D3B38] text-[#92400E] dark:text-[#FBBF24] realm-bottleneck-pill';
      }
      btn.className = `flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition shadow-sm dark:shadow-none cursor-pointer select-none whitespace-nowrap ${pillBase}`;
      btn.title = c.isReadyToAscend
        ? `Sẵn sàng ${c.ascendActionLabel}! Bấm để thực hiện nghi thức Độ Kiếp / Phi Thăng`
        : (c.isBottleneck && c.nextRealm
          ? `Bình cảnh ${c.realm.name}! Đủ ${c.totalXp} Tu Vi — bấm để xem điều kiện lên ${c.nextRealm.name}`
          : `${c.realm.name} · ${c.subStageLabel} (${c.totalXp.toLocaleString('vi-VN')} Tu Vi) · ${c.monthlyTrial.currentRank.fullName}`);

      let stageChip = `<span class="hidden lg:inline font-mono text-[10.5px] opacity-80 whitespace-nowrap">· ${esc(c.subStageLabel)}</span>`;
      if (c.isReadyToAscend) {
        stageChip = `<span class="font-mono text-[10.5px] font-extrabold text-[#0F766E] dark:text-[#FBBF24] whitespace-nowrap">· ⚡ ${esc(c.ascendShortLabel)}</span>`;
      } else if (c.isBottleneck) {
        stageChip = `<span class="hidden lg:inline font-mono text-[10.5px] font-bold text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap">· Bình cảnh</span>`;
      }

      btn.innerHTML = `
        ${renderCultivationEmblemSvg(c.realm.id, c.realm.theme, 'sm', false, 'pill', c.realmProgressPct)}
        <span class="font-bold tracking-[-0.01em] whitespace-nowrap">${esc(c.realm.shortName)}</span>
        ${stageChip}
      `;
    }

    if (popover) {
      const m = c.monthlyTrial;
      const monthNum = c.activeMonthYM ? c.activeMonthYM.slice(5) : '';
      const boxCls = c.isReadyToAscend
        ? 'border-[#2DD4BF] bg-[#E6F0EC] dark:border-[#FBBF24]/60 dark:bg-[#0D3B38]/80'
        : (c.isBottleneck
          ? 'border-[#FBBF24]/70 bg-[#FFFBEB] dark:border-[#FBBF24]/45 dark:bg-[#FBBF24]/10'
          : 'border-[#DCE5E2] bg-[#F5F6F2] dark:border-[#2A3B38] dark:bg-[#141D1B]');
      const boxTitleCls = c.isReadyToAscend
        ? 'text-[#0D3B38] dark:text-[#FBBF24]'
        : (c.isBottleneck ? 'text-[#92400E] dark:text-[#FBBF24]' : 'text-[#0D3B38] dark:text-[#F8FAFC]');
      const boxHeading = c.nextRealm
        ? (c.isReadyToAscend
          ? `✨ Sẵn sàng ${esc(c.ascendActionLabel)}!`
          : (c.isBottleneck ? `⚡ Bình cảnh · Chờ đột phá ${esc(c.nextRealm.name)}` : `Điều kiện đột phá → ${esc(c.nextRealm.name)}`))
        : '';

      const ascendBtnHtml = c.isReadyToAscend && c.nextRealm ? `
        <button type="button" data-act="ascend-cultivation"
                class="w-full mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#0D3B38] hover:bg-[#134E4A] text-[#FDE68A] dark:bg-gradient-to-r dark:from-[#2DD4BF] dark:to-[#FBBF24] dark:text-[#121817] px-3.5 py-2 text-xs font-extrabold shadow-sm dark:shadow-none transition transform active:scale-95 cursor-pointer">
          <span>${c.nextRealm.id === 'chan_tien' ? '✨' : '⚡'}</span>
          <span>${esc(c.ascendActionLabel)}</span>
        </button>
      ` : '';

      const bottleneckHtml = c.nextRealm ? `
        <div class="rounded-xl border ${boxCls} p-2.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-bold ${boxTitleCls}">
              ${boxHeading}
            </span>
            <span class="font-mono text-[10px] font-semibold text-[#52605D] dark:text-[#94A3B8]">
              ${c.breakthroughChecks.filter(ch => ch.met).length}/${c.breakthroughChecks.length}
            </span>
          </div>
          <div class="space-y-1">
            ${c.breakthroughChecks.map(ch => `
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="flex items-center gap-1.5 min-w-0 ${ch.met ? 'text-[#0F766E] dark:text-[#2DD4BF] font-medium' : 'text-[#52605D] dark:text-[#94A3B8]'}">
                  <span class="font-mono font-bold shrink-0">${ch.met ? '✓' : '○'}</span>
                  <span class="truncate">${esc(ch.label)}</span>
                </span>
                <span class="font-mono text-[10.5px] font-semibold tabular-nums shrink-0 ${ch.met ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#0D3B38] dark:text-[#F8FAFC]'}">${esc(ch.progressText)}</span>
              </div>
            `).join('')}
          </div>
          ${ascendBtnHtml}
        </div>
      ` : `
        <div class="rounded-xl border border-[#2DD4BF]/50 bg-[#E6F0EC] dark:border-[#2DD4BF]/35 dark:bg-[#0D3B38]/60 p-2.5 text-[11px] font-semibold text-[#0D3B38] dark:text-[#2DD4BF] text-center">
          ✨ Đã vượt toàn bộ Cửu Trọng Thiên · Tự tại Tu Đạo Vườn Eden
        </div>
      `;

      const pastBadgesHtml = m.history.length > 0 ? `
        <div class="flex flex-wrap gap-1 pt-1">
          ${m.history.slice(0, 4).map(h => {
            const hPal = getRealmPalette(h.rank.theme);
            return `<span class="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${hPal.tagCls}" title="Tháng ${esc(h.ym.slice(5))}/${esc(h.ym.slice(0, 4))}: ${h.xp.toLocaleString('vi-VN')} Công huân">${esc(h.rank.name)} T${esc(h.ym.slice(5))}</span>`;
          }).join('')}
        </div>
      ` : '';

      popover.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#E6F0EC]/70 dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38]">
            ${renderCultivationEmblemSvg(c.realm.id, c.realm.theme, 'lg', true, 'popover')}
          </div>
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-sm font-extrabold tracking-[-0.02em] text-[#0D3B38] dark:text-[#F8FAFC]">${esc(c.realm.name)}</span>
              <span class="rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] ${pal.tagCls}">${esc(c.subStageLabel)}</span>
            </div>
            <p class="text-[11px] text-[#52605D] dark:text-[#94A3B8] leading-snug">${esc(c.realm.tagline)}</p>
            <div class="flex items-center gap-2 pt-0.5 text-[11px] font-mono tabular-nums">
              <span class="font-bold text-[#0D3B38] dark:text-[#2DD4BF]">${c.totalXp.toLocaleString('vi-VN')} Tu Vi</span>
              <span class="text-[#94A3B8] dark:text-[#52605D]">•</span>
              <span class="text-[#0F766E] dark:text-[#5EEAD4] font-semibold">Hôm nay +${c.todayXp}</span>
            </div>
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[#52605D] dark:text-[#94A3B8]">Linh khí cảnh giới</span>
            <span class="font-mono font-bold tabular-nums text-[#0D3B38] dark:text-[#F8FAFC]">${c.xpProgressText}</span>
          </div>
          <div class="h-2 w-full rounded-full bg-[#E6F0EC] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] overflow-hidden">
            <div class="h-full rounded-full transition-all duration-300 realm-shimmer-wrap" style="width: ${c.realmProgressPct}%; ${pal.barStyle}"></div>
          </div>
        </div>

        ${bottleneckHtml}

        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/80 dark:bg-[#141D1B] p-2.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-[0.04em] text-[#52605D] dark:text-[#94A3B8]">Thí luyện T${esc(monthNum)}</span>
            <span class="rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${getRealmPalette(m.currentRank.theme).tagCls}">${esc(m.currentRank.fullName)}</span>
          </div>
          <div class="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#52605D] dark:text-[#94A3B8]">
            <span>Công huân: <b class="text-[#0D3B38] dark:text-[#F8FAFC]">${m.monthlyXp.toLocaleString('vi-VN')}</b></span>
            <span>${m.nextRank ? `Mốc ${esc(m.nextRank.name)}: ${m.nextRank.minXp.toLocaleString('vi-VN')}` : 'Đỉnh cao Tháng ✓'}</span>
          </div>
          <div class="h-1.5 w-full rounded-full bg-[#E6F0EC] dark:bg-[#121817] overflow-hidden">
            <div class="h-full rounded-full transition-all duration-300" style="width: ${m.progressPct}%; ${getRealmPalette(m.currentRank.theme).barStyle}"></div>
          </div>
          ${pastBadgesHtml}
        </div>

        <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-[#DCE5E2] dark:border-[#2A3B38] text-[11px] text-[#52605D] dark:text-[#94A3B8]">
          <span title="Timer mục tiêu/thói quen +2/p · Timer tự do +1/p · Task Easy/Med/Hard +15/+35/+70 · Công khóa +20/ngày · Về đích MT +275..500">
            Streak ×${c.streakMultiplier.toFixed(1)} · MT ${c.stats.completedGoals} · HARD ${c.stats.hardTasks}${c.habitXpTotal > 0 ? ` · CK +${c.habitXpTotal}` : ''}
          </span>
          <button type="button" data-act="toggle-cultivation-quiet" class="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] hover:border-[#2DD4BF] px-2 py-1 text-[10.5px] font-semibold text-[#0D3B38] dark:text-[#F8FAFC] transition cursor-pointer shrink-0">
            <span>${c.quietMode ? 'Đang: Tĩnh' : 'Popup: Bật'}</span>
          </button>
        </div>
      `;
    }
  }

  // --- HEADER STREAK WIDGET (PILL + POPOVER) ---
  function toggleStreakPopover(forceState) {
    const popover = $('#streak-popover');
    if (!popover) return;
    const next = typeof forceState === 'boolean' ? forceState : popover.classList.contains('hidden');
    if (next) {
      const cultPop = $('#cultivation-popover');
      if (cultPop) cultPop.classList.add('hidden');
      renderStreakWidget();
      popover.classList.remove('hidden');
    } else {
      popover.classList.add('hidden');
    }
    refreshLucideIcons();
  }

  function renderStreakWidget() {
    const store = window.EdenStore;
    if (!store || typeof store.calculateStreakSummary !== 'function') return;

    const btn = $('#btn-streak-pill');
    const popover = $('#streak-popover');
    const s = store.calculateStreakSummary();

    if (btn) {
      const statusMap = {
        active: {
          cls: 'border-[#0D3B38] bg-[#0D3B38] text-white hover:bg-[#134E4A] dark:bg-[#0D3B38] dark:border-[#2DD4BF]/45 dark:text-[#2DD4BF] dark:hover:bg-[#0D3B38]/80',
          icon: 'flame',
          iconCls: 'text-[#FBBF24] fill-[#FBBF24]',
          sub: `<span class="hidden 2xl:inline text-[11px] font-medium opacity-90">ngày</span>`,
          title: `Chuỗi ${s.currentStreak} ngày (Đã giữ hôm nay: ${s.todayMin}/${s.dailyGoalMin}p) · Kỷ lục: ${s.bestStreak} ngày`
        },
        rest_today: {
          cls: 'border-[#2DD4BF]/60 bg-[#E6F0EC] text-[#0D3B38] hover:bg-[#DCEAE4] dark:bg-[#0D3B38]/70 dark:border-[#2DD4BF]/35 dark:text-[#2DD4BF] dark:hover:bg-[#0D3B38]',
          icon: 'coffee',
          iconCls: 'text-[#0D3B38] dark:text-[#2DD4BF]',
          sub: `<span class="hidden 2xl:inline text-[11px] font-medium opacity-85">Nghỉ</span>`,
          title: `Hôm nay là ngày nghỉ cố định · Chuỗi ${s.currentStreak} ngày được bảo toàn`
        },
        at_risk: {
          cls: 'border-dashed border-[#FBBF24] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A] dark:border-[#FBBF24]/60 dark:bg-[#FBBF24]/10 dark:text-[#FBBF24] dark:hover:bg-[#FBBF24]/15',
          icon: 'flame',
          iconCls: 'text-[#FBBF24] fill-[#FBBF24] animate-pulse',
          sub: `<span class="hidden 2xl:inline font-mono text-[10px] font-semibold text-[#92400E] dark:text-[#FBBF24]">· thiếu ${s.remainingMinToday}p</span>`,
          title: `Sắp hết ngày! Học thêm ${s.remainingMinToday} phút hôm nay để giữ chuỗi ${s.currentStreak} ngày`
        },
        pending: {
          cls: 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC] dark:bg-[#1A2422] text-[#0D3B38] dark:text-[#94A3B8] hover:bg-[#DCEAE4] dark:hover:bg-[#141D1B]',
          icon: 'flame',
          iconCls: 'text-[#52605D] dark:text-[#52605D]',
          sub: `<span class="hidden 2xl:inline font-mono text-[10px] text-[#52605D] dark:text-[#94A3B8]">· ${s.todayMin}/${s.dailyGoalMin}p</span>`,
          title: `Học thêm ${s.remainingMinToday} phút hôm nay (${s.todayMin}/${s.dailyGoalMin}p) để nối dài chuỗi lên ${s.currentStreak + 1} ngày`
        },
        start: {
          cls: 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC] dark:bg-[#1A2422] text-[#52605D] dark:text-[#94A3B8] hover:bg-[#DCEAE4] dark:hover:bg-[#141D1B]',
          icon: 'flame',
          iconCls: 'text-[#94A3B8] dark:text-[#52605D]',
          sub: `<span class="hidden 2xl:inline font-mono text-[10px] text-[#52605D] dark:text-[#52605D]">· ${s.todayMin}/${s.dailyGoalMin}p</span>`,
          title: `Bắt đầu chuỗi mới hôm nay! Mục tiêu: ${s.dailyGoalMin}p (Hiện có: ${s.todayMin}p)${s.bestStreak > 0 ? ` · Kỷ lục: ${s.bestStreak} ngày` : ''}`
        }
      };

      const cfg = statusMap[s.status] || statusMap.pending;
      btn.className = `flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition shadow-sm dark:shadow-none cursor-pointer select-none ${cfg.cls}`;
      btn.title = cfg.title;
      btn.innerHTML = `
        <i data-lucide="${cfg.icon}" class="w-3.5 h-3.5 ${cfg.iconCls} shrink-0"></i>
        <span class="font-mono font-bold tabular-nums">${s.currentStreak}</span>
        ${cfg.sub}
      `;
    }

    if (popover) {
      let statusDesc = `Học thêm <b class="text-[#0D3B38] dark:text-[#F8FAFC] font-mono">${s.remainingMinToday}p</b> hôm nay để giữ chuỗi`;
      if (s.keptToday) {
        statusDesc = `<span class="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">Đã hoàn thành mục tiêu hôm nay</span>`;
      } else if (s.isTodayRest) {
        statusDesc = `<span class="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">Ngày nghỉ cố định · Chuỗi an toàn</span>`;
      } else if (s.currentStreak === 0) {
        statusDesc = `Cần <b class="text-[#0D3B38] dark:text-[#F8FAFC] font-mono">${s.remainingMinToday}p</b> hôm nay để khởi tạo chuỗi mới`;
      }

      const barColor = s.keptToday ? 'bg-[#2DD4BF]' : 'bg-[#FBBF24]';
      const goalPresets = [1, 15, 25, 45, 60];
      const dayButtons = [
        { dow: 1, label: 'T2' },
        { dow: 2, label: 'T3' },
        { dow: 3, label: 'T4' },
        { dow: 4, label: 'T5' },
        { dow: 5, label: 'T6' },
        { dow: 6, label: 'T7' },
        { dow: 0, label: 'CN' }
      ];

      const weekStripHtml = s.weekDays.map(day => {
        let dotHtml = '';
        let dotCls = '';
        const dayGoal = day.goalMin || s.dailyGoalMin;
        let statusHint = `${day.minutes} phút`;
        if (day.status === 'kept') {
          dotCls = 'bg-[#E6F0EC] border border-[#2DD4BF] text-[#0D3B38] dark:bg-[#0D3B38] dark:border-[#2DD4BF]/50 dark:text-[#2DD4BF]';
          dotHtml = `<i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>`;
          statusHint = `Đạt mục tiêu (${day.minutes}/${dayGoal}p)`;
        } else if (day.status === 'frozen') {
          dotCls = 'bg-[#E6F0EC] border border-[#0D3B38]/35 text-[#0D3B38] dark:bg-[#0D3B38]/60 dark:border-[#2DD4BF]/35 dark:text-[#2DD4BF]';
          dotHtml = `<i data-lucide="shield" class="w-3 h-3"></i>`;
          statusHint = 'Đã dùng Khiên bảo vệ chuỗi';
        } else if (day.status === 'rest' || day.status === 'future_rest') {
          dotCls = 'bg-[#E2E8F0] border border-[#CBD5E1] text-[#52605D] dark:bg-[#141D1B] dark:border-[#2A3B38] dark:text-[#94A3B8]';
          dotHtml = `<i data-lucide="coffee" class="w-3 h-3"></i>`;
          statusHint = 'Ngày nghỉ cố định';
        } else if (day.status === 'partial') {
          dotCls = 'bg-[#FEF3C7] border border-dashed border-[#FBBF24] text-[#92400E] dark:bg-[#FBBF24]/15 dark:border-[#FBBF24]/50 dark:text-[#FBBF24] font-mono font-bold text-[10px]';
          dotHtml = `${day.minutes}`;
          statusHint = `Đã học ${day.minutes}/${dayGoal}p`;
        } else if (day.status === 'pending' || day.status === 'future') {
          dotCls = 'border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] text-[#94A3B8] dark:text-[#52605D]';
          dotHtml = '';
          statusHint = day.isToday ? 'Hôm nay chưa bấm giờ' : 'Sắp tới';
        } else {
          dotCls = 'bg-[#E2E8F0] dark:bg-[#141D1B] text-[#94A3B8] dark:text-[#52605D]';
          dotHtml = '·';
          statusHint = 'Chưa đạt mục tiêu';
        }

        return `
          <div class="flex flex-col items-center gap-1" title="${day.label} (${day.dateIso}): ${statusHint}">
            <span class="text-[10px] font-mono ${day.isToday ? 'font-bold text-[#0D3B38] dark:text-[#2DD4BF]' : 'text-[#52605D] dark:text-[#94A3B8]'}">${day.label}</span>
            <div class="w-7 h-7 rounded-full flex items-center justify-center transition ${dotCls} ${day.isToday ? 'ring-2 ring-[#2DD4BF]/50 dark:ring-[#2DD4BF]/35 ring-offset-1 ring-offset-[#FFFFFF] dark:ring-offset-[#1A2422]' : ''}">
              ${dotHtml}
            </div>
          </div>
        `;
      }).join('');

      popover.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${s.keptToday ? 'bg-[#0D3B38] text-[#FBBF24] dark:bg-[#0D3B38] dark:text-[#FBBF24]' : 'bg-[#E6F0EC] dark:bg-[#141D1B] text-[#52605D] dark:text-[#52605D]'}">
              <i data-lucide="${s.isTodayRest && !s.keptToday ? 'coffee' : 'flame'}" class="w-5 h-5 ${s.keptToday ? 'fill-[#FBBF24]' : ''}"></i>
            </div>
            <div class="min-w-0">
              <div class="flex items-baseline gap-1.5">
                <span class="text-xl font-extrabold text-[#0D3B38] dark:text-[#F8FAFC] font-mono tabular-nums">${s.currentStreak}</span>
                <span class="text-xs font-semibold text-[#52605D] dark:text-[#94A3B8]">ngày liên tiếp</span>
              </div>
              <p class="text-[11px] text-[#52605D] dark:text-[#94A3B8] truncate">${statusDesc}</p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <span class="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EC] dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] px-2 py-1 text-[11px] font-mono font-semibold text-[#0D3B38] dark:text-[#F8FAFC]" title="Kỷ lục chuỗi dài nhất">
              <i data-lucide="trophy" class="w-3 h-3 text-[#FBBF24]"></i>
              ${s.bestStreak}
            </span>
            <span class="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EC] dark:bg-[#0D3B38] border border-[#2DD4BF]/50 dark:border-[#2A3B38] px-2 py-1 text-[11px] font-mono font-semibold text-[#0D3B38] dark:text-[#2DD4BF]" title="Khiên giữ chuỗi (Tự dùng khi lỡ 1 ngày · Nhận +1 mỗi 7 ngày học liên tiếp, tối đa ${s.maxFreezes})">
              <i data-lucide="shield" class="w-3 h-3 text-[#0F766E] dark:text-current"></i>
              ${s.freezesAvailable}/${s.maxFreezes}
            </span>
          </div>
        </div>

        <div class="space-y-1.5 rounded-xl bg-[#E6F0EC]/75 dark:bg-[#141D1B] border border-[#DCE5E2] dark:border-[#2A3B38] p-2.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-medium text-[#52605D] dark:text-[#94A3B8]">Tiến độ hôm nay</span>
            <span class="font-mono font-bold tabular-nums text-[#0D3B38] dark:text-[#F8FAFC]">${s.todayMin} / ${s.dailyGoalMin}p</span>
          </div>
          <div class="h-1.5 w-full rounded-full bg-[#FFFFFF] dark:bg-[#121817] overflow-hidden">
            <div class="h-full rounded-full ${barColor} transition-all duration-300" style="width: ${s.todayProgressPct}%"></div>
          </div>
        </div>

        ${(() => {
          if (typeof store.computeTop3StreakSummary !== 'function') return '';
          const w = store.computeTop3StreakSummary();
          return `
            <div class="flex items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/35 dark:border-[#FBBF24]/25 bg-[#FEF3C7]/45 dark:bg-[#FBBF24]/10 px-2.5 py-2 text-[11px]">
              <span class="font-semibold text-[#92400E] dark:text-[#FBBF24]">🏆 Top 3 Toàn Thắng (3/3)</span>
              <span class="font-mono font-bold text-[#0D3B38] dark:text-[#F8FAFC]">${w.perfectDaysTotal} ngày · Chuỗi ${w.currentWinStreak}d</span>
            </div>
          `;
        })()}

        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">Tuần này</span>
            <span class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">${s.freezesAvailable >= s.maxFreezes ? 'Khiên đã đầy (2/2)' : `Còn ${s.daysToNextFreeze} ngày nữa +1 Khiên`}</span>
          </div>
          <div class="grid grid-cols-7 gap-1">
            ${weekStripHtml}
          </div>
        </div>

        <div class="pt-2.5 border-t border-[#DCE5E2] dark:border-[#2A3B38] space-y-2.5">
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[11px] font-medium text-[#52605D] dark:text-[#94A3B8]">Ngưỡng tối thiểu / ngày</span>
              <span class="text-[10px] text-[#52605D]/80 dark:text-[#52605D]">Tính từ hôm nay</span>
            </div>
            <div class="grid grid-cols-5 gap-1">
              ${goalPresets.map(m => {
                const active = s.dailyGoalMin === m;
                return `<button type="button" data-act="set-streak-goal" data-val="${m}" class="rounded-lg py-1 text-[11px] font-mono font-semibold transition border ${active ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] font-bold shadow-sm dark:shadow-none' : 'bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#0D3B38] dark:hover:border-[#2DD4BF]/50'}">${m}p</button>`;
              }).join('')}
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[11px] font-medium text-[#52605D] dark:text-[#94A3B8]">Ngày nghỉ cố định (không mất chuỗi)</span>
            </div>
            <div class="grid grid-cols-7 gap-1">
              ${dayButtons.map(d => {
                const isRest = s.restDays.includes(d.dow);
                return `<button type="button" data-act="toggle-streak-rest" data-val="${d.dow}" class="rounded-lg py-1 text-[10px] font-mono font-semibold transition border ${isRest ? 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF] dark:border-[#2DD4BF]/50 font-bold' : 'bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#0D3B38]/40 dark:hover:border-[#2DD4BF]/40'}">${d.label}</button>`;
              }).join('')}
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[11px] font-medium text-[#52605D] dark:text-[#94A3B8]">Giờ sang ngày mới (Thức khuya)</span>
              <span class="text-[10px] font-mono text-[#0F766E] dark:text-[#2DD4BF]">${String(s.dayCutoffHour || 0).padStart(2, '0')}:00</span>
            </div>
            <div class="grid grid-cols-5 gap-1">
              ${[0, 1, 2, 3, 4].map(hr => {
                const active = (s.dayCutoffHour || 0) === hr;
                return `<button type="button" data-act="set-day-cutoff" data-val="${hr}" class="rounded-lg py-1 text-[10.5px] font-mono font-semibold transition border ${active ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] font-bold' : 'bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#0D3B38]/40 dark:hover:border-[#2DD4BF]/40'}">${String(hr).padStart(2, '0')}h</button>`;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }
  }

  const EdenUI = {
    priorityBadgeHtml,
    renderApp,
    renderStreakWidget,
    toggleStreakPopover,
    renderCultivationWidget,
    toggleCultivationPopover,
    renderCultivationEmblemSvg,
    getRealmPalette,
    renderTaskCard,
    patchTaskCardActualMin,
    patchTaskCardStatus,
    renderHabitsWidget,
    patchHabitCardActualMin,
    toggleHabitsShowAll,
    getHabitsViewDateStr,
    toggleHabitsDayMode,
    toggleHabitsCutoffBar,
    renderTodayFocus,
    renderTop3PickerModal: function renderTop3PickerModal(searchTerm = '') {
      const store = window.EdenStore;
      const listEl = $('#top3-picker-list');
      const slotLabelEl = $('#top3-picker-slot-label');
      if (!listEl || !store || typeof store.getTodayTop3 !== 'function') return;

      const top3 = store.getTodayTop3();
      if (slotLabelEl) {
        slotLabelEl.textContent = top3.isFull
          ? 'Đã đủ 3/3 việc cốt lõi · Chọn 1 việc để thay thế'
          : `Còn ${top3.remainingSlots} ô trống · Chọn đúng 3 việc để thắng ngày hôm nay`;
      }

      const todayIso = store.iso(new Date());
      const top3Set = new Set(top3.ids || []);
      const q = String(searchTerm || '').trim().toLowerCase();
      const allTasks = (store.getState().tasks || []).filter(t => t && t.s !== 'done' && !top3Set.has(t.id));
      const matched = q ? allTasks.filter(t => String(t.title || '').toLowerCase().includes(q) || (t.tag && String(t.tag).toLowerCase().includes(q))) : allTasks;

      const todayGroup = matched.filter(t => t.d === todayIso);
      const overdueGroup = matched.filter(t => t.d && t.d < todayIso);
      const backlogGroup = matched.filter(t => !t.d);
      const futureGroup = matched.filter(t => t.d && t.d > todayIso);

      const renderGroup = (label, items) => {
        if (!items.length) return '';
        return `
          <div class="space-y-1.5">
            <div class="text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8] px-0.5">${label} (${items.length})</div>
            ${items.slice(0, 20).map(t => {
              const g = store.getGoal(t.g);
              const color = store.getTaskColor(t);
              return `
                <div class="flex items-center justify-between gap-2 rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/75 dark:bg-[#141D1B] hover:border-[#2DD4BF] px-3 py-2 text-xs transition" style="border-left: 3.5px solid ${color};">
                  <div class="min-w-0 flex-1">
                    <p class="font-semibold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(t.title)}</p>
                    <div class="flex items-center gap-1.5 flex-wrap text-[10px] text-[#52605D] dark:text-[#94A3B8] mt-0.5">
                      ${g ? `<span>${esc(g.name)}</span><span>•</span>` : ''}
                      ${priorityBadgeHtml(t.priority)}
                      <span class="font-mono">⏱ ${t.min || 45}′</span>
                      ${t.d ? `<span class="font-mono">${t.d === todayIso ? 'Hôm nay' : t.d.slice(5)}</span>` : '<span>Backlog</span>'}
                    </div>
                  </div>
                  <button type="button" data-act="pick-top3-task" data-id="${t.id}" class="rounded-lg bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-2.5 py-1 text-[11px] font-bold shrink-0 transition">
                    📌 Ghim
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `;
      };

      const htmlParts = [
        renderGroup('Đã xếp hôm nay', todayGroup),
        renderGroup('Việc cũ chưa xong', overdueGroup),
        renderGroup('Kho chưa lên lịch (Backlog)', backlogGroup),
        renderGroup('Ngày khác trong kế hoạch', futureGroup)
      ].filter(Boolean);

      listEl.innerHTML = htmlParts.length > 0
        ? htmlParts.join('<div class="pt-1"></div>')
        : `<p class="text-center text-xs text-[#52605D] dark:text-[#94A3B8] py-6">Không tìm thấy việc phù hợp — hãy nhập tên việc mới ở ô trên để ghim ngay!</p>`;
      refreshLucideIcons();
    },
    renderTop3SwapModal: function renderTop3SwapModal(candidateTaskId) {
      const store = window.EdenStore;
      const candBox = $('#top3-swap-candidate');
      const listEl = $('#top3-swap-list');
      if (!store || !candBox || !listEl) return;
      const cand = store.getTask(candidateTaskId);
      const top3 = store.getTodayTop3();
      if (!cand) return;

      candBox.innerHTML = `
        <div class="text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#0F766E] dark:text-[#2DD4BF] mb-1">Việc mới muốn đưa vào Top 3:</div>
        <div class="font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(cand.title)}</div>
      `;

      listEl.innerHTML = top3.tasks.map((t, idx) => `
        <button type="button" data-act="confirm-top3-swap" data-candidate-id="${cand.id}" data-replace-id="${t.id}"
                class="w-full text-left flex items-center justify-between gap-2 rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] hover:border-[#F59E0B] dark:hover:border-[#FBBF24] px-3 py-2.5 text-xs transition">
          <div class="flex items-center gap-2 min-w-0 flex-1">
            <span class="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] font-mono text-[10px] font-bold shrink-0">#${idx + 1}</span>
            <span class="font-semibold text-[#0D3B38] dark:text-[#F8FAFC] truncate ${t.s === 'done' ? 'line-through opacity-70' : ''}">${esc(t.title)}</span>
          </div>
          <span class="rounded-lg bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/20 dark:text-[#FBBF24] px-2 py-0.5 text-[10.5px] font-bold shrink-0">Thay thế ô này</span>
        </button>
      `).join('');
      refreshLucideIcons();
    },
    renderMilestonesWidget,
    renderGoalsOverview,
    renderInbox,
    renderBacklog,
    renderStepperModal,
    setStepperViewMode,
    getStepperViewMode,
    renderTimeline,
    renderKanban,
    openModal,
    closeModal,
    showToast,
    refreshLucideIcons,
    initTimelineInteractions,
    computeTaskOverlaps,
    toggleInbox,
    expandInbox,
    toggleBacklog,
    getCurrentFocusTask,
    esc,
    fmt
  };

  // Live auto-refresh of Current Focus, Streak Badge, Habits Cutoff Rollover and Timeline Now Indicator every 60 seconds
  if (typeof window !== 'undefined' && typeof window.document !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    setInterval(() => {
      const store = window.EdenStore;
      if (store && typeof store.getEffectiveIsoDate === 'function') {
        const curEff = store.getEffectiveIsoDate(new Date());
        if (lastRenderedEffectiveHabitDate && curEff !== lastRenderedEffectiveHabitDate) {
          habitsDayOffset = 0;
          renderHabitsWidget();
          if (typeof renderCultivationWidget === 'function') renderCultivationWidget();
        }
      }
      renderTodayFocus();
      renderStreakWidget();
      refreshLucideIcons();
      const now = new Date();
      const curMinutes = now.getHours() * 60 + now.getMinutes();
      const indicator = document.querySelector('.cal-now-indicator');
      if (indicator) {
        indicator.style.top = `${curMinutes}px`;
      }
    }, 60000);
  }

  if (typeof window !== 'undefined') {
    window.EdenUI = EdenUI;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = EdenUI;
  }
})();
