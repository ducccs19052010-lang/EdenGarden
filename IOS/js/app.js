/**
 * Eden Garden – Application Orchestration & Event Controller
 * Standard: Linear, Raycast, Notion (Modular Clean Architecture)
 */

(function () {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => document.querySelectorAll(selector);

  let editingTaskId = null;
  let convertingInboxId = null;
  let editingGoalId = null;
  let editingPhaseId = null;
  let confirmCallback = null;
  let modalTargetYM = '';
  let archiveFilterYM = 'all';
  let archiveSearchQuery = '';
  let archiveSelectedGoalId = null;
  let ritualSessionTaskId = null;
  let ritualCheckedIds = new Set();
  let ritualEditorBucketKey = 'default';
  let ritualEditingItemId = null;
  let ritualReturnToChecklist = false;
  let ritualCountdownTimer = null;
  let ritualPhase = 'idle'; // 'idle' | 'prep' | 'launch'
  let ritualTotalSec = 30;
  let ritualRemainingSec = 30;
  let ritualLaunchRemainingSec = 3;

  // Safely import Electron IPC
  let ipcRenderer = null;
  try {
    if (typeof window !== 'undefined' && window.require) {
      ipcRenderer = window.require('electron').ipcRenderer;
    }
  } catch (e) {}

  // --- THEME CONTROLLER ---
  let lastSentTitlebarKey = null;
  function getThemeConfig() {
    const store = window.EdenStore;
    if (store && typeof store.getEffectiveThemeConfig === 'function') {
      return store.getEffectiveThemeConfig();
    }
    const s = store ? store.getState() : {};
    return {
      theme: s.theme === 'light' ? 'light' : 'dark',
      themePreset: s.themePreset || 'eden',
      storedPreset: s.themePreset || 'eden',
      seasonalEffects: s.seasonalEffects !== false,
      autoSeasonalTheme: s.autoSeasonalTheme === true
    };
  }

  function initTheme() {
    const cfg = getThemeConfig();
    const isDark = cfg.theme === 'dark';
    const themeStr = isDark ? 'dark' : 'light';

    let applied = null;
    if (typeof window !== 'undefined' && window.EdenThemes && typeof window.EdenThemes.applyThemeToDocument === 'function') {
      applied = window.EdenThemes.applyThemeToDocument(themeStr, cfg.themePreset, cfg.seasonalEffects, document);
    } else if (document && document.documentElement && document.documentElement.classList) {
      if (isDark) document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
    }

    const iconSpan = $('#theme-icon');
    if (iconSpan) {
      iconSpan.innerHTML = isDark
        ? '<i data-lucide="moon" class="w-4 h-4 text-[#2DD4BF]"></i>'
        : '<i data-lucide="sun" class="w-4 h-4 text-[#0D3B38]"></i>';
      window.EdenUI.refreshLucideIcons();
    }

    const presetDot = $('#theme-preset-dot');
    if (presetDot && presetDot.style && applied && applied.tokens) {
      presetDot.style.backgroundColor = applied.tokens.accent;
    }

    const isRichSeasonal = Boolean(applied && applied.preset && (applied.preset.category === 'season' || applied.preset.category === 'festival'));
    const presetEmojiEl = $('#theme-preset-emoji');
    if (presetEmojiEl && presetEmojiEl.classList) {
      if (isRichSeasonal) {
        presetEmojiEl.textContent = applied.preset.emoji;
        presetEmojiEl.classList.remove('hidden');
      } else {
        presetEmojiEl.textContent = '';
        presetEmojiEl.classList.add('hidden');
      }
    }
    const titlebarChip = $('#titlebar-season-chip');
    if (titlebarChip && titlebarChip.classList) {
      if (isRichSeasonal) {
        titlebarChip.textContent = `${applied.preset.emoji} ${applied.preset.name}`;
        titlebarChip.classList.remove('hidden');
        titlebarChip.classList.add('inline-flex');
      } else {
        titlebarChip.textContent = '';
        titlebarChip.classList.add('hidden');
        titlebarChip.classList.remove('inline-flex');
      }
    }

    const ipcKey = `${themeStr}:${cfg.themePreset}:${cfg.seasonalEffects ? 1 : 0}`;
    if (ipcRenderer && lastSentTitlebarKey !== ipcKey) {
      lastSentTitlebarKey = ipcKey;
      try {
        ipcRenderer.send('set-titlebar-theme', themeStr, {
          theme: themeStr,
          themePreset: cfg.themePreset,
          seasonalEffects: cfg.seasonalEffects
        });
      } catch (e) {}
    }

    const studioModal = $('#modal-theme-studio');
    if (studioModal && studioModal.classList && !studioModal.classList.contains('hidden')) {
      renderThemeStudioModal();
    }

    const metaTheme = $('#meta-theme-color');
    if (metaTheme && typeof metaTheme.setAttribute === 'function') {
      const barHex = (applied && applied.tokens && applied.tokens.bg)
        ? applied.tokens.bg
        : (isDark ? '#121817' : '#F5F6F2');
      metaTheme.setAttribute('content', barHex);
    }
  }

  function toggleTheme() {
    const store = window.EdenStore;
    const newTheme = store.toggleTheme();
    initTheme();
    window.EdenUI.showToast(`Đã chuyển sang giao diện ${newTheme === 'dark' ? 'Tối' : 'Sáng'}`);
  }

  function renderThemeStudioModal() {
    const container = $('#theme-studio-sections');
    if (!container || typeof window === 'undefined' || !window.EdenThemes) return;

    const cfg = getThemeConfig();
    const isDark = cfg.theme === 'dark';
    const activePreset = window.EdenThemes.getPreset(cfg.themePreset);

    const activeBadge = $('#theme-studio-active-badge');
    if (activeBadge && activePreset) {
      activeBadge.textContent = `${activePreset.emoji} ${activePreset.name}`;
    }

    const lightBtn = $('#theme-mode-btn-light');
    const darkBtn = $('#theme-mode-btn-dark');
    if (lightBtn && darkBtn) {
      const onCls = 'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] shadow-sm dark:shadow-none';
      const offCls = 'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC]';
      lightBtn.className = isDark ? offCls : onCls;
      darkBtn.className = isDark ? onCls : offCls;
    }

    const autoBadge = $('#badge-auto-seasonal');
    if (autoBadge) {
      const todayDetected = window.EdenThemes.getPreset(window.EdenThemes.detectSeasonalThemePreset(new Date()));
      autoBadge.textContent = cfg.autoSeasonalTheme ? `Bật (${todayDetected.emoji})` : 'Tắt';
      autoBadge.className = cfg.autoSeasonalTheme
        ? 'ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817]'
        : 'ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-[#E6F0EC] text-[#52605D] dark:bg-[#2A3B38] dark:text-[#94A3B8]';
    }

    const effectsBadge = $('#badge-seasonal-effects');
    if (effectsBadge) {
      effectsBadge.textContent = cfg.seasonalEffects ? 'Bật' : 'Tắt';
      effectsBadge.className = cfg.seasonalEffects
        ? 'ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817]'
        : 'ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-[#E6F0EC] text-[#52605D] dark:bg-[#2A3B38] dark:text-[#94A3B8]';
    }

    const allPresets = window.EdenThemes.listPresets();
    const esc = window.EdenUI && window.EdenUI.esc ? window.EdenUI.esc : (s => String(s || ''));

    container.innerHTML = window.EdenThemes.CATEGORY_META.map(cat => {
      const items = allPresets.filter(p => p.category === cat.id);
      return `
        <section class="space-y-2.5">
          <div class="flex items-baseline justify-between gap-2">
            <h4 class="text-xs font-extrabold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#F8FAFC]">${esc(cat.label)}</h4>
            <span class="text-[11px] text-[#52605D] dark:text-[#94A3B8] hidden sm:inline">${esc(cat.desc)}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            ${items.map(p => {
              const isSelected = p.id === cfg.themePreset;
              const previewTokens = isDark ? p.dark : p.light;
              const borderStyle = isSelected ? `border-color: ${previewTokens.accent}; box-shadow: 0 0 0 1px ${previewTokens.accent};` : '';
              return `
                <button type="button" data-act="pick-theme-preset" data-id="${esc(p.id)}"
                        style="${borderStyle}"
                        class="group relative flex flex-col gap-2 rounded-2xl border ${isSelected ? 'border-[#2DD4BF] bg-[#E6F0EC]/65 dark:bg-[#0D3B38]/40' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] hover:border-[#2DD4BF]/60'} p-3 text-left transition cursor-pointer">
                  <!-- Mini Live Palette Bar -->
                  <div class="relative w-full h-10 rounded-xl overflow-hidden border border-black/10 dark:border-white/10 flex" style="background:${previewTokens.bg};">
                    ${(p.category === 'season' || p.category === 'festival')
                      ? `<div class="absolute inset-x-0 top-0 h-[3px]" style="background: linear-gradient(90deg, ${previewTokens.festiveA || previewTokens.accent}, ${previewTokens.festiveB || previewTokens.gold}, ${previewTokens.festiveC || previewTokens.accentHover});"></div>`
                      : ''}
                    <div class="w-1/3 h-full flex items-center justify-center text-base" style="background:${previewTokens.banner}; color:${previewTokens.accent};">
                      <span>${p.emoji}</span>
                    </div>
                    <div class="flex-1 h-full px-2 flex flex-col justify-center gap-1" style="background:${previewTokens.surface};">
                      <div class="h-1.5 w-3/4 rounded-full" style="background:${previewTokens.banner}; opacity:0.85;"></div>
                      <div class="flex items-center gap-1">
                        <span class="h-2 w-6 rounded-full" style="background:${previewTokens.festiveA || previewTokens.accent};"></span>
                        <span class="h-2 w-2 rounded-full" style="background:${previewTokens.festiveB || previewTokens.gold};"></span>
                        ${previewTokens.festiveC ? `<span class="h-2 w-2 rounded-full" style="background:${previewTokens.festiveC};"></span>` : ''}
                        <span class="h-1.5 flex-1 rounded-full" style="background:${previewTokens.border};"></span>
                      </div>
                    </div>
                  </div>
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(p.name)}</span>
                      </div>
                      <p class="text-[11px] text-[#52605D] dark:text-[#94A3B8] truncate">${esc(p.subtitle)}</p>
                    </div>
                    ${isSelected
                      ? `<span class="inline-flex items-center gap-0.5 rounded-full bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] px-1.5 py-0.5 text-[10px] font-bold shrink-0"><i data-lucide="check" class="w-2.5 h-2.5"></i> Dùng</span>`
                      : (p.seasonalEffect && p.seasonalEffect !== 'none'
                        ? `<span class="rounded-full border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] px-1.5 py-0.5 text-[10px] font-semibold text-[#52605D] dark:text-[#94A3B8] shrink-0">${esc(p.badge)}</span>`
                        : '')}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }).join('');

    window.EdenUI.refreshLucideIcons();
  }

  function openThemeStudioModal() {
    renderThemeStudioModal();
    window.EdenUI.openModal('#modal-theme-studio');
  }

  function closeThemeStudioModal() {
    window.EdenUI.closeModal('#modal-theme-studio');
  }

  // --- PHASE SELECTOR IN TASK FORM ---
  function refreshPhaseSelect(goalId, selectedId = '') {
    const select = $('#f-phase');
    if (!select) return;

    if (!goalId) {
      select.innerHTML = `<option value="">— Không áp dụng giai đoạn —</option>`;
      select.value = '';
      select.disabled = true;
      return;
    }

    select.disabled = false;
    const phases = window.EdenStore.getGoalPhases(goalId);
    select.innerHTML = `<option value="">— Chưa phân giai đoạn —</option>` +
      phases.map(p => `<option value="${window.EdenUI.esc(p.id)}">${window.EdenUI.esc(p.name)}</option>`).join('');
    select.value = phases.some(p => p.id === selectedId) ? selectedId : '';
  }

  // --- TASK MODAL ---
  function setModalTaskColor(hex, goalId) {
    const store = window.EdenStore;
    const colorInput = $('#f-color');
    const goalSyncBox = $('#task-color-goal-sync');
    const pickerWrap = $('#task-color-picker-wrap');
    const hintEl = $('#task-color-source-hint');
    const goalDot = $('#task-color-goal-dot');
    const goalName = $('#task-color-goal-name');

    if (goalId) {
      const g = store.getGoal(goalId);
      const color = (g && g.c) ? g.c : (hex || '#10b981');
      if (colorInput) colorInput.value = color;

      if (goalSyncBox) {
        goalSyncBox.classList.remove('hidden');
        goalSyncBox.classList.add('flex');
      }
      if (pickerWrap) {
        pickerWrap.classList.add('hidden');
        pickerWrap.classList.remove('flex');
      }
      if (goalDot) {
        goalDot.style.backgroundColor = color;
      }
      if (goalName) {
        goalName.textContent = g && g.name ? g.name : 'Mục tiêu';
      }
      if (hintEl) {
        hintEl.textContent = g && g.name ? `Theo: ${g.name}` : 'Theo màu mục tiêu';
      }
    } else {
      const color = hex || (colorInput ? colorInput.value : '#10b981');
      if (colorInput) colorInput.value = color;

      if (goalSyncBox) {
        goalSyncBox.classList.add('hidden');
        goalSyncBox.classList.remove('flex');
      }
      if (pickerWrap) {
        pickerWrap.classList.remove('hidden');
        pickerWrap.classList.add('flex');
      }
      if (hintEl) {
        hintEl.textContent = 'Màu việc tự do (Tùy chọn)';
      }

      // Highlight matching preset dot
      $$('.task-color-dot').forEach(btn => {
        const match = (btn.dataset.color || '').toLowerCase() === color.toLowerCase();
        btn.classList.toggle('is-active', match);
      });
    }
  }

  function syncMilestoneModalConstraints(autoFillDeadline = false) {
    const store = window.EdenStore;
    const examCheckbox = $('#f-is-exam');
    const goalSelect = $('#f-g');
    const dInput = $('#f-d');
    const dlInput = $('#f-deadline');
    const hintEl = $('#milestone-month-guard-hint');
    const otherGroup = $('#f-g-other-group');
    const carriedGroup = $('#f-g-carried-group');
    if (!examCheckbox || !goalSelect || !dInput || !dlInput) return;

    const isExam = !!examCheckbox.checked;
    const gid = goalSelect.value || '';

    [otherGroup, carriedGroup].forEach(grp => {
      if (grp) {
        Array.from(grp.querySelectorAll('option')).forEach(opt => {
          opt.disabled = isExam && opt.value !== gid;
        });
      }
    });

    if (!isExam) {
      dInput.removeAttribute('min');
      dInput.removeAttribute('max');
      dlInput.removeAttribute('min');
      dlInput.removeAttribute('max');
      if (hintEl) {
        hintEl.classList.add('hidden');
        hintEl.textContent = '';
      }
      return;
    }

    const goalObj = gid ? store.getGoal(gid) : null;
    const allowedYM = (goalObj && goalObj.ym) ? goalObj.ym : (modalTargetYM || store.currentYM());
    const bounds = store.getMonthDateBounds ? store.getMonthDateBounds(allowedYM) : null;
    if (bounds) {
      dInput.min = bounds.start;
      dInput.max = bounds.end;
      dlInput.min = bounds.start;
      dlInput.max = bounds.end;

      if (autoFillDeadline && !dlInput.value) {
        const todayIso = store.iso(new Date());
        if (dInput.value && String(dInput.value).slice(0, 7) === allowedYM) {
          dlInput.value = dInput.value;
        } else if (todayIso.slice(0, 7) === allowedYM) {
          dlInput.value = todayIso;
        } else {
          dlInput.value = bounds.start;
        }
      }

      if (hintEl) {
        const [y, m] = allowedYM.split('-');
        hintEl.textContent = `Cột mốc Tháng ${m}/${y}: chỉ chọn ngày trong khoảng ${bounds.start.slice(8)}/${m} – ${bounds.end.slice(8)}/${m}/${y} (không tạo sang tháng khác).`;
        hintEl.classList.remove('hidden');
      }
    }
  }

  let pendingTop3FromNewTaskModal = false;

  function openTaskModal(task = null, defaultDate = null, isExamDefault = false, defaultGoalId = null, defaultPhaseId = null, defaultStartTime = null, defaultEndTime = null, defaultTitle = null, inboxIdToConvert = null) {
    const store = window.EdenStore;
    const state = store.getState();

    editingTaskId = task ? task.id : null;
    convertingInboxId = (!task && inboxIdToConvert) ? inboxIdToConvert : null;
    $('#mt-title').textContent = task ? 'Sửa Nhiệm vụ' : (isExamDefault ? 'Thêm Cột Mốc / Kỳ Thi' : (inboxIdToConvert ? 'Chuyển thành Task chính thức' : 'Thêm Task Mới'));

    let targetYM = '';
    if (task) {
      if (task.g) targetYM = store.goalYM(store.getGoal(task.g));
      else if (task.isExam && (task.deadline || task.d)) targetYM = String(task.deadline || task.d).slice(0, 7);
      else if (task.d) targetYM = String(task.d).slice(0, 7);
      else targetYM = store.currentYM();
    } else {
      if (defaultGoalId) targetYM = store.goalYM(store.getGoal(defaultGoalId));
      else if (defaultDate) targetYM = String(defaultDate).slice(0, 7);
      else targetYM = store.currentYM();
    }
    if (!/^\d{4}-\d{2}$/.test(targetYM)) targetYM = store.currentYM();
    modalTargetYM = targetYM;

    // Populate Goal select: hide completed goals & empty g_misc_ fallback goals when creating new tasks
    const preserveGoalId = task ? (task.g || '') : (defaultGoalId || '');
    const isGoalDone = gid => {
      if (typeof store.isGoalCompleted === 'function') return store.isGoalCompleted(gid);
      const gt = state.tasks.filter(t => t.g === gid);
      return gt.length > 0 && gt.every(t => t.s === 'done');
    };
    const isEligibleGoal = g => {
      if (!g || !g.id) return false;
      if (g.id === preserveGoalId) return true;
      if (isGoalDone(g.id)) return false;
      const gt = state.tasks.filter(t => t.g === g.id);
      return gt.length > 0 || !g.id.startsWith('g_misc_');
    };

    const monthGoals = state.goals.filter(g => store.goalYM(g) === targetYM && isEligibleGoal(g));
    const carriedOverGoals = state.goals.filter(g => isEligibleGoal(g) && store.goalYM(g) < targetYM);
    const carriedIds = new Set(carriedOverGoals.map(g => g.id));
    const otherGoals = state.goals.filter(g => store.goalYM(g) !== targetYM && !carriedIds.has(g.id) && isEligibleGoal(g));

    const formatGoalOpt = (g, prefix = '') => {
      const doneSuffix = isGoalDone(g.id) ? ' · ✓ Đã xong' : '';
      return `<option value="${g.id}">• ${window.EdenUI.esc(g.name)} (${prefix}${store.goalYM(g)}${doneSuffix})</option>`;
    };

    let goalOptsHtml = `<option value="">• Việc tự do (Không thuộc mục tiêu nào)</option>`;
    if (monthGoals.length > 0) {
      goalOptsHtml += `<optgroup label="Mục tiêu Tháng ${targetYM.slice(5)}/${targetYM.slice(0, 4)}">` +
        monthGoals.map(g => formatGoalOpt(g)).join('') +
        `</optgroup>`;
    }
    if (carriedOverGoals.length > 0) {
      goalOptsHtml += `<optgroup id="f-g-carried-group" label="Tạm chuyển từ tháng trước (chưa xong)">` +
        carriedOverGoals.map(g => formatGoalOpt(g, 'Từ ')).join('') +
        `</optgroup>`;
    }
    if (otherGoals.length > 0) {
      goalOptsHtml += `<optgroup id="f-g-other-group" label="Mục tiêu tháng khác (chưa xong)">` +
        otherGoals.map(g => formatGoalOpt(g)).join('') +
        `</optgroup>`;
    }
    $('#f-g').innerHTML = goalOptsHtml;

    if (task) {
      $('#f-title').value = task.title;
      $('#f-g').value = task.g || '';
      refreshPhaseSelect(task.g || '', task.phaseId || '');
      $('#f-d').value = task.d || '';
      $('#f-time-start').value = task.startTime || '';
      $('#f-time-end').value = task.endTime || '';
      $('#f-deadline').value = task.deadline || (task.isExam ? (task.d || '') : '');
      $('#f-min').value = task.min || 45;
      $('#f-s').value = task.s || 'todo';
      if ($('#f-checkpoint-note')) {
        $('#f-checkpoint-note').value = task.checkpointNote || '';
      }
      $('#f-priority').value = store.normalizePriority ? store.normalizePriority(task.priority) : (task.priority || 'MEDIUM');
      if ($('#f-tag')) {
        $('#f-tag').value = task.tag || '';
      }
      $('#f-is-exam').checked = !!task.isExam;
      if ($('#f-pin-top3')) {
        $('#f-pin-top3').checked = Boolean(store.isTaskInTodayTop3 && store.isTaskInTodayTop3(task.id));
      }
      $('#btn-task-del').classList.remove('hidden');

      if (task.g) {
        setModalTaskColor('', task.g);
      } else {
        setModalTaskColor(task.c || '#10b981', '');
      }
    } else {
      $('#f-title').value = defaultTitle || '';
      const firstActiveGoalInMonth = monthGoals[0] || null;
      const selectedGid = defaultGoalId !== undefined && defaultGoalId !== null ? defaultGoalId : (firstActiveGoalInMonth ? firstActiveGoalInMonth.id : '');
      $('#f-g').value = selectedGid;
      refreshPhaseSelect($('#f-g').value, defaultPhaseId || '');
      $('#f-d').value = defaultDate || '';
      $('#f-time-start').value = defaultStartTime || '';
      $('#f-time-end').value = defaultEndTime || '';

      const todayIso = store.iso(new Date());
      const bounds = store.getMonthDateBounds ? store.getMonthDateBounds(targetYM) : null;
      let defaultExamDeadline = '';
      if (isExamDefault) {
        if (defaultDate && String(defaultDate).slice(0, 7) === targetYM) {
          defaultExamDeadline = defaultDate;
        } else if (todayIso.slice(0, 7) === targetYM) {
          defaultExamDeadline = todayIso;
        } else if (bounds) {
          defaultExamDeadline = bounds.start;
        }
      }
      $('#f-deadline').value = defaultExamDeadline;
      $('#f-priority').value = isExamDefault ? 'HARD' : 'MEDIUM';
      if ($('#f-tag')) {
        $('#f-tag').value = '';
      }
      
      let initMin = isExamDefault ? 90 : 45;
      if (defaultStartTime && defaultEndTime) {
        const sM = store.timeStringToMinutes(defaultStartTime);
        const eM = store.timeStringToMinutes(defaultEndTime);
        if (sM !== null && eM !== null && eM > sM) {
          initMin = eM - sM;
        }
      }
      $('#f-min').value = initMin;
      $('#f-s').value = 'todo';
      if ($('#f-checkpoint-note')) {
        $('#f-checkpoint-note').value = '';
      }
      $('#f-is-exam').checked = !!isExamDefault;
      if ($('#f-pin-top3')) {
        $('#f-pin-top3').checked = Boolean(pendingTop3FromNewTaskModal);
      }
      $('#btn-task-del').classList.add('hidden');

      if (selectedGid) {
        setModalTaskColor('', selectedGid);
      } else {
        setModalTaskColor('#10b981', '');
      }
    }

    renderTaskTagSuggestions();
    $('#task-err').textContent = 'Vui lòng nhập tên công việc. Nếu bật cột mốc, hãy chọn deadline trong tháng.';
    $('#task-err').classList.add('hidden');
    syncMilestoneModalConstraints(false);
    window.EdenUI.openModal('#modal-task');
    setTimeout(() => $('#f-title').focus(), 40);
  }

  function renderTaskTagSuggestions() {
    const wrap = $('#f-tag-suggestions');
    const input = $('#f-tag');
    const store = window.EdenStore;
    if (!wrap || !store || typeof store.getAllKnownTags !== 'function') return;

    const currentKey = store.normalizeTagKey(input ? input.value : '');
    const tags = store.getAllKnownTags();
    if (!tags.length) {
      wrap.innerHTML = '';
      return;
    }

    wrap.innerHTML = tags.map(t => {
      const active = t.key === currentKey;
      const cls = active
        ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] font-bold'
        : 'bg-[#E6F0EC] text-[#0D3B38] border-[#DCE5E2] dark:bg-[#141D1B] dark:text-[#94A3B8] dark:border-[#2A3B38] hover:border-[#0D3B38] dark:hover:border-[#2DD4BF]/50';
      return `<button type="button" data-act="pick-task-tag" data-tag="${window.EdenUI.esc(t.label)}" class="rounded-md border px-2 py-0.5 text-[10px] font-mono transition ${cls}">#${window.EdenUI.esc(t.label)}</button>`;
    }).join('');
  }

  function closeTaskModal() {
    window.EdenUI.closeModal('#modal-task');
    editingTaskId = null;
    convertingInboxId = null;
    pendingTop3FromNewTaskModal = false;
  }

  function saveTaskModal() {
    const store = window.EdenStore;
    const title = $('#f-title').value.trim();
    const wantPinTop3 = Boolean($('#f-pin-top3') && $('#f-pin-top3').checked);
    const d = $('#f-d').value || (wantPinTop3 ? store.iso(new Date()) : '');
    const startTime = ($('#f-time-start').value || '').trim();
    let endTime = ($('#f-time-end').value || '').trim();
    const deadline = $('#f-deadline').value;
    const min = Math.max(5, +$('#f-min').value || 30);
    const g = $('#f-g').value || '';
    // If assigned to a goal, color strictly inherits from the goal (c is empty)
    // Only free tasks can store and use a custom color
    const c = g ? '' : (($('#f-color') ? $('#f-color').value : '#10b981').trim() || '#10b981');
    const s = $('#f-s').value;
    const phaseIdCandidate = $('#f-phase').value;
    const phaseId = g && store.getState().phases.some(p => p.id === phaseIdCandidate && p.g === g) ? phaseIdCandidate : '';
    const priority = $('#f-priority').value;
    const tag = ($('#f-tag') && store.normalizeTag) ? store.normalizeTag($('#f-tag').value) : (($('#f-tag') ? $('#f-tag').value : '').trim());
    const isExam = $('#f-is-exam').checked;
    const checkpointNote = ($('#f-checkpoint-note') ? $('#f-checkpoint-note').value.trim() : '') || null;

    if (startTime && !endTime) {
      endTime = store.addMinutesToTimeString(startTime, min);
    }

    if (!title || (isExam && !deadline)) {
      $('#task-err').textContent = 'Vui lòng nhập tên công việc. Nếu bật cột mốc, hãy chọn deadline.';
      $('#task-err').classList.remove('hidden');
      return;
    }

    const anchorYM = g ? store.goalYM(store.getGoal(g)) : (modalTargetYM || store.currentYM());
    if (isExam && store.validateMilestoneMonth) {
      const validation = store.validateMilestoneMonth({ title, d, deadline, g, isExam }, anchorYM);
      if (!validation.valid) {
        $('#task-err').textContent = validation.message || 'Cột mốc phải nằm trong cùng 1 tháng.';
        $('#task-err').classList.remove('hidden');
        return;
      }
    }

    let savedTaskId = editingTaskId || null;
    if (editingTaskId) {
      const updated = store.updateTask(editingTaskId, { title, d, startTime, endTime, c, deadline, min, g, s, isExam, phaseId, priority, tag, checkpointNote, ...(isExam ? { anchorYM } : {}) });
      if (!updated) {
        $('#task-err').textContent = 'Không thể cập nhật cột mốc vượt qua tháng khác.';
        $('#task-err').classList.remove('hidden');
        return;
      }
      savedTaskId = updated.id;
      window.EdenUI.showToast(d ? (startTime ? `Đã cập nhật nhiệm vụ lúc ${startTime}!` : 'Đã cập nhật nhiệm vụ và lịch!') : 'Đã cập nhật bước vào Kho chưa lên lịch!');
    } else {
      const created = store.createTask({ title, d, startTime, endTime, c, deadline, min, g, s, isExam, phaseId, priority, tag, checkpointNote, ...(isExam ? { anchorYM } : {}) });
      if (!created) {
        $('#task-err').textContent = 'Không thể tạo cột mốc vượt qua tháng khác.';
        $('#task-err').classList.remove('hidden');
        return;
      }
      savedTaskId = created.id;
      if (convertingInboxId) {
        store.deleteInboxItem(convertingInboxId);
        convertingInboxId = null;
        window.EdenUI.showToast('Đã chuyển thành Task chính thức!');
      } else {
        window.EdenUI.showToast(d ? (startTime ? `Đã lên lịch nhiệm vụ lúc ${startTime}!` : 'Đã thêm nhiệm vụ vào lịch!') : 'Đã thêm bước vào Kho chưa lên lịch!');
      }
    }

    closeTaskModal();

    if (savedTaskId && store.pinTaskToTop3) {
      const alreadyInTop3 = store.isTaskInTodayTop3 && store.isTaskInTodayTop3(savedTaskId);
      if (wantPinTop3 && !alreadyInTop3) {
        handlePinTop3Request(savedTaskId, 'pin');
      } else if (!wantPinTop3 && alreadyInTop3 && store.unpinTaskFromTop3) {
        store.unpinTaskFromTop3(savedTaskId);
      }
    }
  }

  function promptDeleteTask(taskId) {
    const store = window.EdenStore;
    const task = store.getTask(taskId);
    if (!task) return;

    openConfirm('Xóa nhiệm vụ', `Bạn có chắc muốn xóa "${task.title}"?`, () => {
      store.deleteTask(taskId);
      closeTaskModal();
      window.EdenUI.showToast('Đã xóa nhiệm vụ!');
    });
  }

  // --- GOAL MANAGER ---
  function openGoalsModal() {
    editingGoalId = null;
    resetGoalForm();
    renderGoalManagerList();
    window.EdenUI.openModal('#modal-goals');
  }

  function closeGoalsModal() {
    window.EdenUI.closeModal('#modal-goals');
  }

  function resetGoalForm() {
    editingGoalId = null;
    $('#goal-form-title').textContent = 'Thêm Mục tiêu Mới';
    $('#g-name').value = '';
    $('#g-outcome').value = '';
    $('#g-month').value = window.EdenStore.currentYM();
    $('#g-color').value = '#10b981';
    $('#btn-cancel-edit-goal').classList.add('hidden');
  }

  function renderGoalManagerList() {
    const store = window.EdenStore;
    const container = $('#goal-manager-list');
    if (!container) return;

    container.innerHTML = store.getState().goals.map(g => {
      const gTasks = store.getState().tasks.filter(t => t.g === g.id);
      const isCompleted = gTasks.length > 0 && gTasks.every(t => t.s === 'done');
      return `
      <div class="flex items-center justify-between rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] p-3 text-xs shadow-sm dark:shadow-none">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="h-2.5 w-2.5 rounded-full shrink-0" style="background-color:${g.c}"></span>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${window.EdenUI.esc(g.name)}</span>
              ${isCompleted ? `<span class="shrink-0 rounded-full bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-[0.05em]">Hoàn thành</span>` : ''}
            </div>
            <span class="text-[11px] text-[#52605D] dark:text-[#94A3B8] font-mono">Tháng ${store.goalYM(g)} · ${store.getGoalPhases(g.id).length} giai đoạn · ${gTasks.length} bước</span>
            ${g.outcome ? `<span class="mt-0.5 block truncate text-[11px] text-[#52605D] dark:text-[#94A3B8]">${window.EdenUI.esc(g.outcome)}</span>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button data-act="edit-goal" data-id="${g.id}" class="action-btn font-semibold flex items-center gap-1">
            <i data-lucide="pencil" class="w-3 h-3"></i> Sửa
          </button>
          <button data-act="prompt-del-goal" data-id="${g.id}" class="action-btn text-[#E55353] dark:text-[#F87171] font-semibold flex items-center gap-1">
            <i data-lucide="trash-2" class="w-3 h-3"></i> Xóa
          </button>
        </div>
      </div>
    `;
    }).join('');

    window.EdenUI.refreshLucideIcons();
  }

  let editingHabitId = null;
  let habitTrackModeState = 'check';
  let habitFreqState = 'daily';
  let habitSelectedDays = new Set([1, 2, 3, 4, 5]);
  let habitColorState = '#10b981';

  function renderHabitModalControls() {
    const modeBtns = {
      check: $('#btn-h-mode-check'),
      count: $('#btn-h-mode-count'),
      timer: $('#btn-h-mode-timer')
    };
    Object.entries(modeBtns).forEach(([modeKey, el]) => {
      if (!el) return;
      const isActive = habitTrackModeState === modeKey;
      el.className = `rounded-lg px-2 py-1.5 transition text-center ${isActive ? 'bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] font-bold shadow-sm dark:shadow-none' : 'text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'}`;
    });

    const checkHint = $('#h-mode-check-hint');
    const countFields = $('#h-mode-count-fields');
    const timerFields = $('#h-mode-timer-fields');
    if (checkHint) checkHint.classList.toggle('hidden', habitTrackModeState !== 'check');
    if (countFields) countFields.classList.toggle('hidden', habitTrackModeState !== 'count');
    if (timerFields) {
      timerFields.classList.toggle('hidden', habitTrackModeState !== 'timer');
      timerFields.classList.toggle('grid', habitTrackModeState === 'timer');
    }

    const btnDaily = $('#btn-h-freq-daily');
    const btnWeekdays = $('#btn-h-freq-weekdays');
    const wrapDays = $('#h-weekdays-wrap');
    if (btnDaily && btnWeekdays) {
      const isDaily = habitFreqState !== 'weekdays';
      btnDaily.className = `rounded-md px-2.5 py-0.5 transition ${isDaily ? 'bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] font-bold' : 'text-[#52605D] dark:text-[#94A3B8]'}`;
      btnWeekdays.className = `rounded-md px-2.5 py-0.5 transition ${!isDaily ? 'bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] font-bold' : 'text-[#52605D] dark:text-[#94A3B8]'}`;
      if (wrapDays) {
        wrapDays.classList.toggle('hidden', isDaily);
        wrapDays.classList.toggle('flex', !isDaily);
      }
    }

    $$('.h-dow-btn').forEach(b => {
      const dow = Number(b.dataset.dow);
      const active = habitSelectedDays.has(dow);
      b.className = `h-dow-btn rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${active ? 'border-[#0D3B38] bg-[#0D3B38] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#121817]' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] text-[#52605D] dark:text-[#94A3B8]'}`;
    });

    const colorInp = $('#h-color');
    if (colorInp) colorInp.value = habitColorState;
    $$('.h-color-dot').forEach(dot => {
      const isActive = (dot.dataset.color || '').toLowerCase() === habitColorState.toLowerCase();
      dot.classList.toggle('ring-2', isActive);
      dot.classList.toggle('ring-offset-2', isActive);
      dot.classList.toggle('ring-[#0D3B38]', isActive);
      dot.classList.toggle('dark:ring-[#2DD4BF]', isActive);
    });
  }

  function openHabitModal(habitId = null) {
    const store = window.EdenStore;
    const habit = habitId && store.getHabit ? store.getHabit(habitId) : null;
    editingHabitId = habit ? habit.id : null;

    const modalTitle = $('#habit-modal-title');
    if (modalTitle) modalTitle.textContent = habit ? 'Sửa Thói quen Hằng ngày' : 'Thêm Thói quen Hằng ngày';

    const titleInp = $('#h-title');
    if (titleInp) titleInp.value = habit ? habit.title : '';

    habitTrackModeState = habit
      ? (habit.trackMode || (habit.targetMin > 0 ? 'timer' : (habit.targetCount > 0 ? 'count' : 'check')))
      : 'check';

    const targetInp = $('#h-target-min');
    if (targetInp) targetInp.value = habit && habit.targetMin > 0 ? String(habit.targetMin) : '30';

    const minMinInp = $('#h-min-min');
    if (minMinInp) minMinInp.value = habit && habit.minMin > 0 ? String(habit.minMin) : '0';

    const targetCountInp = $('#h-target-count');
    if (targetCountInp) targetCountInp.value = habit && habit.targetCount > 0 ? String(habit.targetCount) : '20';

    const minCountInp = $('#h-min-count');
    if (minCountInp) minCountInp.value = habit && habit.minCount > 0 ? String(habit.minCount) : '0';

    const unitInp = $('#h-unit');
    if (unitInp) unitInp.value = habit && habit.unit ? habit.unit : 'trang';

    const tagInp = $('#h-tag');
    if (tagInp) tagInp.value = habit && habit.tag ? `#${habit.tag}` : '';

    habitFreqState = habit && habit.freqType === 'weekdays' ? 'weekdays' : 'daily';
    habitSelectedDays = new Set(habit && Array.isArray(habit.days) && habit.days.length > 0 ? habit.days : [1, 2, 3, 4, 5]);
    habitColorState = habit && habit.color ? habit.color : '#10b981';

    const pausedWrap = $('#h-paused-wrap');
    const pausedChk = $('#h-paused');
    if (pausedWrap && pausedChk) {
      pausedWrap.classList.toggle('hidden', !habit);
      pausedWrap.classList.toggle('flex', Boolean(habit));
      pausedChk.checked = Boolean(habit && habit.paused);
    }

    const delBtn = $('#btn-habit-del');
    if (delBtn) delBtn.classList.toggle('hidden', !habit);

    const errEl = $('#habit-err');
    if (errEl) errEl.classList.add('hidden');

    renderHabitModalControls();
    window.EdenUI.openModal('#modal-habit');
    requestAnimationFrame(() => {
      if (titleInp) titleInp.focus();
    });
  }

  function saveHabitModal() {
    const store = window.EdenStore;
    const titleEl = $('#h-title');
    const errEl = $('#habit-err');
    const title = titleEl ? titleEl.value.trim() : '';
    if (!title) {
      if (errEl) errEl.classList.remove('hidden');
      if (titleEl) titleEl.focus();
      return;
    }

    const targetMinRaw = $('#h-target-min') ? Number($('#h-target-min').value) : 30;
    const targetMin = habitTrackModeState === 'timer'
      ? (Number.isFinite(targetMinRaw) ? Math.max(1, Math.min(360, Math.round(targetMinRaw))) : 30)
      : 0;

    const minMinRaw = $('#h-min-min') ? Number($('#h-min-min').value) : 0;
    const minMin = (habitTrackModeState === 'timer' && Number.isFinite(minMinRaw) && minMinRaw > 0 && targetMin > 1)
      ? Math.max(1, Math.min(targetMin - 1, Math.round(minMinRaw)))
      : 0;

    const targetCountRaw = $('#h-target-count') ? Number($('#h-target-count').value) : 20;
    const targetCount = habitTrackModeState === 'count'
      ? (Number.isFinite(targetCountRaw) ? Math.max(1, Math.min(9999, Math.round(targetCountRaw))) : 10)
      : 0;

    const minCountRaw = $('#h-min-count') ? Number($('#h-min-count').value) : 0;
    const minCount = (habitTrackModeState === 'count' && Number.isFinite(minCountRaw) && minCountRaw > 0 && targetCount > 1)
      ? Math.max(1, Math.min(targetCount - 1, Math.round(minCountRaw)))
      : 0;

    const rawUnit = $('#h-unit') ? $('#h-unit').value.trim() : '';
    const unit = habitTrackModeState === 'count' ? (rawUnit || 'lần') : '';

    const rawTag = $('#h-tag') ? $('#h-tag').value : '';
    const days = habitFreqState === 'weekdays'
      ? Array.from(habitSelectedDays).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4, 5, 6];
    const color = ($('#h-color') && $('#h-color').value) ? $('#h-color').value : habitColorState;
    const paused = Boolean($('#h-paused') && $('#h-paused').checked);

    const payload = {
      title,
      trackMode: habitTrackModeState,
      targetMin,
      minMin,
      targetCount,
      minCount,
      unit,
      tag: habitTrackModeState === 'timer' ? (store.normalizeTag ? store.normalizeTag(rawTag) : rawTag) : '',
      freqType: habitFreqState,
      days: days.length > 0 ? days : [1, 2, 3, 4, 5],
      color,
      paused: editingHabitId ? paused : false
    };

    if (editingHabitId) {
      store.updateHabit(editingHabitId, payload);
      window.EdenUI.showToast('✨ Đã cập nhật thói quen!');
    } else {
      store.addHabit(payload);
      window.EdenUI.showToast('✨ Đã thêm thói quen mới!');
    }

    editingHabitId = null;
    window.EdenUI.closeModal('#modal-habit');
  }

  function saveGoalForm() {
    const store = window.EdenStore;
    const name = $('#g-name').value.trim();
    const outcome = $('#g-outcome').value.trim();
    const c = $('#g-color').value;
    const ym = $('#g-month').value || store.currentYM();

    if (!name) {
      window.EdenUI.showToast('Vui lòng nhập tên mục tiêu!', '⚠️');
      return;
    }

    if (editingGoalId) {
      const updated = store.updateGoal(editingGoalId, { name, outcome, c, ym });
      if (!updated) {
        window.EdenUI.showToast('Không thể đổi tháng vì mục tiêu đang có Cột mốc/Kỳ thi ở tháng cũ!', '⚠️');
        return;
      }
      window.EdenUI.showToast('Đã sửa mục tiêu!');
    } else {
      store.createGoal({ name, outcome, c, ym });
      window.EdenUI.showToast('Đã thêm mục tiêu mới!');
    }

    resetGoalForm();
    renderGoalManagerList();
  }

  // --- COMPLETED GOALS ARCHIVE MODAL ---
  function formatArchiveMinutes(totalMinutes) {
    const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}p`;
    return `${h}h ${String(m).padStart(2, '0')}p`;
  }

  function formatArchiveDate(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  }

  let archiveTimelinessFilter = 'all'; // 'all' | 'on_time' | 'late'

  function formatYmShort(ymStr) {
    if (!ymStr || !/^\d{4}-\d{2}$/.test(ymStr)) return ymStr || '';
    const [y, m] = ymStr.split('-');
    return `T${m}/${y}`;
  }

  function renderGoalsArchiveModal() {
    const store = window.EdenStore;
    const esc = window.EdenUI.esc;
    const bodyEl = $('#goals-archive-body');
    const monthFilterEl = $('#archive-month-filter');
    const searchInputEl = $('#archive-search-input');
    if (!bodyEl || !store || typeof store.getCompletedGoalsArchive !== 'function') return;

    const fullData = store.getCompletedGoalsArchive('all');

    if (monthFilterEl) {
      let opts = `<option value="all">Tất cả các tháng (${fullData.allCompletedGoalsCount} mục tiêu)</option>`;
      fullData.months.forEach(m => {
        const [y, mon] = m.ym.split('-');
        const lateTag = m.lateCount > 0 ? ` · ${m.lateCount} trễ` : '';
        opts += `<option value="${m.ym}">Tháng ${mon}/${y} (${m.goalCount} mục tiêu${lateTag} · ${m.milestoneCount} cột mốc)</option>`;
      });
      monthFilterEl.innerHTML = opts;
      const validMonthOpt = archiveFilterYM === 'all' || fullData.months.some(m => m.ym === archiveFilterYM);
      if (validMonthOpt) {
        monthFilterEl.value = archiveFilterYM;
      } else {
        archiveFilterYM = 'all';
        monthFilterEl.value = 'all';
      }
    }

    if (searchInputEl && searchInputEl.value !== archiveSearchQuery) {
      searchInputEl.value = archiveSearchQuery;
    }

    if (fullData.allCompletedGoalsCount === 0) {
      bodyEl.innerHTML = `
        <div class="rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC]/50 dark:bg-[#141D1B] p-10 text-center space-y-2.5">
          <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D3B38] text-[#2DD4BF]">
            <i data-lucide="archive" class="w-6 h-6"></i>
          </span>
          <h4 class="text-sm font-bold text-[#0D3B38] dark:text-[#F8FAFC]">Chưa có mục tiêu nào hoàn thành 100%</h4>
          <p class="text-xs text-[#52605D] dark:text-[#94A3B8] max-w-md mx-auto">
            Khi hoàn tất 100% các bước của một Mục tiêu Tháng, mục tiêu sẽ nhận tag <b>Hoàn thành</b> và tự động lưu trữ cùng thống kê đúng hạn tại đây.
          </p>
        </div>
      `;
      window.EdenUI.refreshLucideIcons();
      return;
    }

    const data = store.getCompletedGoalsArchive(archiveFilterYM);
    const q = (archiveSearchQuery || '').trim().toLowerCase();
    const searchedGoals = q
      ? data.goals.filter(item =>
          item.goal.name.toLowerCase().includes(q) ||
          (item.goal.outcome || '').toLowerCase().includes(q) ||
          item.completedMilestones.some(m => m.title.toLowerCase().includes(q)) ||
          (item.lateTasks || []).some(t => t.title.toLowerCase().includes(q))
        )
      : data.goals;

    const onTimeSearchedCount = searchedGoals.filter(it => it.isOnTime).length;
    const lateSearchedCount = searchedGoals.filter(it => it.isCompletedLate).length;

    const visibleGoals = archiveTimelinessFilter === 'on_time'
      ? searchedGoals.filter(it => it.isOnTime)
      : (archiveTimelinessFilter === 'late' ? searchedGoals.filter(it => it.isCompletedLate) : searchedGoals);

    if (!visibleGoals.some(it => it.goal.id === archiveSelectedGoalId)) {
      archiveSelectedGoalId = visibleGoals[0] ? visibleGoals[0].goal.id : null;
    }
    const selectedItem = visibleGoals.find(it => it.goal.id === archiveSelectedGoalId) || null;

    const totalGoals = visibleGoals.length;
    const onTimeGoalsCount = visibleGoals.filter(it => it.isOnTime).length;
    const lateGoalsCount = visibleGoals.filter(it => it.isCompletedLate).length;
    const onTimeRatePct = totalGoals > 0 ? Math.round((onTimeGoalsCount / totalGoals) * 100) : 0;
    const totalMilestones = visibleGoals.reduce((s, it) => s + it.completedMilestoneCount, 0);
    const lateMilestonesCount = visibleGoals.reduce((s, it) => s + (it.lateMilestoneCount || 0), 0);
    const totalTasks = visibleGoals.reduce((s, it) => s + it.totalCount, 0);
    const onTimeTasksCount = visibleGoals.reduce((s, it) => s + (it.onTimeTasksCount || 0), 0);
    const lateTasksCount = visibleGoals.reduce((s, it) => s + (it.lateCount || 0), 0);
    const totalActualMin = visibleGoals.reduce((s, it) => s + it.actualMin, 0);
    const totalPlannedMin = visibleGoals.reduce((s, it) => s + it.plannedMin, 0);
    const avgMilestones = totalGoals > 0 ? (totalMilestones / totalGoals).toFixed(1) : '0';
    const effPct = totalPlannedMin > 0 ? Math.round((totalActualMin / totalPlannedMin) * 100) : 0;
    const goalsWithMilestones = visibleGoals.filter(it => it.completedMilestoneCount > 0).length;

    const kpiHtml = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-3.5">
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">
            <span>Mục tiêu hoàn thành</span>
            <i data-lucide="trophy" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i>
          </div>
          <div class="mt-1.5 flex items-baseline gap-2">
            <span class="text-2xl font-extrabold font-mono text-[#0D3B38] dark:text-[#F8FAFC] tabular-nums">${totalGoals}</span>
            <span class="rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold ${onTimeRatePct === 100 ? 'bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF]' : 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]'}">${onTimeRatePct}% đúng tháng</span>
          </div>
          <div class="mt-0.5 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">${onTimeGoalsCount} đúng hạn · ${lateGoalsCount} hoàn thành sau</div>
        </div>

        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-3.5">
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">
            <span>Cột mốc đã xong</span>
            <i data-lucide="award" class="w-3.5 h-3.5 text-[#FBBF24]"></i>
          </div>
          <div class="mt-1.5 text-2xl font-extrabold font-mono text-[#0D3B38] dark:text-[#F8FAFC] tabular-nums">${totalMilestones}</div>
          <div class="mt-0.5 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">
            ${lateMilestonesCount > 0 ? `${goalsWithMilestones}/${totalGoals} MT có mốc · ${lateMilestonesCount} làm sau` : `${goalsWithMilestones}/${totalGoals} MT có mốc · TB ${avgMilestones}/MT`}
          </div>
        </div>

        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-3.5">
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">
            <span>Tổng bước về đích</span>
            <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i>
          </div>
          <div class="mt-1.5 text-2xl font-extrabold font-mono text-[#0D3B38] dark:text-[#F8FAFC] tabular-nums">${totalTasks}</div>
          <div class="mt-0.5 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">${onTimeTasksCount} đúng tháng · ${lateTasksCount} hoàn thành sau</div>
        </div>

        <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-3.5">
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">
            <span>Tổng giờ Focus</span>
            <i data-lucide="clock" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i>
          </div>
          <div class="mt-1.5 text-2xl font-extrabold font-mono text-[#0D3B38] dark:text-[#F8FAFC] tabular-nums">${formatArchiveMinutes(totalActualMin)}</div>
          <div class="mt-0.5 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">Kế hoạch: ${formatArchiveMinutes(totalPlannedMin)} (${effPct}%)</div>
        </div>
      </div>
    `;

    const timelinessPillsHtml = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" data-act="pick-archive-month" data-ym="all"
                  class="rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${archiveFilterYM === 'all' ? 'border-[#0D3B38] bg-[#0D3B38] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#121817] font-bold' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] hover:border-[#2DD4BF]'}">
            Tất cả (${fullData.allCompletedGoalsCount})
          </button>
          ${fullData.months.map(m => {
            const [y, mon] = m.ym.split('-');
            const active = archiveFilterYM === m.ym;
            return `
              <button type="button" data-act="pick-archive-month" data-ym="${m.ym}"
                      class="rounded-xl border px-2.5 py-1 text-[11px] font-mono font-semibold transition ${active ? 'border-[#0D3B38] bg-[#0D3B38] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#121817] font-bold' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] text-[#0D3B38] dark:text-[#94A3B8] hover:border-[#2DD4BF]'}">
                T${mon}/${y}: ${m.goalCount} MT · ${m.milestoneCount} mốc${m.lateCount > 0 ? ` · ${m.lateCount} trễ` : ''}
              </button>
            `;
          }).join('')}
        </div>

        <div class="inline-flex items-center gap-1 rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC] dark:bg-[#141D1B] p-0.5 text-[11px] font-semibold shrink-0">
          <button type="button" data-act="pick-archive-timeliness" data-timeliness="all"
                  class="rounded-lg px-2 py-1 transition ${archiveTimelinessFilter === 'all' ? 'bg-[#FFFFFF] text-[#0D3B38] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] font-bold' : 'text-[#52605D] dark:text-[#94A3B8]'}">
            Tất cả (${searchedGoals.length})
          </button>
          <button type="button" data-act="pick-archive-timeliness" data-timeliness="on_time"
                  class="rounded-lg px-2 py-1 transition ${archiveTimelinessFilter === 'on_time' ? 'bg-[#FFFFFF] text-[#0D3B38] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] font-bold' : 'text-[#52605D] dark:text-[#94A3B8]'}">
            ✓ Đúng tháng (${onTimeSearchedCount})
          </button>
          <button type="button" data-act="pick-archive-timeliness" data-timeliness="late"
                  class="rounded-lg px-2 py-1 transition ${archiveTimelinessFilter === 'late' ? 'bg-[#FFFFFF] text-[#92400E] shadow-sm dark:bg-[#FBBF24] dark:text-[#121817] font-bold' : 'text-[#52605D] dark:text-[#94A3B8]'}">
            ⚠ Hoàn thành sau (${lateSearchedCount})
          </button>
        </div>
      </div>
    `;

    const goalListHtml = visibleGoals.length > 0
      ? visibleGoals.map(item => {
          const g = item.goal;
          const isSel = selectedItem && selectedItem.goal.id === g.id;
          const [y, mon] = item.ym.split('-');
          const timelinessBadge = item.isOnTime
            ? `<span class="inline-flex items-center gap-1 rounded-md bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/50 dark:border-[#2DD4BF]/35 px-2 py-0.5 text-[10px] font-bold font-mono"><i data-lucide="check" class="w-3 h-3"></i> Đúng trong tháng ${mon}/${y}</span>`
            : `<span class="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-2 py-0.5 text-[10px] font-bold font-mono"><i data-lucide="alert-triangle" class="w-3 h-3"></i> Hoàn thành sau (${formatYmShort(item.lateTargetYM)}) · ${item.lateCount} mục làm sau</span>`;

          return `
            <button type="button" data-act="select-archive-goal" data-id="${esc(g.id)}"
                    class="w-full text-left rounded-xl border p-3.5 transition space-y-2 ${isSel ? 'border-[#2DD4BF] ring-2 ring-[#2DD4BF]/30 bg-[#F0FDFA]/70 dark:bg-[#0D3B38]/35' : 'border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#141D1B] hover:border-[#2DD4BF]/60'}"
                    style="border-left: 4px solid ${g.c};">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] break-words">${esc(g.name)}</span>
                  </div>
                  <div class="mt-0.5 flex items-center gap-2 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">
                    <span>Mục tiêu Tháng ${mon}/${y}</span>
                    ${item.completedAt ? `<span>· Xong ${formatArchiveDate(item.completedAt)}</span>` : ''}
                  </div>
                </div>
                <span class="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]">
                  <i data-lucide="check-circle-2" class="w-3 h-3"></i> Hoàn thành
                </span>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">${timelinessBadge}</div>

              ${g.outcome ? `<p class="text-[11px] text-[#52605D] dark:text-[#94A3B8] line-clamp-2">${esc(g.outcome)}</p>` : ''}

              <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-[#DCE5E2]/70 dark:border-[#2A3B38] text-[11px] font-mono">
                <span class="inline-flex items-center gap-1 font-bold text-[#92400E] dark:text-[#FBBF24]">
                  <i data-lucide="trophy" class="w-3 h-3 text-[#FBBF24]"></i> ${item.completedMilestoneCount} cột mốc
                </span>
                <span class="text-[#0F766E] dark:text-[#2DD4BF] font-bold">${item.doneCount}/${item.totalCount} bước</span>
                <span class="text-[#52605D] dark:text-[#94A3B8]">${formatArchiveMinutes(item.actualMin)}</span>
              </div>
            </button>
          `;
        }).join('')
      : `<div class="rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] p-6 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">Không tìm thấy mục tiêu phù hợp với bộ lọc.</div>`;

    let detailHtml = '';
    if (selectedItem) {
      const g = selectedItem.goal;
      const [sy, sm] = selectedItem.ym.split('-');
      const diffBadge = selectedItem.actualMin > 0
        ? `${selectedItem.efficiencyPct}% kế hoạch`
        : 'Chưa bấm giờ';

      const timelinessBannerHtml = selectedItem.isOnTime
        ? `
          <div class="rounded-xl border border-[#2DD4BF]/50 dark:border-[#2DD4BF]/35 bg-[#CCFBF1]/50 dark:bg-[#0D3B38]/60 px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
            <i data-lucide="check-circle-2" class="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5"></i>
            <div>
              <div class="font-bold text-[#0D3B38] dark:text-[#2DD4BF]">Hoàn thành đúng trong Tháng ${sm}/${sy}</div>
              <div class="text-[11px] text-[#0D3B38]/80 dark:text-[#94A3B8] mt-0.5">
                Toàn bộ ${selectedItem.totalCount} bước${selectedItem.completedMilestoneCount > 0 ? ` và ${selectedItem.completedMilestoneCount} cột mốc` : ''} đã được hoàn tất trọn vẹn trong tháng mục tiêu.
              </div>
            </div>
          </div>
        `
        : `
          <div class="rounded-xl border border-[#FBBF24]/60 dark:border-[#FBBF24]/35 bg-[#FEF3C7]/70 dark:bg-[#FBBF24]/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
            <i data-lucide="alert-triangle" class="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5"></i>
            <div class="min-w-0 flex-1">
              <div class="font-bold text-[#92400E] dark:text-[#FBBF24]">
                Bị hoàn thành sau hạn Tháng ${sm}/${sy} (Chốt hoàn tất tại ${formatYmShort(selectedItem.lateTargetYM)}${selectedItem.monthsDelayed > 0 ? ` · trễ ${selectedItem.monthsDelayed} tháng` : ''})
              </div>
              <div class="text-[11px] text-[#92400E]/90 dark:text-[#FDE68A]/85 mt-0.5">
                Có <b>${selectedItem.lateCount}/${selectedItem.totalCount} bước</b>${selectedItem.lateMilestoneCount > 0 ? ` (gồm <b>${selectedItem.lateMilestoneCount} cột mốc</b>)` : ''} · ${formatArchiveMinutes(selectedItem.lateMinutes)} được hoàn thành sang tháng sau.
              </div>
            </div>
          </div>
        `;

      const lateItemsSectionHtml = selectedItem.isCompletedLate
        ? `
          <div class="space-y-2 rounded-xl border border-[#FBBF24]/50 dark:border-[#FBBF24]/30 bg-[#FFFBEB]/70 dark:bg-[#FBBF24]/5 p-3">
            <h5 class="text-xs font-bold uppercase tracking-[0.05em] text-[#92400E] dark:text-[#FBBF24] flex items-center justify-between gap-2">
              <span class="flex items-center gap-1.5">
                <i data-lucide="clock" class="w-3.5 h-3.5"></i>
                <span>Những nội dung hoàn thành sau (${selectedItem.lateTasks.length})</span>
              </span>
              <span class="text-[10px] font-mono">Sau ${formatYmShort(selectedItem.ym)}</span>
            </h5>
            ${selectedItem.lateTasks.length > 0 ? `
              <div class="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                ${selectedItem.lateTasks.map(lt => `
                  <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 dark:border-[#FBBF24]/25 bg-[#FFFFFF] dark:bg-[#121817] px-2.5 py-2 text-[11px]">
                    <div class="flex items-center gap-2 min-w-0 flex-1">
                      ${lt.isExam
                        ? `<span class="shrink-0 rounded bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/20 dark:text-[#FBBF24] border border-[#FBBF24]/50 px-1.5 py-0.5 text-[9px] font-bold uppercase font-mono">Cột mốc</span>`
                        : `<span class="shrink-0 rounded bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#141D1B] dark:text-[#94A3B8] border border-[#DCE5E2] dark:border-[#2A3B38] px-1.5 py-0.5 text-[9px] font-bold uppercase font-mono">Bước</span>`
                      }
                      <div class="min-w-0">
                        <div class="font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(lt.title)}</div>
                        ${lt.phaseName ? `<div class="text-[10px] text-[#52605D] dark:text-[#94A3B8] truncate">${esc(lt.phaseName)}</div>` : ''}
                      </div>
                    </div>
                    <div class="shrink-0 flex items-center gap-2 font-mono text-[10px]">
                      <span class="rounded bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] px-1.5 py-0.5 font-bold">
                        Xong ${formatYmShort(lt.finishYM)}${lt.finishDate ? ` (${formatArchiveDate(lt.finishDate)})` : ''}
                      </span>
                      <span class="text-[#52605D] dark:text-[#94A3B8]">${formatArchiveMinutes(lt.actualMin)}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <p class="text-[11px] text-[#92400E] dark:text-[#FDE68A]">Mục tiêu được chốt hoàn thành sang tháng ${formatYmShort(selectedItem.lateTargetYM)}.</p>
            `}
          </div>
        `
        : '';

      const milestonesHtml = selectedItem.completedMilestones.length > 0
        ? selectedItem.completedMilestones.map(m => {
            const prioCls = m.priority === 'HARD'
              ? 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#E55353]/40 dark:border-[#F87171]/30'
              : (m.priority === 'EASY'
                ? 'bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border-[#2DD4BF]/60 dark:border-[#2A3B38]'
                : 'bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#141D1B] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38]');
            const msTimelinessBadge = m.isCompletedLate
              ? `<span class="shrink-0 rounded-full bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border border-[#FBBF24]/60 dark:border-[#FBBF24]/30 px-2 py-0.5 text-[10px] font-bold font-mono">⚠ Xong sau (${formatYmShort(m.finishYM)})</span>`
              : `<span class="shrink-0 rounded-full bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2 py-0.5 text-[10px] font-bold font-mono">✓ Đúng tháng</span>`;
            return `
              <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] p-3 space-y-1.5" style="border-left: 3px solid ${g.c};">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-start gap-2 min-w-0">
                    <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#B45309] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]">
                      <i data-lucide="trophy" class="w-3 h-3"></i>
                    </span>
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-[#0D3B38] dark:text-[#F8FAFC] break-words">${esc(m.title)}</p>
                      <div class="mt-1 flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                        <span class="rounded px-1.5 py-0.5 font-bold uppercase border ${prioCls}">${m.priority}</span>
                        ${m.phaseName ? `<span class="rounded bg-[#E6F0EC] dark:bg-[#0D3B38] text-[#0D3B38] dark:text-[#2DD4BF] px-1.5 py-0.5 font-semibold">${esc(m.phaseName)}</span>` : ''}
                        ${m.tag ? `<span class="rounded bg-[#E6F0EC] dark:bg-[#141D1B] text-[#0F766E] dark:text-[#2DD4BF] px-1.5 py-0.5 font-semibold">#${esc(m.tag)}</span>` : ''}
                      </div>
                    </div>
                  </div>
                  ${msTimelinessBadge}
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">
                  <span class="flex items-center gap-1"><i data-lucide="flag" class="w-3 h-3 text-[#0F766E] dark:text-[#2DD4BF]"></i> Mốc: ${formatArchiveDate(m.deadline || m.d)}</span>
                  ${m.finishDate ? `<span>Hoàn thành: ${formatArchiveDate(m.finishDate)}</span>` : ''}
                  <span class="font-bold text-[#0D3B38] dark:text-[#F8FAFC]">⏱ ${formatArchiveMinutes(m.actualMin)} / ${formatArchiveMinutes(m.min)}</span>
                </div>
              </div>
            `;
          }).join('')
        : `
          <div class="rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] p-4 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
            Mục tiêu này không gắn cột mốc kỳ thi riêng (${selectedItem.totalCount} bước thường đều đã hoàn thành 100%).
          </div>
        `;

      const phaseChipsHtml = selectedItem.phaseBreakdown.length > 0
        ? `<div class="space-y-1.5">
            <div class="text-[10px] font-bold uppercase tracking-[0.05em] text-[#52605D] dark:text-[#94A3B8]">Thống kê theo Giai đoạn (${selectedItem.phaseBreakdown.length})</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${selectedItem.phaseBreakdown.map(pb => `
                <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] px-3 py-2 text-[11px]">
                  <div class="font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${esc(pb.name)}</div>
                  <div class="mt-0.5 flex items-center justify-between font-mono text-[#52605D] dark:text-[#94A3B8]">
                    <span>${pb.taskCount} bước · ${pb.milestoneCount} mốc${pb.lateCount > 0 ? ` · <b class="text-[#B45309] dark:text-[#FBBF24]">${pb.lateCount} làm sau</b>` : ''}</span>
                    <span class="font-bold text-[#0F766E] dark:text-[#2DD4BF]">${formatArchiveMinutes(pb.actualMin)}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>`
        : '';

      detailHtml = `
        <div class="rounded-2xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2] dark:bg-[#141D1B] p-4 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#DCE5E2] dark:border-[#2A3B38]">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="h-3 w-3 rounded-full shrink-0" style="background-color:${g.c}"></span>
                <h4 class="text-sm font-extrabold text-[#0D3B38] dark:text-[#F8FAFC]">${esc(g.name)}</h4>
                <span class="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] border border-[#2DD4BF]/60 dark:border-[#2DD4BF]/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]">
                  <i data-lucide="check-circle-2" class="w-3 h-3"></i> Hoàn thành
                </span>
              </div>
              <p class="mt-1 text-[11px] font-mono text-[#52605D] dark:text-[#94A3B8]">
                Mục tiêu gốc: Tháng ${sm}/${sy}${selectedItem.completedAt ? ` · Về đích ngày ${formatArchiveDate(selectedItem.completedAt)}` : ''}
              </p>
              ${g.outcome ? `<p class="mt-1.5 text-xs text-[#0D3B38] dark:text-[#F8FAFC]">${esc(g.outcome)}</p>` : ''}
            </div>
            <button type="button" data-act="open-archive-goal-stepper" data-id="${esc(g.id)}" class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#1A2422] hover:border-[#2DD4BF] px-2.5 py-1.5 text-[11px] font-bold text-[#0D3B38] dark:text-[#2DD4BF] transition flex items-center gap-1 shrink-0">
              <i data-lucide="route" class="w-3.5 h-3.5"></i> Xem lộ trình
            </button>
          </div>

          ${timelinessBannerHtml}

          <!-- Thống kê riêng của mục tiêu -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] p-2.5">
              <div class="text-[10px] font-bold uppercase text-[#52605D] dark:text-[#94A3B8]">Cột mốc xong</div>
              <div class="mt-0.5 text-base font-extrabold font-mono text-[#B45309] dark:text-[#FBBF24]">${selectedItem.completedMilestoneCount}</div>
              ${selectedItem.lateMilestoneCount > 0 ? `<div class="text-[10px] font-mono text-[#B45309] dark:text-[#FBBF24]">${selectedItem.lateMilestoneCount} hoàn thành sau</div>` : ''}
            </div>
            <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] p-2.5">
              <div class="text-[10px] font-bold uppercase text-[#52605D] dark:text-[#94A3B8]">Đúng tháng / Sau</div>
              <div class="mt-0.5 text-base font-extrabold font-mono text-[#0F766E] dark:text-[#2DD4BF]">${selectedItem.onTimeTasksCount} / <span class="${selectedItem.lateCount > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : ''}">${selectedItem.lateCount}</span></div>
              <div class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">Tổng ${selectedItem.totalCount} bước</div>
            </div>
            <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] p-2.5">
              <div class="text-[10px] font-bold uppercase text-[#52605D] dark:text-[#94A3B8]">Focus thực tế</div>
              <div class="mt-0.5 text-base font-extrabold font-mono text-[#0D3B38] dark:text-[#F8FAFC]">${formatArchiveMinutes(selectedItem.actualMin)}</div>
              <div class="text-[10px] font-mono text-[#52605D] dark:text-[#94A3B8]">KH ${formatArchiveMinutes(selectedItem.plannedMin)} · ${diffBadge}</div>
            </div>
            <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] p-2.5">
              <div class="text-[10px] font-bold uppercase text-[#52605D] dark:text-[#94A3B8]">Độ khó</div>
              <div class="mt-1 text-[11px] font-mono font-bold text-[#0D3B38] dark:text-[#F8FAFC]">
                H:${selectedItem.difficultyCounts.HARD} · M:${selectedItem.difficultyCounts.MEDIUM} · E:${selectedItem.difficultyCounts.EASY}
              </div>
            </div>
          </div>

          ${lateItemsSectionHtml}

          ${phaseChipsHtml}

          <!-- Cột mốc đã hoàn thành của mục tiêu này -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h5 class="text-xs font-bold uppercase tracking-[0.05em] text-[#0D3B38] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <i data-lucide="trophy" class="w-3.5 h-3.5 text-[#FBBF24]"></i>
                <span>Các Cột mốc đã hoàn thành (${selectedItem.completedMilestoneCount})</span>
              </h5>
            </div>
            <div class="space-y-2 max-h-[260px] overflow-y-auto pr-1">${milestonesHtml}</div>
          </div>

          <!-- Tất cả các bước đã hoàn thành -->
          <details class="group pt-2 border-t border-[#DCE5E2] dark:border-[#2A3B38]" ${selectedItem.completedMilestones.length === 0 ? 'open' : ''}>
            <summary class="flex items-center justify-between text-xs font-semibold text-[#52605D] dark:text-[#94A3B8] cursor-pointer select-none hover:text-[#0D3B38] dark:hover:text-[#F8FAFC]">
              <span>Xem tất cả ${selectedItem.tasks.length} bước đã hoàn thành</span>
              <span class="text-[10px] font-mono group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div class="mt-2 space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
              ${selectedItem.tasks.map(t => `
                <div class="flex items-center justify-between gap-2 rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#FFFFFF] dark:bg-[#121817] px-2.5 py-1.5 text-[11px]">
                  <span class="flex items-center gap-1.5 min-w-0 font-medium text-[#0D3B38] dark:text-[#F8FAFC]">
                    <i data-lucide="check" class="w-3 h-3 ${t.isCompletedLate ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#0F766E] dark:text-[#2DD4BF]'} shrink-0"></i>
                    <span class="truncate">${esc(t.title)}</span>
                    ${t.isExam ? `<span class="shrink-0 text-[9px] font-bold text-[#92400E] dark:text-[#FBBF24]">[MỐC]</span>` : ''}
                    ${t.isCompletedLate ? `<span class="shrink-0 rounded bg-[#FEF3C7] text-[#92400E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] px-1 py-0.5 text-[9px] font-bold font-mono">Sau hạn (${formatYmShort(t.finishYM)})</span>` : ''}
                  </span>
                  <span class="shrink-0 font-mono text-[#52605D] dark:text-[#94A3B8]">${formatArchiveMinutes(t.actualMin)} / ${formatArchiveMinutes(t.min)}</span>
                </div>
              `).join('')}
            </div>
          </details>
        </div>
      `;
    } else {
      detailHtml = `
        <div class="rounded-2xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] p-8 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
          Không có mục tiêu nào khớp với bộ lọc hiện tại.
        </div>
      `;
    }

    bodyEl.innerHTML = `
      ${kpiHtml}
      ${timelinessPillsHtml}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div class="lg:col-span-5 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
          ${goalListHtml}
        </div>
        <div class="lg:col-span-7">
          ${detailHtml}
        </div>
      </div>
    `;

    window.EdenUI.refreshLucideIcons();
  }

  function openGoalsArchiveModal() {
    renderGoalsArchiveModal();
    window.EdenUI.openModal('#modal-goals-archive');
  }

  function closeGoalsArchiveModal() {
    window.EdenUI.closeModal('#modal-goals-archive');
  }

  // --- PHASE MODAL ---
  function openPhaseModal(phase = null) {
    const store = window.EdenStore;
    const activeGoal = store.getState().activeStepperGoal;
    if (!activeGoal) {
      window.EdenUI.showToast('Hãy mở một mục tiêu trước khi tạo giai đoạn.', '⚠️');
      return;
    }

    editingPhaseId = phase ? phase.id : null;
    $('#phase-modal-title').textContent = phase ? 'Sửa giai đoạn' : 'Thêm giai đoạn';
    $('#phase-goal-label').textContent = `Thuộc mục tiêu: ${store.getGoal(activeGoal).name}`;
    $('#p-name').value = phase ? phase.name : '';
    $('#p-description').value = phase ? (phase.description || '') : '';
    $('#phase-err').classList.add('hidden');

    window.EdenUI.openModal('#modal-phase');
    setTimeout(() => $('#p-name').focus(), 40);
  }

  function closePhaseModal() {
    window.EdenUI.closeModal('#modal-phase');
    editingPhaseId = null;
  }

  function savePhaseModal() {
    const store = window.EdenStore;
    const name = $('#p-name').value.trim();
    const description = $('#p-description').value.trim();
    if (!name) {
      $('#phase-err').classList.remove('hidden');
      return;
    }

    if (editingPhaseId) {
      store.updatePhase(editingPhaseId, { name, description });
      window.EdenUI.showToast('Đã cập nhật giai đoạn!');
    } else {
      store.createPhase({ g: store.getState().activeStepperGoal, name, description });
      window.EdenUI.showToast('Đã thêm giai đoạn mới!');
    }

    closePhaseModal();
  }

  // --- CONFIRM MODAL ---
  function openConfirm(title, msg, onConfirm) {
    $('#confirm-title').textContent = title;
    $('#confirm-msg').textContent = msg;
    confirmCallback = onConfirm;
    window.EdenUI.openModal('#modal-confirm');
  }

  function closeConfirm() {
    confirmCallback = null;
    window.EdenUI.closeModal('#modal-confirm');
  }

  // --- BACKUP & RESTORE ---
  function exportBackup() {
    const store = window.EdenStore;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(store.getState(), null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `eden-garden-backup-${store.iso(new Date())}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    window.EdenUI.showToast('Đã xuất file sao lưu thành công!');
  }

  function importBackup(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        window.EdenStore.importBackup(evt.target.result);
        initTheme();
        window.EdenUI.renderApp();
        window.EdenUI.showToast('Khôi phục dữ liệu thành công!');
      } catch (err) {
        window.EdenUI.showToast('File JSON không hợp lệ!', '❌');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // --- ELECTRON WINDOW CALLS & PRE-SESSION CHECKLIST (FOCUS RITUAL) ---
  function closeBrowserTimerModal() {
    const modal = $('#modal-browser-timer');
    const frame = $('#browser-timer-frame');
    if (frame) {
      frame.src = 'about:blank';
    }
    if (modal && !modal.classList.contains('hidden')) {
      window.EdenUI.closeModal('#modal-browser-timer');
    }
    if (window.EdenStore && typeof window.EdenStore.load === 'function') {
      window.EdenStore.load();
    }
    if (window.EdenUI && typeof window.EdenUI.renderApp === 'function') {
      window.EdenUI.renderApp();
    }
  }

  function openTimerWindow(taskId, autoStart = false) {
    localStorage.setItem('activeTaskId', taskId);
    if (ipcRenderer) {
      try {
        ipcRenderer.send('open-timer-window', { taskId, autoStart: !!autoStart });
      } catch (err) {
        console.error('IPC Error:', err);
      }
    } else {
      const qs = autoStart ? `&autoStart=1` : '';
      const timerUrl = `timer.html?taskId=${encodeURIComponent(taskId)}${qs}`;
      const modal = $('#modal-browser-timer');
      const frame = $('#browser-timer-frame');
      if (modal && frame) {
        frame.src = timerUrl;
        window.EdenUI.openModal('#modal-browser-timer');
        return;
      }
      window.open(timerUrl, '_blank', 'width=350,height=240');
    }
  }

  function resolveRitualTarget(targetId) {
    const store = window.EdenStore;
    if (typeof targetId === 'string' && store.parseHabitTargetId && store.parseHabitTargetId(targetId)) {
      const h = store.getHabit ? store.getHabit(targetId) : null;
      return h ? { isHabit: true, targetKey: `habit:${h.id}`, item: h } : null;
    }
    const t = store.getTask(targetId);
    return t ? { isHabit: false, targetKey: t.id, item: t } : null;
  }

  function renderPreSessionChecklistModal() {
    const store = window.EdenStore;
    const resolvedTarget = resolveRitualTarget(ritualSessionTaskId);
    const task = resolvedTarget ? resolvedTarget.item : null;
    if (!task) return false;

    const resolved = store.getRitualChecklistForTask(task);
    const titleEl = $('#ritual-task-title');
    const badgeEl = $('#ritual-context-badge');
    const hintEl = $('#ritual-missing-tag-hint');
    const listEl = $('#ritual-checklist-items');
    const progressEl = $('#ritual-progress-text');

    if (titleEl) titleEl.textContent = task.title || 'Phiên tập trung mới';
    if (badgeEl) {
      badgeEl.textContent = resolved.isDefault ? 'Mặc định' : `#${resolved.label}`;
    }

    if (hintEl) {
      if (resolved.isDefault && resolved.requestedTagLabel) {
        hintEl.classList.remove('hidden');
        hintEl.classList.add('flex');
        hintEl.innerHTML = `
          <span class="truncate">Tag <b class="font-mono text-[#0D3B38] dark:text-[#2DD4BF]">#${window.EdenUI.esc(resolved.requestedTagLabel)}</b> chưa có bộ riêng · Dùng bộ Mặc định</span>
          <button type="button" data-act="ritual-create-from-task-tag" data-tag="${window.EdenUI.esc(resolved.requestedTagLabel)}" class="shrink-0 font-bold text-[#0D3B38] dark:text-[#2DD4BF] hover:underline">+ Tạo bộ #${window.EdenUI.esc(resolved.requestedTagLabel)}</button>
        `;
      } else {
        hintEl.classList.add('hidden');
        hintEl.classList.remove('flex');
        hintEl.innerHTML = '';
      }
    }

    if (listEl) {
      if (!resolved.items.length) {
        listEl.innerHTML = `
          <div class="rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] p-3.5 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
            Bộ checklist này chưa có mục nào. Bấm biểu tượng ⚙️ ở góc trên để thêm hoặc bấm Enter để bắt đầu ngay.
          </div>
        `;
      } else {
        listEl.innerHTML = resolved.items.map((item, idx) => {
          const checked = ritualCheckedIds.has(item.id);
          return `
            <button type="button" data-act="toggle-ritual-item" data-id="${window.EdenUI.esc(item.id)}"
                    class="w-full text-left flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition ${checked ? 'border-[#2DD4BF] bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38]/75 dark:border-[#2DD4BF]/50 dark:text-[#F8FAFC]' : 'border-[#DCE5E2] bg-[#F5F6F2]/70 text-[#0D3B38] hover:border-[#2DD4BF]/60 dark:border-[#2A3B38] dark:bg-[#141D1B] dark:text-[#F8FAFC] dark:hover:border-[#2DD4BF]/40'}">
              <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${checked ? 'bg-[#0D3B38] border-[#0D3B38] text-[#2DD4BF] dark:bg-[#2DD4BF] dark:border-[#2DD4BF] dark:text-[#121817]' : 'bg-[#FFFFFF] border-[#DCE5E2] text-transparent dark:bg-[#121817] dark:border-[#2A3B38]'}">
                <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
              </span>
              <span class="flex-1 font-medium leading-snug ${checked ? 'line-through opacity-75' : ''}">${window.EdenUI.esc(item.text)}</span>
              ${idx < 9 ? `<kbd class="kbd-shortcut font-mono text-[10px] shrink-0">${idx + 1}</kbd>` : ''}
            </button>
          `;
        }).join('');
      }
    }

    if (progressEl) {
      const doneCount = resolved.items.filter(it => ritualCheckedIds.has(it.id)).length;
      progressEl.textContent = `Đã chọn ${doneCount}/${resolved.items.length} · Không bắt buộc`;
    }

    window.EdenUI.refreshLucideIcons();
    return true;
  }

  function stopRitualCountdowns() {
    if (ritualCountdownTimer) {
      clearInterval(ritualCountdownTimer);
      ritualCountdownTimer = null;
    }
  }

  function updateRitualCountdownUI() {
    const badgeEl = $('#ritual-countdown-badge');
    const barEl = $('#ritual-countdown-bar');
    const bannerEl = $('#ritual-launch-banner');
    const bannerTextEl = $('#ritual-launch-text');
    const bannerSecEl = $('#ritual-launch-sec');
    const startBtn = $('#btn-ritual-confirm-start');

    if (ritualPhase === 'launch') {
      if (badgeEl) {
        badgeEl.textContent = `✓ ${ritualLaunchRemainingSec}s`;
        badgeEl.className = 'rounded-lg border border-[#2DD4BF] bg-[#0D3B38] dark:bg-[#2DD4BF] px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-[#2DD4BF] dark:text-[#121817]';
      }
      if (barEl) {
        barEl.style.width = `${Math.max(0, Math.min(100, Math.round((ritualLaunchRemainingSec / 3) * 100)))}%`;
        barEl.className = 'h-full rounded-full bg-[#2DD4BF] transition-all duration-300';
      }
      if (bannerEl) {
        bannerEl.classList.remove('hidden');
        bannerEl.classList.add('flex');
      }
      if (bannerTextEl) {
        bannerTextEl.textContent = `Đã tick đủ! Bắt đầu phiên học sau ${ritualLaunchRemainingSec}s...`;
      }
      if (bannerSecEl) {
        bannerSecEl.textContent = `${ritualLaunchRemainingSec}s`;
      }
      if (startBtn) {
        startBtn.innerHTML = `<i data-lucide="play" class="w-3.5 h-3.5"></i><span>Bắt đầu ngay (${ritualLaunchRemainingSec}s)</span><span class="rounded bg-white/15 dark:bg-black/15 px-1 py-0.2 text-[10px] font-mono">↵</span>`;
      }
    } else {
      if (bannerEl) {
        bannerEl.classList.add('hidden');
        bannerEl.classList.remove('flex');
      }
      const isUrgent = ritualRemainingSec <= 5;
      if (badgeEl) {
        badgeEl.textContent = `⏳ ${ritualRemainingSec}s`;
        badgeEl.className = isUrgent
          ? 'rounded-lg border border-[#FBBF24] bg-[#FEF3C7] dark:bg-[#FBBF24]/15 px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-[#92400E] dark:text-[#FBBF24]'
          : 'rounded-lg border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#E6F0EC] dark:bg-[#141D1B] px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-[#0D3B38] dark:text-[#2DD4BF]';
      }
      if (barEl) {
        const pct = ritualTotalSec > 0 ? Math.max(0, Math.min(100, Math.round((ritualRemainingSec / ritualTotalSec) * 100))) : 0;
        barEl.style.width = `${pct}%`;
        barEl.className = `h-full rounded-full transition-all duration-300 ${isUrgent ? 'bg-[#FBBF24]' : 'bg-[#2DD4BF]'}`;
      }
      if (startBtn) {
        startBtn.innerHTML = `<i data-lucide="play" class="w-3.5 h-3.5"></i><span>Bắt đầu phiên học</span><span class="rounded bg-white/15 dark:bg-black/15 px-1 py-0.2 text-[10px] font-mono">↵</span>`;
      }
    }
    window.EdenUI.refreshLucideIcons();
  }

  function startRitualPrepCountdown(reset = false) {
    stopRitualCountdowns();
    const store = window.EdenStore;
    if (reset) {
      ritualTotalSec = store.getFocusRituals().countdownSec || 30;
      ritualRemainingSec = ritualTotalSec;
    }
    ritualPhase = 'prep';
    updateRitualCountdownUI();
    ritualCountdownTimer = setInterval(() => {
      ritualRemainingSec -= 1;
      if (ritualRemainingSec <= 0) {
        stopRitualCountdowns();
        confirmChecklistAndStart();
      } else {
        updateRitualCountdownUI();
      }
    }, 1000);
  }

  function startRitualLaunchCountdown() {
    stopRitualCountdowns();
    ritualPhase = 'launch';
    ritualLaunchRemainingSec = 3;
    updateRitualCountdownUI();
    ritualCountdownTimer = setInterval(() => {
      ritualLaunchRemainingSec -= 1;
      if (ritualLaunchRemainingSec <= 0) {
        stopRitualCountdowns();
        confirmChecklistAndStart();
      } else {
        updateRitualCountdownUI();
      }
    }, 1000);
  }

  function syncRitualCountdownOnToggle() {
    const store = window.EdenStore;
    const resolvedTarget = resolveRitualTarget(ritualSessionTaskId);
    const task = resolvedTarget ? resolvedTarget.item : null;
    if (!task) return;
    const resolved = store.getRitualChecklistForTask(task);
    const allChecked = resolved.items.length > 0 && resolved.items.every(it => ritualCheckedIds.has(it.id));

    if (allChecked && ritualPhase !== 'launch') {
      startRitualLaunchCountdown();
    } else if (!allChecked && ritualPhase === 'launch') {
      startRitualPrepCountdown(false);
    }
  }

  function openPreSessionChecklist(taskId) {
    const resolvedTarget = resolveRitualTarget(taskId);
    if (!resolvedTarget) return;

    ritualSessionTaskId = resolvedTarget.targetKey;
    ritualCheckedIds.clear();

    if (!renderPreSessionChecklistModal()) return;
    window.EdenUI.openModal('#modal-pre-session-checklist');
    startRitualPrepCountdown(true);

    requestAnimationFrame(() => {
      const startBtn = $('#btn-ritual-confirm-start');
      if (startBtn) startBtn.focus();
    });
  }

  function closeChecklistModal() {
    stopRitualCountdowns();
    ritualPhase = 'idle';
    window.EdenUI.closeModal('#modal-pre-session-checklist');
    ritualCheckedIds.clear();
    ritualSessionTaskId = null;
  }

  function confirmChecklistAndStart() {
    const targetId = ritualSessionTaskId;
    closeChecklistModal();
    if (targetId !== null && targetId !== undefined) {
      openTimerWindow(targetId, true);
    }
  }

  function skipChecklistAndStart() {
    const targetId = ritualSessionTaskId;
    closeChecklistModal();
    if (targetId !== null && targetId !== undefined) {
      openTimerWindow(targetId, true);
    }
  }

  function renderRitualSettingsModal() {
    const store = window.EdenStore;
    const rituals = store.getFocusRituals();
    const bucketsEl = $('#ritual-settings-buckets');
    const titleEl = $('#ritual-editor-bucket-title');
    const countEl = $('#ritual-editor-bucket-count');
    const delTagBtn = $('#btn-ritual-delete-tag');
    const itemsEl = $('#ritual-editor-items-list');

    if (ritualEditorBucketKey !== 'default' && !rituals.tags[ritualEditorBucketKey]) {
      ritualEditorBucketKey = 'default';
    }

    const bucketList = [
      { key: 'default', label: 'Mặc định', count: rituals.default.length, isDefault: true },
      ...Object.entries(rituals.tags).map(([k, v]) => ({
        key: k,
        label: `#${v.label}`,
        count: (v.items || []).length,
        isDefault: false
      }))
    ];

    if (bucketsEl) {
      bucketsEl.innerHTML = bucketList.map(b => {
        const active = b.key === ritualEditorBucketKey;
        const cls = active
          ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] font-bold shadow-sm dark:shadow-none'
          : 'bg-[#F5F6F2] text-[#0D3B38] border-[#DCE5E2] hover:bg-[#E6F0EC] dark:bg-[#141D1B] dark:text-[#94A3B8] dark:border-[#2A3B38] dark:hover:text-[#F8FAFC]';
        return `
          <button type="button" data-act="ritual-select-bucket" data-key="${window.EdenUI.esc(b.key)}"
                  class="w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${cls}">
            <span class="truncate font-mono">${window.EdenUI.esc(b.label)}</span>
            <span class="rounded-md px-1.5 py-0.5 text-[10px] font-mono ${active ? 'bg-white/15 text-white dark:bg-black/15 dark:text-[#121817]' : 'bg-[#FFFFFF] text-[#52605D] dark:bg-[#1A2422] dark:text-[#94A3B8]'}">${b.count}</span>
          </button>
        `;
      }).join('');
    }

    const activeItems = ritualEditorBucketKey === 'default'
      ? rituals.default
      : (rituals.tags[ritualEditorBucketKey]?.items || []);
    const activeTitle = ritualEditorBucketKey === 'default'
      ? 'Checklist Mặc định (Default)'
      : `Checklist cho #${rituals.tags[ritualEditorBucketKey]?.label || ritualEditorBucketKey}`;

    if (titleEl) titleEl.textContent = activeTitle;
    if (countEl) countEl.textContent = `${activeItems.length} mục`;
    if (delTagBtn) {
      delTagBtn.classList.toggle('hidden', ritualEditorBucketKey === 'default');
    }

    const cdSec = rituals.countdownSec || 30;
    const cdInput = $('#ritual-countdown-input');
    if (cdInput) cdInput.value = cdSec;
    $$('.ritual-cd-preset').forEach(btn => {
      const active = Number(btn.dataset.sec) === cdSec;
      btn.className = `ritual-cd-preset rounded-lg border py-1 text-[11px] font-mono font-semibold transition ${active ? 'bg-[#0D3B38] text-white border-[#0D3B38] dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-[#2DD4BF] font-bold shadow-sm dark:shadow-none' : 'bg-[#FFFFFF] dark:bg-[#141D1B] text-[#52605D] dark:text-[#94A3B8] border-[#DCE5E2] dark:border-[#2A3B38] hover:border-[#0D3B38] dark:hover:border-[#2DD4BF]/50'}`;
    });

    if (itemsEl) {
      if (!activeItems.length) {
        itemsEl.innerHTML = `
          <div class="rounded-xl border border-dashed border-[#DCE5E2] dark:border-[#2A3B38] p-5 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">
            Chưa có đầu việc nào trong bộ này. Hãy thêm mục mới ở ô bên trên.
          </div>
        `;
      } else {
        itemsEl.innerHTML = activeItems.map((item, idx) => {
          const isEditing = ritualEditingItemId === item.id;
          return `
            <div draggable="${!isEditing}" data-drag-ritual="${window.EdenUI.esc(item.id)}"
                 class="flex items-center justify-between gap-2 rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/75 dark:bg-[#141D1B] p-2.5 text-xs transition">
              <div class="flex items-center gap-2 min-w-0 flex-1">
                <span class="text-[#94A3B8] dark:text-[#52605D] cursor-grab shrink-0" title="Kéo để sắp xếp">
                  <i data-lucide="grip-vertical" class="w-3.5 h-3.5"></i>
                </span>
                <span class="font-mono text-[10px] font-bold text-[#52605D] dark:text-[#94A3B8] w-4 shrink-0">${idx + 1}.</span>
                ${isEditing ? `
                  <input type="text" id="ritual-inline-edit-input" value="${window.EdenUI.esc(item.text)}" maxlength="140"
                         class="w-full min-w-0 rounded-lg border border-[#2DD4BF] bg-[#FFFFFF] dark:bg-[#121817] px-2 py-1 text-xs text-[#0D3B38] dark:text-[#F8FAFC] outline-none">
                ` : `
                  <span class="font-medium text-[#0D3B38] dark:text-[#F8FAFC] break-words flex-1">${window.EdenUI.esc(item.text)}</span>
                `}
              </div>

              <div class="flex items-center gap-1 shrink-0">
                ${isEditing ? `
                  <button type="button" data-act="ritual-save-edit-item" data-id="${window.EdenUI.esc(item.id)}" class="rounded-lg bg-[#0D3B38] text-white dark:bg-[#2DD4BF] dark:text-[#121817] px-2 py-1 text-[10px] font-bold">Lưu</button>
                  <button type="button" data-act="ritual-cancel-edit-item" class="rounded-lg px-2 py-1 text-[10px] font-semibold text-[#52605D] dark:text-[#94A3B8]">Hủy</button>
                ` : `
                  <button type="button" data-act="ritual-move-item" data-dir="-1" data-id="${window.EdenUI.esc(item.id)}" ${idx === 0 ? 'disabled' : ''} class="action-btn p-1 ${idx === 0 ? 'opacity-30 cursor-not-allowed' : ''}" title="Lên trên">
                    <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" data-act="ritual-move-item" data-dir="1" data-id="${window.EdenUI.esc(item.id)}" ${idx === activeItems.length - 1 ? 'disabled' : ''} class="action-btn p-1 ${idx === activeItems.length - 1 ? 'opacity-30 cursor-not-allowed' : ''}" title="Xuống dưới">
                    <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" data-act="ritual-start-edit-item" data-id="${window.EdenUI.esc(item.id)}" class="action-btn p-1" title="Sửa">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" data-act="ritual-delete-item" data-id="${window.EdenUI.esc(item.id)}" class="action-btn p-1 hover:text-[#E55353] dark:hover:text-[#F87171]" title="Xóa">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                `}
              </div>
            </div>
          `;
        }).join('');
      }
    }

    window.EdenUI.refreshLucideIcons();
  }

  function openRitualSettingsModal(initialBucketKey = null, returnToChecklist = false) {
    const store = window.EdenStore;
    ritualReturnToChecklist = !!returnToChecklist;
    ritualEditingItemId = null;
    if (ritualReturnToChecklist) {
      stopRitualCountdowns();
    }

    if (initialBucketKey && (initialBucketKey === 'default' || store.getFocusRituals().tags[store.normalizeTagKey(initialBucketKey)])) {
      ritualEditorBucketKey = initialBucketKey === 'default' ? 'default' : store.normalizeTagKey(initialBucketKey);
    } else if (!ritualEditorBucketKey) {
      ritualEditorBucketKey = 'default';
    }

    renderRitualSettingsModal();
    window.EdenUI.openModal('#modal-ritual-settings');
  }

  function closeRitualSettingsModal() {
    ritualEditingItemId = null;
    window.EdenUI.closeModal('#modal-ritual-settings');

    if (ritualReturnToChecklist && ritualSessionTaskId !== null) {
      ritualReturnToChecklist = false;
      const store = window.EdenStore;
      const newCd = store.getFocusRituals().countdownSec || 30;
      if (newCd !== ritualTotalSec) {
        ritualTotalSec = newCd;
        ritualRemainingSec = newCd;
      }
      renderPreSessionChecklistModal();
      const task = store.getTask(ritualSessionTaskId);
      const resolved = task ? store.getRitualChecklistForTask(task) : null;
      const allChecked = resolved && resolved.items.length > 0 && resolved.items.every(it => ritualCheckedIds.has(it.id));
      if (allChecked) {
        startRitualLaunchCountdown();
      } else {
        startRitualPrepCountdown(false);
      }
      requestAnimationFrame(() => {
        const startBtn = $('#btn-ritual-confirm-start');
        if (startBtn) startBtn.focus();
      });
    } else {
      ritualReturnToChecklist = false;
    }
  }

  // --- SPA MAIN VIEW ROUTER (WORKSPACE <-> STATS) ---
  let currentMainView = 'workspace';

  function getMainView() {
    return currentMainView;
  }

  function switchMainView(view = 'workspace', statsSubTab = null) {
    const targetView = view === 'stats' ? 'stats' : 'workspace';
    currentMainView = targetView;

    const elWorkspace = $('#view-workspace');
    const elStats = $('#view-stats');
    const elWsControls = $('#workspace-header-controls');
    const elFooterWs = $('#footer-workspace-hints');
    const elFooterStats = $('#footer-stats-hints');
    const elFooterSub = $('#footer-subtitle');
    const btnWs = $('#btn-main-view-workspace');
    const btnStats = $('#btn-main-view-stats');

    if (elWorkspace) elWorkspace.classList.toggle('hidden', targetView !== 'workspace');
    if (elStats) elStats.classList.toggle('hidden', targetView !== 'stats');
    if (elWsControls) elWsControls.classList.toggle('hidden', targetView !== 'workspace');
    if (elFooterWs) elFooterWs.classList.toggle('hidden', targetView !== 'workspace');
    if (elFooterStats) elFooterStats.classList.toggle('hidden', targetView !== 'stats');
    if (elFooterSub) {
      elFooterSub.textContent = targetView === 'stats' ? 'Productivity Analytics' : 'Tập trung & Lộ trình';
    }

    const activeCls = 'rounded-lg px-2.5 py-1 text-xs font-bold transition flex items-center gap-1 whitespace-nowrap bg-[#FFFFFF] text-[#0D3B38] border-b-2 border-[#2DD4BF] shadow-sm dark:bg-[#2DD4BF] dark:text-[#121817] dark:border-b-0 dark:shadow-none';
    const idleCls = 'rounded-lg px-2.5 py-1 text-xs font-semibold transition flex items-center gap-1 whitespace-nowrap text-[#52605D] hover:text-[#0D3B38] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]';
    if (btnWs) btnWs.className = targetView === 'workspace' ? activeCls : idleCls;
    if (btnStats) btnStats.className = targetView === 'stats' ? activeCls : idleCls;

    const mobileWsBtn = $('#btn-mobile-dock-workspace');
    const mobileStatsBtn = $('#btn-mobile-dock-stats');
    const mobileActiveCls = 'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#0D3B38] dark:text-[#2DD4BF] bg-[#E6F0EC] dark:bg-[#0D3B38] transition';
    const mobileIdleCls = 'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-[#52605D] dark:text-[#94A3B8] hover:text-[#0D3B38] dark:hover:text-[#F8FAFC] transition';
    if (mobileWsBtn) mobileWsBtn.className = targetView === 'workspace' ? mobileActiveCls : mobileIdleCls;
    if (mobileStatsBtn) mobileStatsBtn.className = targetView === 'stats' ? mobileActiveCls : mobileIdleCls;

    if (window.EdenUI) {
      if (typeof window.EdenUI.toggleStreakPopover === 'function') {
        window.EdenUI.toggleStreakPopover(false);
      }
      if (typeof window.EdenUI.toggleCultivationPopover === 'function') {
        window.EdenUI.toggleCultivationPopover(false);
      }
    }

    if (targetView === 'stats') {
      if (window.EdenStats && typeof window.EdenStats.onViewShown === 'function') {
        window.EdenStats.onViewShown(statsSubTab);
      }
    } else if (window.EdenUI && typeof window.EdenUI.refreshLucideIcons === 'function') {
      window.EdenUI.refreshLucideIcons();
    }

    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }

  function openStatsWindow(statsSubTab = null) {
    if ($('#view-stats')) {
      switchMainView('stats', statsSubTab);
      return;
    }
    if (ipcRenderer) {
      try {
        ipcRenderer.send('open-stats-window');
      } catch (err) {
        console.error('IPC Error:', err);
      }
    } else {
      window.open('statistics.html', '_blank', 'width=1100,height=700');
    }
  }

  // --- GOOGLE GEMINI AI CONFIGURATION ---
  const AI_KEY_STORAGE = 'eden_gemini_api_key';
  const WORKING_MODEL_STORAGE = 'eden_working_gemini_model';
  const GEMINI_MODEL = 'gemini-3.1-flash-lite-preview';

  // Clean obsolete cached models
  try {
    const cachedM = localStorage.getItem(WORKING_MODEL_STORAGE);
    if (cachedM && !cachedM.includes('gemini-3.1-flash-lite-preview')) {
      localStorage.removeItem(WORKING_MODEL_STORAGE);
    }
  } catch (e) {}

  function getGeminiApiKey() {
    if (typeof localStorage === 'undefined') return '';
    return (localStorage.getItem(AI_KEY_STORAGE) || '').trim();
  }

  function setGeminiApiKey(key) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AI_KEY_STORAGE, key.trim());
    }
  }

  function updateAIKeyStatusText(key) {
    const statusEl = $('#ai-key-status-text');
    if (!statusEl) return;
    if (key && key.trim().length > 10) {
      let modelNote = '';
      try {
        const m = localStorage.getItem(WORKING_MODEL_STORAGE);
        if (m) {
          const p = JSON.parse(m);
          if (p.model) modelNote = ` (${p.model})`;
        }
      } catch (e) {}
      statusEl.textContent = `✓ Đã cấu hình Key${modelNote}`;
      statusEl.className = 'font-bold text-[#0F766E] dark:text-[#2DD4BF]';
    } else {
      statusEl.textContent = 'Chưa cấu hình';
      statusEl.className = 'font-bold text-[#52605D] dark:text-[#94A3B8]';
    }
  }

  function openAISettingsModal() {
    const input = $('#input-gemini-key');
    const existingKey = getGeminiApiKey();
    if (input) {
      input.value = existingKey;
      input.type = 'password';
    }
    updateAIKeyStatusText(existingKey);
    window.EdenUI.openModal('#modal-ai-settings');
    if (input) {
      requestAnimationFrame(() => input.focus());
    }
  }

  function closeAISettingsModal() {
    window.EdenUI.closeModal('#modal-ai-settings');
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

  // --- QUICK CAPTURE (BRAIN DUMP / PARKING LOT) ---
  function openQuickCaptureModal() {
    if (ipcRenderer) {
      try {
        ipcRenderer.send('open-quick-capture-window');
        return;
      } catch (e) {}
    }
    const input = $('#quick-capture-input');
    if (input) input.value = '';
    window.EdenUI.openModal('#modal-quick-capture');
    setTimeout(() => {
      if (input) input.focus();
    }, 60);
  }

  function closeQuickCaptureModal() {
    window.EdenUI.closeModal('#modal-quick-capture');
  }

  function saveQuickCapture() {
    const input = $('#quick-capture-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) {
      closeQuickCaptureModal();
      return;
    }
    const item = window.EdenStore.addInboxItem(text);
    if (item) {
      if (window.EdenUI && window.EdenUI.expandInbox) {
        window.EdenUI.expandInbox();
      }
      window.EdenUI.showToast('Đã lưu vào Inbox', 'zap');
    }
    input.value = '';
    closeQuickCaptureModal();
  }

  // --- GLOBAL CLICK DISPATCHER ---
  function bindGlobalEvents() {
    document.addEventListener('click', e => {
      // Modal backdrop click to close
      if (e.target.id === 'modal-task') closeTaskModal();
      if (e.target.id === 'modal-habit') {
        editingHabitId = null;
        window.EdenUI.closeModal('#modal-habit');
      }
      if (e.target.id === 'modal-goals') closeGoalsModal();
      if (e.target.id === 'modal-goals-archive') closeGoalsArchiveModal();
      if (e.target.id === 'modal-phase') closePhaseModal();
      if (e.target.id === 'modal-confirm') closeConfirm();
      if (e.target.id === 'modal-stepper') window.EdenUI.closeModal('#modal-stepper');
      if (e.target.id === 'modal-ai-settings') closeAISettingsModal();
      if (e.target.id === 'modal-quick-capture') closeQuickCaptureModal();
      if (e.target.id === 'modal-pre-session-checklist') closeChecklistModal();
      if (e.target.id === 'modal-ritual-settings') closeRitualSettingsModal();
      if (e.target.id === 'modal-startup-briefing') closeStartupBriefingModal();
      if (e.target.id === 'modal-cultivation-breakthrough') closeCultivationBreakthroughModal();
      if (e.target.id === 'modal-theme-studio') closeThemeStudioModal();

      // Auto-close Streak & Cultivation Popovers when clicking outside
      const streakPopover = $('#streak-popover');
      if (streakPopover && !streakPopover.classList.contains('hidden') && !e.target.closest('#streak-widget-wrap')) {
        window.EdenUI.toggleStreakPopover(false);
      }
      const cultPopover = $('#cultivation-popover');
      if (cultPopover && !cultPopover.classList.contains('hidden') && !e.target.closest('#cultivation-widget-wrap')) {
        window.EdenUI.toggleCultivationPopover(false);
      }

      // Clear stale keyboard highlight on pointer click so focus ring/overlay only stay on hover or J/K keyboard nav
      $$('.is-keyboard-focused').forEach(el => el.classList.remove('is-keyboard-focused'));

      const btn = e.target.closest('[data-act]');
      if (!btn) return;

      const act = btn.dataset.act;
      const id = btn.dataset.id;
      const store = window.EdenStore;

      // Navigations
      if (act === 'nav') {
        store.navMonth(+btn.dataset.d);
      }
      else if (act === 'today') {
        store.goToday();
        window.EdenUI.showToast('Đã quay về hôm nay!');
      }
      else if (act === 'view') {
        store.setView(btn.dataset.v);
      }
      else if (act === 'select-wk') {
        store.setWeek(+btn.dataset.i);
      }
      else if (act === 'prev-wk') {
        const curWk = store.getState().wk;
        if (curWk > 0) store.setWeek(curWk - 1);
      }
      else if (act === 'next-wk') {
        const curWk = store.getState().wk;
        const totalWks = store.weeksInMonth(store.getState().y, store.getState().m).length;
        if (curWk < totalWks - 1) store.setWeek(curWk + 1);
      }

      // Stepper Roadmaps
      else if (act === 'open-stepper') {
        store.setActiveStepperGoal(id);
        window.EdenUI.renderStepperModal();
        window.EdenUI.openModal('#modal-stepper');
      }
      else if (act === 'switch-stepper-goal') {
        store.setActiveStepperGoal(id);
        window.EdenUI.renderStepperModal();
      }
      else if (act === 'set-stepper-view') {
        window.EdenUI.setStepperViewMode(btn.dataset.view);
      }
      else if (act === 'close-stepper-modal') {
        window.EdenUI.closeModal('#modal-stepper');
      }
      else if (act === 'add-stepper-task') {
        openTaskModal(null, '', false, store.getState().activeStepperGoal);
      }
      else if (act === 'add-phase') {
        openPhaseModal();
      }
      else if (act === 'add-phase-task') {
        openTaskModal(null, '', false, store.getState().activeStepperGoal, btn.dataset.phaseId || '');
      }
      else if (act === 'edit-phase') {
        const phase = store.getPhase(id);
        if (phase) {
          store.setActiveStepperGoal(phase.g);
          openPhaseModal(phase);
        }
      }
      else if (act === 'move-phase') {
        store.reorderPhase(id, +btn.dataset.dir);
      }
      else if (act === 'reorder-task') {
        const dir = +btn.dataset.dir;
        const task = store.getTask(id);
        const success = store.reorderGoalTask(+id, dir);
        if (success) {
          const dirText = dir < 0 ? 'lùi lên trước 1 bước' : 'tiến ra sau 1 bước';
          window.EdenUI.showToast(`Đã chuyển "${task?.title || 'bước'}" ${dirText}!`);
        }
      }
      else if (act === 'reorder-today') {
        const dir = +btn.dataset.dir;
        const task = store.getTask(id);
        const success = store.reorderTodayTask(+id, dir);
        if (success) {
          const dirText = dir < 0 ? 'lên trên' : 'xuống dưới';
          window.EdenUI.showToast(`Đã chuyển "${task?.title || 'nhiệm vụ'}" ${dirText}!`);
        }
      }
      else if (act === 'set-today-focus') {
        const task = store.getTask(id);
        const success = store.setTodayFocusTask(+id);
        if (success) {
          window.EdenUI.showToast(`🎯 Đã chọn "${task?.title || 'nhiệm vụ'}" làm Tiêu điểm chính!`);
        }
      }
      else if (act === 'cycle-priority') {
        const success = store.cycleTaskPriority(+id);
        if (success) {
          const task = store.getTask(id);
          window.EdenUI.showToast(`Mức ưu tiên của "${task?.title || 'nhiệm vụ'}": ${task?.priority}!`);
        }
      }
      else if (act === 'prompt-del-phase') {
        const phase = store.getPhase(id);
        if (!phase) return;
        openConfirm('Xóa giai đoạn', `Xóa giai đoạn "${phase.name}"? Các bước sẽ được giữ lại ở mục Chưa phân giai đoạn.`, () => {
          store.deletePhase(id);
          window.EdenUI.showToast('Đã xóa giai đoạn!');
        });
      }
      else if (act === 'close-phase-modal') closePhaseModal();
      else if (act === 'save-phase') savePhaseModal();

      // Task actions
      else if (act === 'add-task') {
        openTaskModal(null, btn.dataset.d || null, false, null, null, btn.dataset.startTime || null, btn.dataset.endTime || null);
      }
      else if (act === 'toggle-backlog') {
        if (window.EdenUI && window.EdenUI.toggleBacklog) {
          window.EdenUI.toggleBacklog();
        }
      }
      else if (act === 'open-quick-capture') {
        openQuickCaptureModal();
      }
      else if (act === 'close-quick-capture') {
        closeQuickCaptureModal();
      }
      else if (act === 'save-quick-capture') {
        saveQuickCapture();
      }
      else if (act === 'toggle-inbox') {
        if (window.EdenUI && window.EdenUI.toggleInbox) {
          window.EdenUI.toggleInbox();
        }
      }
      else if (act === 'convert-inbox') {
        const item = (store.getInbox ? store.getInbox() : (store.getState().inbox || [])).find(i => i.id === id);
        if (item) {
          openTaskModal(null, null, false, null, null, null, null, item.text, item.id);
        }
      }
      else if (act === 'del-inbox') {
        store.deleteInboxItem(id);
        window.EdenUI.showToast('Đã xóa khỏi Inbox');
      }
      else if (act === 'add-today-task') {
        pendingTop3FromNewTaskModal = false;
        openTaskModal(null, store.iso(new Date()), false);
      }
      else if (act === 'add-today-top3') {
        pendingTop3FromNewTaskModal = true;
        openTaskModal(null, store.iso(new Date()), false);
      }
      else if (act === 'open-top3-picker') {
        openTop3PickerModal();
      }
      else if (act === 'close-top3-picker') {
        closeTop3PickerModal();
      }
      else if (act === 'top3-picker-quick-add') {
        handleQuickCreateTop3();
      }
      else if (act === 'pick-top3-task') {
        handlePinTop3Request(+id, 'pin');
      }
      else if (act === 'toggle-top3') {
        handlePinTop3Request(+id, 'toggle');
      }
      else if (act === 'unpin-top3') {
        if (store.unpinTaskFromTop3(+id)) {
          window.EdenUI.showToast('Đã bỏ ghim khỏi Top 3 hôm nay');
        }
      }
      else if (act === 'reorder-top3') {
        store.reorderTop3Task(+id, +btn.dataset.dir);
      }
      else if (act === 'confirm-top3-swap') {
        const candId = +btn.dataset.candidateId;
        const repId = +btn.dataset.replaceId;
        const res = store.pinTaskToTop3(candId, repId);
        closeTop3SwapModal();
        if (res && res.ok) {
          window.EdenUI.showToast(`🔄 Đã đưa "${res.task?.title || 'nhiệm vụ'}" vào Top 3 (#${res.slot}/3)!`);
        }
      }
      else if (act === 'close-top3-swap') {
        closeTop3SwapModal();
      }
      else if (act === 'carry-top3-yesterday') {
        const res = store.carryYesterdayTop3ToToday();
        if (res && res.addedCount > 0) {
          window.EdenUI.showToast(`↩ Đã đưa ${res.addedCount} việc Top 3 hôm qua vào hôm nay!`);
        } else {
          window.EdenUI.showToast('Top 3 hôm nay đã đầy (3/3)!');
        }
      }
      else if (act === 'briefing-open-top3') {
        closeStartupBriefingModal();
        openTop3PickerModal();
      }
      else if (act === 'add-exam-task') {
        openTaskModal(null, '', true);
      }
      else if (act === 'schedule-task') {
        const task = store.getTask(id);
        if (task) {
          openTaskModal(task);
          if (!task.d) $('#f-d').value = store.iso(new Date());
          $('#f-d').focus();
        }
      }
      else if (act === 'open-timer') {
        openPreSessionChecklist(+id);
      }
      else if (act === 'open-habit-timer') {
        if (id) openPreSessionChecklist(`habit:${id}`);
      }
      else if (act === 'toggle-habit') {
        if (id && store.toggleHabitDay) {
          const targetDateStr = (window.EdenUI && window.EdenUI.getHabitsViewDateStr)
            ? window.EdenUI.getHabitsViewDateStr()
            : null;
          const todayEff = store.getEffectiveIsoDate ? store.getEffectiveIsoDate(new Date()) : store.iso(new Date());
          const dayLbl = (targetDateStr && targetDateStr !== todayEff) ? 'hôm qua' : 'hôm nay';
          const res = store.toggleHabitDay(id, targetDateStr);
          if (res && res.log && res.log.done) {
            window.EdenUI.showToast(`✓ Hoàn thành "${res.habit.title}" ${dayLbl}! (+20 Công khóa)`);
          }
        }
      }
      else if (act === 'toggle-habit-skip') {
        if (id && store.toggleHabitSkipDay) {
          const targetDateStr = (window.EdenUI && window.EdenUI.getHabitsViewDateStr)
            ? window.EdenUI.getHabitsViewDateStr()
            : null;
          const todayEff = store.getEffectiveIsoDate ? store.getEffectiveIsoDate(new Date()) : store.iso(new Date());
          const dayLbl = (targetDateStr && targetDateStr !== todayEff) ? 'hôm qua' : 'hôm nay';
          const res = store.toggleHabitSkipDay(id, targetDateStr);
          if (res && res.log) {
            window.EdenUI.showToast(res.log.skipped
              ? `☕ Đã xin nghỉ "${res.habit.title}" ${dayLbl} — chuỗi được bảo toàn!`
              : `Đã hủy nghỉ phép "${res.habit.title}" ${dayLbl}.`);
          }
        }
      }
      else if (act === 'open-habit-modal') {
        openHabitModal(null);
      }
      else if (act === 'edit-habit') {
        if (id) openHabitModal(id);
      }
      else if (act === 'close-habit-modal') {
        editingHabitId = null;
        window.EdenUI.closeModal('#modal-habit');
      }
      else if (act === 'save-habit') {
        saveHabitModal();
      }
      else if (act === 'delete-habit') {
        const h = editingHabitId && store.getHabit ? store.getHabit(editingHabitId) : null;
        if (!h) return;
        openConfirm('Xóa Thói quen', `Xóa thói quen "${h.title}" và toàn bộ lịch sử chuỗi của nó?`, () => {
          store.deleteHabit(h.id);
          editingHabitId = null;
          window.EdenUI.closeModal('#modal-habit');
          window.EdenUI.showToast('Đã xóa thói quen!');
        });
      }
      else if (act === 'step-habit-count') {
        const delta = Number(btn.dataset.delta) || 1;
        if (id && store.stepHabitCount) {
          const targetDateStr = (window.EdenUI && window.EdenUI.getHabitsViewDateStr)
            ? window.EdenUI.getHabitsViewDateStr()
            : null;
          const res = store.stepHabitCount(id, delta, targetDateStr);
          if (res && res.log && res.log.done && delta > 0 && res.log.count === res.habit.targetCount) {
            window.EdenUI.showToast(`✓ Đạt ${res.log.count}/${res.habit.targetCount} ${res.habit.unit} "${res.habit.title}"! (+20 Công khóa)`);
          } else if (res && res.log && !res.log.done && delta > 0 && res.habit.minCount > 0 && res.log.count === res.habit.minCount) {
            window.EdenUI.showToast(`✓ Đạt mốc tối thiểu ${res.log.count}/${res.habit.minCount} ${res.habit.unit} "${res.habit.title}"! (+10 Công khóa)`);
          }
        }
      }
      else if (act === 'edit-habit-count') {
        const h = id && store.getHabit ? store.getHabit(id) : null;
        const wrap = btn.closest(`[data-habit-count-wrap="${id}"]`);
        if (h && wrap) {
          const todayStr = (window.EdenUI && window.EdenUI.getHabitsViewDateStr)
            ? window.EdenUI.getHabitsViewDateStr()
            : (store.getEffectiveIsoDate ? store.getEffectiveIsoDate(new Date()) : store.iso(new Date()));
          const curCount = (h.logs && h.logs[todayStr]) ? (Number(h.logs[todayStr].count) || 0) : 0;
          wrap.innerHTML = `<input type="number" min="0" max="9999" value="${curCount}" class="w-12 rounded bg-[#FFFFFF] dark:bg-[#1A2422] border border-[#2DD4BF] px-1 py-0.5 text-center font-mono text-[10.5px] font-bold text-[#0D3B38] dark:text-[#F8FAFC] outline-none" />`;
          const inp = wrap.querySelector('input');
          if (inp) {
            let committed = false;
            const commit = () => {
              if (committed) return;
              committed = true;
              const nextVal = Number(inp.value);
              const res = store.setHabitCount(h.id, Number.isFinite(nextVal) ? nextVal : curCount, todayStr);
              if (res && res.log && res.log.done && curCount < res.habit.targetCount) {
                window.EdenUI.showToast(`✓ Đạt ${res.log.count}/${res.habit.targetCount} ${res.habit.unit} "${res.habit.title}"! (+20 Công khóa)`);
              } else if (res && res.log && !res.log.done && res.habit.minCount > 0 && res.log.count >= res.habit.minCount && curCount < res.habit.minCount) {
                window.EdenUI.showToast(`✓ Đạt mốc tối thiểu ${res.log.count}/${res.habit.minCount} ${res.habit.unit} "${res.habit.title}"! (+10 Công khóa)`);
              }
            };
            inp.addEventListener('keydown', ev => {
              if (ev.key === 'Enter') {
                ev.preventDefault();
                commit();
              } else if (ev.key === 'Escape') {
                ev.preventDefault();
                committed = true;
                window.EdenUI.renderHabitsWidget();
                window.EdenUI.refreshLucideIcons();
              }
            });
            inp.addEventListener('blur', commit);
            requestAnimationFrame(() => {
              inp.focus();
              inp.select();
            });
          }
        }
      }
      else if (act === 'habit-mode-toggle') {
        const nextMode = btn.dataset.mode;
        if (['check', 'count', 'timer'].includes(nextMode)) {
          habitTrackModeState = nextMode;
          renderHabitModalControls();
        }
      }
      else if (act === 'pick-habit-unit') {
        const unitInp = $('#h-unit');
        if (unitInp && btn.dataset.unit) {
          unitInp.value = btn.dataset.unit;
          unitInp.focus();
        }
      }
      else if (act === 'quick-seed-habit') {
        const title = btn.dataset.title || '';
        const mode = btn.dataset.mode || 'timer';
        const targetMin = Number(btn.dataset.min) || 0;
        const minMin = Number(btn.dataset.minMin) || 0;
        const targetCount = Number(btn.dataset.count) || 0;
        const minCount = Number(btn.dataset.minCount) || 0;
        const unit = btn.dataset.unit || '';
        const tag = btn.dataset.tag || '';
        const color = btn.dataset.color || '#10b981';
        if (title && store.addHabit) {
          store.addHabit({ title, trackMode: mode, targetMin, minMin, targetCount, minCount, unit, tag, color, freqType: 'daily' });
          window.EdenUI.showToast(`✨ Đã thêm thói quen "${title}"!`);
        }
      }
      else if (act === 'habit-freq-toggle') {
        habitFreqState = btn.dataset.freq === 'weekdays' ? 'weekdays' : 'daily';
        renderHabitModalControls();
      }
      else if (act === 'habit-day-btn') {
        const dow = Number(btn.dataset.dow);
        if (Number.isInteger(dow)) {
          if (habitSelectedDays.has(dow)) {
            if (habitSelectedDays.size > 1) habitSelectedDays.delete(dow);
          } else {
            habitSelectedDays.add(dow);
          }
          renderHabitModalControls();
        }
      }
      else if (act === 'habit-color-dot') {
        habitColorState = btn.dataset.color || '#10b981';
        renderHabitModalControls();
      }
      else if (act === 'toggle-habits-show-all') {
        if (window.EdenUI.toggleHabitsShowAll) {
          window.EdenUI.toggleHabitsShowAll();
        }
      }
      else if (act === 'toggle-habits-day-mode') {
        if (window.EdenUI.toggleHabitsDayMode) {
          window.EdenUI.toggleHabitsDayMode();
        }
      }
      else if (act === 'toggle-habits-cutoff-bar') {
        if (window.EdenUI.toggleHabitsCutoffBar) {
          window.EdenUI.toggleHabitsCutoffBar();
        }
      }
      else if (act === 'set-day-cutoff') {
        const hr = Number(btn.dataset.val);
        if (Number.isFinite(hr) && store.updateStreakSettings) {
          const updated = store.updateStreakSettings({ dayCutoffHour: hr });
          const label = `${String(updated.dayCutoffHour).padStart(2, '0')}:00`;
          window.EdenUI.showToast(updated.dayCutoffHour > 0
            ? `🌙 Đã đặt giờ sang ngày mới lúc ${label} (việc sau 00:00 vẫn tính cho ngày hôm trước)`
            : '🕒 Đã đặt giờ sang ngày mới về 00:00 chuẩn');
        }
      }
      else if (act === 'pick-task-tag') {
        const picked = btn.dataset.tag || '';
        const inputTag = $('#f-tag');
        if (inputTag) {
          const curKey = store.normalizeTagKey(inputTag.value);
          const nextKey = store.normalizeTagKey(picked);
          inputTag.value = curKey === nextKey ? '' : picked;
          renderTaskTagSuggestions();
        }
      }
      else if (act === 'toggle-ritual-item') {
        if (ritualCheckedIds.has(id)) ritualCheckedIds.delete(id);
        else ritualCheckedIds.add(id);
        renderPreSessionChecklistModal();
        syncRitualCountdownOnToggle();
      }
      else if (act === 'ritual-confirm-start') {
        confirmChecklistAndStart();
      }
      else if (act === 'ritual-skip-start') {
        skipChecklistAndStart();
      }
      else if (act === 'close-ritual-modal') {
        closeChecklistModal();
      }
      else if (act === 'open-ritual-settings') {
        openRitualSettingsModal('default', false);
      }
      else if (act === 'open-ritual-settings-from-checklist') {
        const resolvedTarget = resolveRitualTarget(ritualSessionTaskId);
        const task = resolvedTarget ? resolvedTarget.item : null;
        const resolved = task ? store.getRitualChecklistForTask(task) : { bucketKey: 'default' };
        openRitualSettingsModal(resolved.bucketKey, true);
      }
      else if (act === 'ritual-create-from-task-tag') {
        const tagName = btn.dataset.tag || '';
        const created = store.createRitualTag(tagName, true);
        if (created) {
          openRitualSettingsModal(created.key, true);
          window.EdenUI.showToast(`Đã tạo bộ Checklist riêng cho #${created.label}`);
        }
      }
      else if (act === 'close-ritual-settings') {
        closeRitualSettingsModal();
      }
      else if (act === 'ritual-select-bucket') {
        ritualEditorBucketKey = btn.dataset.key || 'default';
        ritualEditingItemId = null;
        renderRitualSettingsModal();
      }
      else if (act === 'ritual-create-tag') {
        const input = $('#ritual-new-tag-input');
        const created = store.createRitualTag(input ? input.value : '', false);
        if (created) {
          ritualEditorBucketKey = created.key;
          if (input) input.value = '';
          renderRitualSettingsModal();
          renderTaskTagSuggestions();
          window.EdenUI.showToast(`Đã tạo bộ Checklist #${created.label}`);
          setTimeout(() => { $('#ritual-new-item-input')?.focus(); }, 40);
        } else {
          window.EdenUI.showToast('Vui lòng nhập tên Tag hợp lệ!', '⚠️');
        }
      }
      else if (act === 'ritual-delete-tag') {
        if (ritualEditorBucketKey !== 'default') {
          const targetKey = ritualEditorBucketKey;
          const label = store.getFocusRituals().tags[targetKey]?.label || targetKey;
          openConfirm('Xóa bộ Checklist Tag', `Xóa bộ checklist riêng của #${label}? Task gắn tag này sẽ dùng bộ Mặc định.`, () => {
            store.deleteRitualTag(targetKey);
            ritualEditorBucketKey = 'default';
            renderRitualSettingsModal();
            window.EdenUI.showToast(`Đã xóa bộ #${label}`);
          });
        }
      }
      else if (act === 'ritual-add-item') {
        const input = $('#ritual-new-item-input');
        const added = store.addRitualItem(ritualEditorBucketKey, input ? input.value : '');
        if (added) {
          if (input) input.value = '';
          renderRitualSettingsModal();
        }
      }
      else if (act === 'ritual-start-edit-item') {
        ritualEditingItemId = id;
        renderRitualSettingsModal();
        setTimeout(() => {
          const editInput = $('#ritual-inline-edit-input');
          if (editInput) {
            editInput.focus();
            editInput.select();
          }
        }, 30);
      }
      else if (act === 'ritual-save-edit-item') {
        const editInput = $('#ritual-inline-edit-input');
        if (editInput && store.updateRitualItem(ritualEditorBucketKey, id, editInput.value)) {
          ritualEditingItemId = null;
          renderRitualSettingsModal();
        }
      }
      else if (act === 'ritual-cancel-edit-item') {
        ritualEditingItemId = null;
        renderRitualSettingsModal();
      }
      else if (act === 'ritual-delete-item') {
        store.deleteRitualItem(ritualEditorBucketKey, id);
        renderRitualSettingsModal();
      }
      else if (act === 'ritual-move-item') {
        const dir = Number(btn.dataset.dir) || -1;
        store.moveRitualItem(ritualEditorBucketKey, id, dir);
        renderRitualSettingsModal();
      }
      else if (act === 'ritual-set-countdown') {
        const sec = Number(btn.dataset.sec);
        if (Number.isFinite(sec)) {
          const saved = store.setRitualCountdownSec(sec);
          renderRitualSettingsModal();
          window.EdenUI.showToast(`Đã đặt đếm ngược chuẩn bị: ${saved}s`);
        }
      }
      else if (act === 'ritual-save-countdown') {
        const input = $('#ritual-countdown-input');
        const val = Number(input ? input.value : 30);
        if (Number.isFinite(val)) {
          const saved = store.setRitualCountdownSec(val);
          renderRitualSettingsModal();
          window.EdenUI.showToast(`Đã đặt đếm ngược chuẩn bị: ${saved}s`);
        }
      }
      else if (act === 'ritual-reset-default') {
        openConfirm('Khôi phục Focus Ritual mặc định', 'Thao tác này sẽ khôi phục các bộ Checklist Mặc định, #Coding và #English về mẫu ban đầu.', () => {
          store.resetFocusRitualsToDefault();
          ritualEditorBucketKey = 'default';
          ritualEditingItemId = null;
          renderRitualSettingsModal();
          window.EdenUI.showToast('Đã khôi phục mẫu Focus Ritual!');
        });
      }
      else if (act === 'edit-task') {
        const task = store.getTask(id);
        if (task) openTaskModal(task);
      }
      else if (act === 'cycle-task') {
        store.toggleTaskStatus(+id);
      }
      else if (act === 'prompt-del-task') {
        promptDeleteTask(+id || editingTaskId);
      }
      else if (act === 'close-task-modal') closeTaskModal();
      else if (act === 'save-task') saveTaskModal();
      else if (act === 'close-confirm') closeConfirm();

      // Goal & Archive actions
      else if (act === 'manage-goals') openGoalsModal();
      else if (act === 'close-goals-modal') closeGoalsModal();
      else if (act === 'open-goals-archive') openGoalsArchiveModal();
      else if (act === 'close-goals-archive') closeGoalsArchiveModal();
      else if (act === 'select-archive-goal') {
        archiveSelectedGoalId = id || null;
        renderGoalsArchiveModal();
      }
      else if (act === 'pick-archive-month') {
        archiveFilterYM = btn.dataset.ym || 'all';
        renderGoalsArchiveModal();
      }
      else if (act === 'pick-archive-timeliness') {
        archiveTimelinessFilter = btn.dataset.timeliness || 'all';
        renderGoalsArchiveModal();
      }
      else if (act === 'open-archive-goal-stepper') {
        if (id) {
          closeGoalsArchiveModal();
          store.setActiveStepperGoal(id);
          window.EdenUI.renderStepperModal();
          window.EdenUI.openModal('#modal-stepper');
        }
      }
      else if (act === 'save-goal') saveGoalForm();
      else if (act === 'edit-goal') {
        const g = store.getState().goals.find(x => x.id === id);
        if (g) {
          editingGoalId = g.id;
          $('#goal-form-title').textContent = 'Sửa Mục tiêu';
          $('#g-name').value = g.name;
          $('#g-outcome').value = g.outcome || '';
          $('#g-month').value = store.goalYM(g);
          $('#g-color').value = g.c;
          $('#btn-cancel-edit-goal').classList.remove('hidden');
        }
      }
      else if (act === 'cancel-edit-goal') resetGoalForm();
      else if (act === 'prompt-del-goal') {
        const g = store.getState().goals.find(x => x.id === id);
        if (!g) return;
        openConfirm('Xóa Mục tiêu', `Xóa mục tiêu "${g.name}" sẽ chuyển các bước sang Mục tiêu chung. Tiếp tục?`, () => {
          store.deleteGoal(id);
          renderGoalManagerList();
          window.EdenUI.showToast('Đã xóa mục tiêu!');
        });
      }

      // App Settings & Utilities
      else if (act === 'toggle-streak-popover') {
        if (window.EdenUI && window.EdenUI.toggleStreakPopover) {
          window.EdenUI.toggleStreakPopover();
        }
      }
      else if (act === 'toggle-cultivation-popover') {
        if (window.EdenUI && window.EdenUI.toggleCultivationPopover) {
          window.EdenUI.toggleCultivationPopover();
        }
      }
      else if (act === 'toggle-cultivation-quiet') {
        const quiet = store.toggleCultivationQuietMode();
        window.EdenUI.showToast(quiet ? '🔕 Đã bật Chế độ Tĩnh (tắt popup Đột phá)' : '✨ Đã bật hiệu ứng Đột phá cảnh giới');
      }
      else if (act === 'ascend-cultivation') {
        handleManualAscension();
      }
      else if (act === 'close-breakthrough-modal') {
        closeCultivationBreakthroughModal();
      }
      else if (act === 'set-streak-goal') {
        const val = Number(btn.dataset.val);
        if (val >= 1) {
          const prevSummary = store.calculateStreakSummary();
          store.updateStreakSettings({ dailyGoalMin: val });
          const nextSummary = store.calculateStreakSummary();
          const todayIso = store.getEffectiveIsoDate ? store.getEffectiveIsoDate(new Date()) : store.iso(new Date());
          try {
            if (!nextSummary.keptToday && localStorage.getItem('eden_streak_celebrated_date') === todayIso) {
              localStorage.removeItem('eden_streak_celebrated_date');
            }
          } catch (e) {}

          if (!prevSummary.keptToday && nextSummary.keptToday) {
            try {
              localStorage.setItem('eden_streak_celebrated_date', todayIso);
            } catch (e) {}
            window.EdenUI.showToast(`🔥 Mục tiêu ${val}p/ngày · Chuỗi ${nextSummary.currentStreak} ngày đã giữ hôm nay!`, 'flame');
          } else {
            window.EdenUI.showToast(`Đã đặt mục tiêu giữ chuỗi: ${val} phút/ngày (tính từ hôm nay)`);
          }
        }
      }
      else if (act === 'toggle-streak-rest') {
        const dow = Number(btn.dataset.val);
        const before = (store.getState().streakSettings?.restDays || []).length;
        const updated = store.toggleStreakRestDay(dow);
        if (updated.restDays.length === before && before >= 6) {
          window.EdenUI.showToast('Cần giữ ít nhất 1 ngày học mỗi tuần');
        }
      }
      else if (act === 'export') exportBackup();
      else if (act === 'import-trigger') $('#import-file').click();
      else if (act === 'switch-main-view') switchMainView(btn.dataset.view || 'workspace');
      else if (act === 'open-stats') openStatsWindow();
      else if (act === 'open-ai-settings') openAISettingsModal();
      else if (act === 'close-ai-settings') closeAISettingsModal();
      else if (act === 'open-theme-modal') openThemeStudioModal();
      else if (act === 'close-theme-modal') closeThemeStudioModal();
      else if (act === 'pick-theme-preset') {
        const chosenId = btn.dataset.id || 'eden';
        const appliedId = store.setThemePreset(chosenId);
        initTheme();
        const presetObj = window.EdenThemes ? window.EdenThemes.getPreset(appliedId) : null;
        window.EdenUI.showToast(presetObj ? `${presetObj.emoji} Đã áp dụng chủ đề ${presetObj.name}` : 'Đã đổi chủ đề giao diện');
      }
      else if (act === 'set-theme-mode') {
        const targetMode = btn.dataset.mode === 'light' ? 'light' : 'dark';
        store.setThemeMode(targetMode);
        initTheme();
        window.EdenUI.showToast(`Đã chuyển sang nền ${targetMode === 'dark' ? 'Tối' : 'Sáng'}`);
      }
      else if (act === 'toggle-seasonal-effects') {
        const curr = getThemeConfig().seasonalEffects;
        const nextVal = store.setSeasonalEffects(!curr);
        initTheme();
        window.EdenUI.showToast(nextVal ? '✨ Đã bật hiệu ứng không khí theo mùa' : 'Đã tắt hiệu ứng bay theo mùa');
      }
      else if (act === 'toggle-auto-seasonal') {
        const curr = getThemeConfig().autoSeasonalTheme;
        const nextVal = store.setAutoSeasonalTheme(!curr);
        initTheme();
        if (nextVal && window.EdenThemes) {
          const autoPreset = window.EdenThemes.getPreset(window.EdenThemes.detectSeasonalThemePreset(new Date()));
          window.EdenUI.showToast(`${autoPreset.emoji} Đã bật tự động theo mùa: ${autoPreset.name}`);
        } else {
          window.EdenUI.showToast('Đã tắt tự động theo mùa — giữ chủ đề bạn chọn');
        }
      }
      else if (act === 'open-palette') window.EdenShortcuts.openCommandPalette();
      else if (act === 'open-shortcuts-help') window.EdenShortcuts.openShortcutsHelp();
      else if (act === 'close-shortcuts-help') window.EdenShortcuts.closeShortcutsHelp();
      else if (act === 'close-browser-timer') closeBrowserTimerModal();
    });

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('message', e => {
        const msg = e && e.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'eden-close-timer') {
          closeBrowserTimerModal();
        } else if (msg.type === 'eden-timer-updated') {
          if (window.EdenStore && typeof window.EdenStore.load === 'function') {
            window.EdenStore.load();
          }
          if (window.EdenUI && typeof window.EdenUI.renderApp === 'function') {
            window.EdenUI.renderApp();
          }
        }
      });
    }

    // Double-click on Task Card opens edit modal directly
    document.addEventListener('dblclick', e => {
      const taskCardEl = e.target.closest('[data-task-card]');
      if (taskCardEl && !e.target.closest('button, [data-act]')) {
        const taskId = Number(taskCardEl.dataset.taskCard);
        const task = window.EdenStore.getTask(taskId);
        if (task) openTaskModal(task);
      }
    });

    // Form Events
    $('#theme-toggle').addEventListener('click', toggleTheme);
    $('#import-file').addEventListener('change', importBackup);
    $('#f-g').addEventListener('change', () => {
      const gid = $('#f-g').value;
      refreshPhaseSelect(gid, '');
      if (gid) {
        setModalTaskColor('', gid);
      } else {
        const currentColor = ($('#f-color') && $('#f-color').value) ? $('#f-color').value : '#10b981';
        setModalTaskColor(currentColor, '');
      }
      syncMilestoneModalConstraints(false);
    });

    const fIsExam = $('#f-is-exam');
    if (fIsExam) {
      fIsExam.addEventListener('change', () => {
        syncMilestoneModalConstraints(fIsExam.checked);
      });
    }

    const fDateInput = $('#f-d');
    if (fDateInput) {
      fDateInput.addEventListener('change', () => {
        if (!fIsExam?.checked && !$('#f-g')?.value && fDateInput.value && /^\d{4}-\d{2}/.test(fDateInput.value)) {
          modalTargetYM = fDateInput.value.slice(0, 7);
        }
      });
    }

    const archiveMonthFilter = $('#archive-month-filter');
    if (archiveMonthFilter) {
      archiveMonthFilter.addEventListener('change', () => {
        archiveFilterYM = archiveMonthFilter.value || 'all';
        renderGoalsArchiveModal();
      });
    }

    const archiveSearchInput = $('#archive-search-input');
    if (archiveSearchInput) {
      archiveSearchInput.addEventListener('input', () => {
        archiveSearchQuery = archiveSearchInput.value || '';
        renderGoalsArchiveModal();
      });
    }

    const colorPresets = $('#task-color-presets');
    if (colorPresets) {
      colorPresets.addEventListener('click', e => {
        // Disallow custom color if a goal is assigned
        if ($('#f-g').value) return;
        const dot = e.target.closest('.task-color-dot');
        if (dot) {
          const chosenColor = dot.dataset.color;
          setModalTaskColor(chosenColor, '');
        }
      });
    }

    const fColor = $('#f-color');
    if (fColor) {
      fColor.addEventListener('input', () => {
        // Disallow custom color if a goal is assigned
        if ($('#f-g').value) return;
        setModalTaskColor(fColor.value, '');
      });
    }

    const btnClearTime = $('#btn-clear-time');
    if (btnClearTime) {
      btnClearTime.addEventListener('click', () => {
        $('#f-time-start').value = '';
        $('#f-time-end').value = '';
      });
    }

    const fTimeStart = $('#f-time-start');
    const fTimeEnd = $('#f-time-end');
    const fMin = $('#f-min');

    function syncTimeDiff() {
      const s = fTimeStart ? fTimeStart.value : '';
      const e = fTimeEnd ? fTimeEnd.value : '';
      if (s && e) {
        const sM = store.timeStringToMinutes(s);
        const eM = store.timeStringToMinutes(e);
        if (sM !== null && eM !== null && eM > sM) {
          fMin.value = eM - sM;
        }
      } else if (s && !e && fMin) {
        const m = +fMin.value || 45;
        if (fTimeEnd) fTimeEnd.value = store.addMinutesToTimeString(s, m);
      }
    }

    if (fTimeStart) fTimeStart.addEventListener('change', syncTimeDiff);
    if (fTimeEnd) fTimeEnd.addEventListener('change', syncTimeDiff);
    if (fMin) {
      fMin.addEventListener('input', () => {
        const s = fTimeStart ? fTimeStart.value : '';
        const m = +fMin.value || 45;
        if (s && fTimeEnd) {
          fTimeEnd.value = store.addMinutesToTimeString(s, m);
        }
      });
    }

    const elFPriority = $('#f-priority');
    if (elFPriority) {
      elFPriority.addEventListener('change', () => {
        const p = elFPriority.value;
        const newMin = p === 'HARD' ? 90 : (p === 'EASY' ? 20 : 45);
        $('#f-min').value = newMin;
        const s = fTimeStart ? fTimeStart.value : '';
        if (s && fTimeEnd) {
          fTimeEnd.value = store.addMinutesToTimeString(s, newMin);
        }
      });
    }
    const btnConfirmAct = $('#btn-confirm-act');
    if (btnConfirmAct) {
      btnConfirmAct.addEventListener('click', () => {
        if (confirmCallback) confirmCallback();
        closeConfirm();
      });
    }

    const btnConfirmCancel = $('#btn-confirm-cancel');
    if (btnConfirmCancel) {
      btnConfirmCancel.addEventListener('click', closeConfirm);
    }

    // AI Settings Modal
    const btnToggleKey = $('#btn-toggle-key-visibility');
    const inputKey = $('#input-gemini-key');
    if (btnToggleKey && inputKey) {
      btnToggleKey.addEventListener('click', () => {
        inputKey.type = inputKey.type === 'password' ? 'text' : 'password';
      });
    }

    const btnCloseAi = $('#btn-close-ai-settings');
    if (btnCloseAi) {
      btnCloseAi.addEventListener('click', closeAISettingsModal);
    }

    const btnSaveAi = $('#btn-save-ai-key');
    if (btnSaveAi && inputKey) {
      btnSaveAi.addEventListener('click', () => {
        const val = inputKey.value.trim();
        if (!val) {
          window.EdenUI.showToast('Vui lòng nhập API Key!');
          return;
        }
        setGeminiApiKey(val);
        updateAIKeyStatusText(val);
        closeAISettingsModal();
        window.EdenUI.showToast('✨ Đã lưu Gemini API Key thành công!');
        if (window.EdenStats && typeof window.EdenStats.handleStoreUpdate === 'function') {
          window.EdenStats.handleStoreUpdate('AI_KEY_CHANGED');
        }
      });
    }

    const btnClearAi = $('#btn-clear-ai-key');
    if (btnClearAi && inputKey) {
      btnClearAi.addEventListener('click', () => {
        setGeminiApiKey('');
        inputKey.value = '';
        updateAIKeyStatusText('');
        window.EdenUI.showToast('Đã xóa API Key');
        if (window.EdenStats && typeof window.EdenStats.handleStoreUpdate === 'function') {
          window.EdenStats.handleStoreUpdate('AI_KEY_CHANGED');
        }
      });
    }

    const btnTestAi = $('#btn-test-ai-key');
    if (btnTestAi && inputKey) {
      btnTestAi.addEventListener('click', async () => {
        const val = inputKey.value.trim();
        if (!val) {
          window.EdenUI.showToast('Vui lòng nhập API Key để kiểm tra!');
          return;
        }
        btnTestAi.disabled = true;
        btnTestAi.innerHTML = `<span class="animate-spin inline-block w-3.5 h-3.5 border-2 border-[#0D3B38] dark:border-[#2DD4BF] border-t-transparent rounded-full mr-1"></span> Đang kiểm tra...`;
        try {
          const testRes = await testGeminiConnection(val);
          const modelName = testRes?.model || 'Gemini';
          window.EdenUI.showToast(`🎉 Kết nối Google Gemini API thành công! (Mô hình: ${modelName})`);
          updateAIKeyStatusText(val);
        } catch (err) {
          window.EdenUI.showToast(`❌ Kết nối thất bại: ${err.message}`);
        } finally {
          btnTestAi.disabled = false;
          btnTestAi.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]"></i> Kiểm tra kết nối`;
          window.EdenUI.refreshLucideIcons();
        }
      });
    }

    const inputHabitTitle = $('#h-title');
    if (inputHabitTitle) {
      inputHabitTitle.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveHabitModal();
        }
      });
    }
    const inputHabitColor = $('#h-color');
    if (inputHabitColor) {
      inputHabitColor.addEventListener('input', () => {
        habitColorState = inputHabitColor.value || '#10b981';
        renderHabitModalControls();
      });
    }

    // Top 3 Picker Search & Quick Add handlers
    const top3Search = $('#top3-picker-search');
    if (top3Search) {
      top3Search.addEventListener('input', e => {
        if (window.EdenUI && window.EdenUI.renderTop3PickerModal) {
          window.EdenUI.renderTop3PickerModal(e.target.value);
        }
      });
    }
    const top3QuickInput = $('#top3-picker-quick-input');
    if (top3QuickInput) {
      top3QuickInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleQuickCreateTop3();
        }
      });
    }
    const top3PickerModal = $('#modal-top3-picker');
    if (top3PickerModal) {
      top3PickerModal.addEventListener('click', e => {
        if (e.target === top3PickerModal) closeTop3PickerModal();
      });
    }
    const top3SwapModal = $('#modal-top3-swap');
    if (top3SwapModal) {
      top3SwapModal.addEventListener('click', e => {
        if (e.target === top3SwapModal) closeTop3SwapModal();
      });
    }

    // Quick Capture Input keydown handler
    const inputQuick = $('#quick-capture-input');
    if (inputQuick) {
      inputQuick.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveQuickCapture();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeQuickCaptureModal();
        }
      });
    }

    // Tag input sync with quick chips
    const fTagInput = $('#f-tag');
    if (fTagInput) {
      fTagInput.addEventListener('input', renderTaskTagSuggestions);
    }

    // Ritual Settings CRUD keyboard & drag-reorder handlers
    const ritualNewItemInput = $('#ritual-new-item-input');
    if (ritualNewItemInput) {
      ritualNewItemInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const added = store.addRitualItem(ritualEditorBucketKey, ritualNewItemInput.value);
          if (added) {
            ritualNewItemInput.value = '';
            renderRitualSettingsModal();
          }
        }
      });
    }

    const ritualNewTagInput = $('#ritual-new-tag-input');
    if (ritualNewTagInput) {
      ritualNewTagInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const created = store.createRitualTag(ritualNewTagInput.value, false);
          if (created) {
            ritualEditorBucketKey = created.key;
            ritualNewTagInput.value = '';
            renderRitualSettingsModal();
            window.EdenUI.showToast(`Đã tạo bộ Checklist #${created.label}`);
            setTimeout(() => { $('#ritual-new-item-input')?.focus(); }, 40);
          }
        }
      });
    }

    const ritualCountdownInput = $('#ritual-countdown-input');
    if (ritualCountdownInput) {
      ritualCountdownInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const saved = store.setRitualCountdownSec(ritualCountdownInput.value);
          renderRitualSettingsModal();
          window.EdenUI.showToast(`Đã đặt đếm ngược chuẩn bị: ${saved}s`);
        }
      });
    }

    const ritualItemsList = $('#ritual-editor-items-list');
    if (ritualItemsList) {
      ritualItemsList.addEventListener('keydown', e => {
        if (e.target && e.target.id === 'ritual-inline-edit-input') {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (ritualEditingItemId && store.updateRitualItem(ritualEditorBucketKey, ritualEditingItemId, e.target.value)) {
              ritualEditingItemId = null;
              renderRitualSettingsModal();
            }
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            ritualEditingItemId = null;
            renderRitualSettingsModal();
          }
        }
      });

      let dragRitualId = null;
      ritualItemsList.addEventListener('dragstart', e => {
        const row = e.target.closest('[data-drag-ritual]');
        if (!row) return;
        e.stopPropagation();
        dragRitualId = row.dataset.dragRitual;
        e.dataTransfer.effectAllowed = 'move';
        row.classList.add('opacity-50');
      });
      ritualItemsList.addEventListener('dragend', e => {
        const row = e.target.closest('[data-drag-ritual]');
        if (row) row.classList.remove('opacity-50');
        dragRitualId = null;
      });
      ritualItemsList.addEventListener('dragover', e => {
        const row = e.target.closest('[data-drag-ritual]');
        if (row && dragRitualId && row.dataset.dragRitual !== dragRitualId) {
          e.preventDefault();
          e.stopPropagation();
        }
      });
      ritualItemsList.addEventListener('drop', e => {
        const targetRow = e.target.closest('[data-drag-ritual]');
        if (!targetRow || !dragRitualId) return;
        e.preventDefault();
        e.stopPropagation();
        const targetId = targetRow.dataset.dragRitual;
        if (targetId && targetId !== dragRitualId) {
          const rows = Array.from(ritualItemsList.querySelectorAll('[data-drag-ritual]')).map(el => el.dataset.dragRitual);
          const fromIdx = rows.indexOf(dragRitualId);
          const toIdx = rows.indexOf(targetId);
          if (fromIdx !== -1 && toIdx !== -1) {
            const [moved] = rows.splice(fromIdx, 1);
            rows.splice(toIdx, 0, moved);
            store.reorderRitualItems(ritualEditorBucketKey, rows);
            renderRitualSettingsModal();
          }
        }
        dragRitualId = null;
      });
    }

    // Keyboard support for Pre-session Checklist Modal (1..9 quick toggle, Enter start)
    document.addEventListener('keydown', e => {
      const checklistModal = $('#modal-pre-session-checklist');
      const settingsModal = $('#modal-ritual-settings');
      const confirmModal = $('#modal-confirm');
      if (!checklistModal || checklistModal.classList.contains('hidden')) return;
      if (settingsModal && !settingsModal.classList.contains('hidden')) return;
      if (confirmModal && !confirmModal.classList.contains('hidden')) return;

      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const task = store.getTask(ritualSessionTaskId);
        if (!task) return;
        const resolved = store.getRitualChecklistForTask(task);
        const item = resolved.items[Number(e.key) - 1];
        if (item) {
          if (ritualCheckedIds.has(item.id)) ritualCheckedIds.delete(item.id);
          else ritualCheckedIds.add(item.id);
          renderPreSessionChecklistModal();
          syncRitualCountdownOnToggle();
        }
      } else if (e.key === 'Enter') {
        const activeAct = document.activeElement?.dataset?.act;
        if (activeAct === 'open-ritual-settings-from-checklist' || activeAct === 'close-ritual-modal' || activeAct === 'ritual-create-from-task-tag' || activeAct === 'toggle-ritual-item') {
          return;
        }
        e.preventDefault();
        if (activeAct === 'ritual-skip-start') skipChecklistAndStart();
        else confirmChecklistAndStart();
      }
    });
  }

  // --- KANBAN, TIMELINE & TODAY FOCUS DRAG & DROP ---
  function initDragAndDrop() {
    let draggedTaskId = null;
    let currentDropzone = null;
    let draggedTodayId = null;
    let currentTodayDrop = null;
    let draggedTop3Id = null;
    let currentTop3Drop = null;

    document.addEventListener('dragstart', e => {
      // 0. Drag for Top 3 Slots reordering
      const top3El = e.target.closest('[data-drag-top3]');
      if (top3El) {
        draggedTop3Id = +top3El.dataset.dragTop3;
        e.dataTransfer.setData('application/top3-task-id', top3El.dataset.dragTop3);
        e.dataTransfer.effectAllowed = 'move';
        requestAnimationFrame(() => {
          top3El.classList.add('opacity-40');
        });
        return;
      }

      // 1. Drag for Today Focus reordering
      const todayEl = e.target.closest('[data-drag-today]');
      if (todayEl) {
        draggedTodayId = +todayEl.dataset.dragToday;
        e.dataTransfer.setData('application/today-task-id', todayEl.dataset.dragToday);
        e.dataTransfer.effectAllowed = 'move';
        requestAnimationFrame(() => {
          todayEl.classList.add('opacity-40');
        });
        return;
      }

      // 2. Drag for Calendar / Timeline schedule
      const chip = e.target.closest('[data-drag]');
      if (chip) {
        draggedTaskId = +chip.dataset.drag;
        e.dataTransfer.setData('text/plain', chip.dataset.drag);
        e.dataTransfer.effectAllowed = 'move';
        requestAnimationFrame(() => {
          chip.classList.add('drag-ghost');
        });
      }
    });

    document.addEventListener('dragend', e => {
      const top3El = e.target.closest('[data-drag-top3]');
      if (top3El) top3El.classList.remove('opacity-40');
      if (currentTop3Drop) {
        currentTop3Drop.classList.remove('ring-2', 'ring-amber-400');
        currentTop3Drop = null;
      }
      draggedTop3Id = null;
      $$('[data-drag-top3]').forEach(el => el.classList.remove('opacity-40', 'ring-2', 'ring-amber-400'));

      const todayEl = e.target.closest('[data-drag-today]');
      if (todayEl) {
        todayEl.classList.remove('opacity-40');
      }
      if (currentTodayDrop) {
        currentTodayDrop.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-500/10');
        currentTodayDrop = null;
      }
      $$('[data-drag-today]').forEach(el => el.classList.remove('opacity-40', 'ring-2', 'ring-emerald-500', 'bg-emerald-500/10'));

      const chip = e.target.closest('[data-drag]');
      if (chip) {
        chip.classList.remove('drag-ghost');
      }
      if (currentDropzone) {
        currentDropzone.classList.remove('drop-over');
        currentDropzone = null;
      }
      $$('.drop-over').forEach(el => el.classList.remove('drop-over'));
    });

    document.addEventListener('dragover', e => {
      // 0. Dragover for Top 3 Slots
      const top3Drop = e.target.closest('[data-drag-top3]');
      if (top3Drop && draggedTop3Id && +top3Drop.dataset.dragTop3 !== draggedTop3Id) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (currentTop3Drop !== top3Drop) {
          if (currentTop3Drop) currentTop3Drop.classList.remove('ring-2', 'ring-amber-400');
          currentTop3Drop = top3Drop;
          currentTop3Drop.classList.add('ring-2', 'ring-amber-400');
        }
        return;
      }

      // 1. Dragover for Today Focus item
      const todayDrop = e.target.closest('[data-drag-today]');
      if (todayDrop && draggedTodayId && +todayDrop.dataset.dragToday !== draggedTodayId) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (currentTodayDrop !== todayDrop) {
          if (currentTodayDrop) currentTodayDrop.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-500/10');
          currentTodayDrop = todayDrop;
          currentTodayDrop.classList.add('ring-2', 'ring-emerald-500', 'bg-emerald-500/10');
        }
        return;
      }

      // 2. Dragover for Calendar / Timeline dropzone
      const dropzone = e.target.closest('[data-drop]');
      if (dropzone) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (currentDropzone !== dropzone) {
          if (currentDropzone) currentDropzone.classList.remove('drop-over');
          currentDropzone = dropzone;
          currentDropzone.classList.add('drop-over');
        }
      }
    });

    document.addEventListener('dragleave', e => {
      const top3Drop = e.target.closest('[data-drag-top3]');
      if (top3Drop && (!e.relatedTarget || !top3Drop.contains(e.relatedTarget))) {
        top3Drop.classList.remove('ring-2', 'ring-amber-400');
        if (currentTop3Drop === top3Drop) currentTop3Drop = null;
      }

      const todayDrop = e.target.closest('[data-drag-today]');
      if (todayDrop && (!e.relatedTarget || !todayDrop.contains(e.relatedTarget))) {
        todayDrop.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-500/10');
        if (currentTodayDrop === todayDrop) currentTodayDrop = null;
      }

      const dropzone = e.target.closest('[data-drop]');
      if (dropzone && (!e.relatedTarget || !dropzone.contains(e.relatedTarget))) {
        dropzone.classList.remove('drop-over');
        if (currentDropzone === dropzone) currentDropzone = null;
      }
    });

    document.addEventListener('drop', e => {
      // 0. Drop onto Top 3 Slot (reorder Top 3)
      const top3Drop = e.target.closest('[data-drag-top3]');
      if (top3Drop && draggedTop3Id) {
        e.preventDefault();
        top3Drop.classList.remove('ring-2', 'ring-amber-400');
        currentTop3Drop = null;
        const targetId = +top3Drop.dataset.dragTop3;
        if (targetId && targetId !== draggedTop3Id && window.EdenStore.swapTop3Tasks) {
          if (window.EdenStore.swapTop3Tasks(draggedTop3Id, targetId)) {
            window.EdenUI.showToast('🎯 Đã sắp xếp lại Top 3 hôm nay!');
          }
        }
        draggedTop3Id = null;
        return;
      }

      // 1. Drop onto Today Focus item (reordering)
      const todayDrop = e.target.closest('[data-drag-today]');
      if (todayDrop && draggedTodayId) {
        e.preventDefault();
        todayDrop.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-500/10');
        currentTodayDrop = null;
        const targetId = +todayDrop.dataset.dragToday;
        if (targetId && targetId !== draggedTodayId) {
          const success = window.EdenStore.swapTodayTasks(draggedTodayId, targetId);
          if (success) {
            window.EdenUI.showToast('🎯 Đã sắp xếp lại thứ tự ưu tiên hôm nay!');
          }
        }
        draggedTodayId = null;
        return;
      }

      // 2. Drop onto Calendar / Timeline dropzone
      if (currentDropzone) {
        currentDropzone.classList.remove('drop-over');
        currentDropzone = null;
      }
      $$('.drop-over').forEach(el => el.classList.remove('drop-over'));

      const dropzone = e.target.closest('[data-drop]');
      if (!dropzone) return;

      e.preventDefault();

      const taskId = +e.dataTransfer.getData('text/plain') || draggedTaskId;
      const targetDate = dropzone.dataset.drop;
      const targetTime = dropzone.dataset.dropTime !== undefined ? dropzone.dataset.dropTime : null;

      if (taskId && targetDate) {
        const moved = window.EdenStore.moveTaskDate(taskId, targetDate, targetTime);
        if (!moved) {
          window.EdenUI.showToast('Không thể chuyển cột mốc sang tháng khác — phải xử lý xong trong tháng!', '⚠️');
          return;
        }
        const timeMsg = targetTime ? ` lúc ${targetTime}` : '';
        window.EdenUI.showToast(`Đã chuyển task sang ngày ${window.EdenUI.fmt(new Date(targetDate + 'T00:00:00'))}${timeMsg}`);
      }
    });
  }

  // --- STORE SUBSCRIPTION ---
  let lastCultivationXpSnapshot = null;

  function openTop3PickerModal() {
    const search = $('#top3-picker-search');
    const quick = $('#top3-picker-quick-input');
    if (search) search.value = '';
    if (quick) quick.value = '';
    if (window.EdenUI && window.EdenUI.renderTop3PickerModal) {
      window.EdenUI.renderTop3PickerModal('');
    }
    window.EdenUI.openModal('#modal-top3-picker');
    setTimeout(() => {
      if (quick) quick.focus();
    }, 40);
  }

  function closeTop3PickerModal() {
    window.EdenUI.closeModal('#modal-top3-picker');
  }

  function openTop3SwapModal(candidateTaskId) {
    if (window.EdenUI && window.EdenUI.renderTop3SwapModal) {
      window.EdenUI.renderTop3SwapModal(candidateTaskId);
    }
    window.EdenUI.openModal('#modal-top3-swap');
  }

  function closeTop3SwapModal() {
    window.EdenUI.closeModal('#modal-top3-swap');
  }

  function handlePinTop3Request(taskId, mode = 'pin') {
    const store = window.EdenStore;
    if (!store || typeof store.toggleTaskInTodayTop3 !== 'function') return false;
    const res = mode === 'toggle'
      ? store.toggleTaskInTodayTop3(taskId)
      : store.pinTaskToTop3(taskId);
    if (!res) return false;

    if (res.action === 'unpinned') {
      window.EdenUI.showToast('Đã bỏ ghim khỏi Top 3 hôm nay');
      return true;
    }
    if (res.ok) {
      const summary = store.getTodayTop3();
      const pickerOpen = $('#modal-top3-picker') && !$('#modal-top3-picker').classList.contains('hidden');
      if (pickerOpen) {
        if (summary.isFull) {
          closeTop3PickerModal();
          window.EdenUI.showToast('✅ Đã chốt đủ 3 Việc Quan Trọng Nhất hôm nay!');
          return true;
        }
        window.EdenUI.renderTop3PickerModal($('#top3-picker-search')?.value || '');
      }
      window.EdenUI.showToast(`🎯 Đã ghim vào Top 3 (#${res.slot}/3)!`);
      return true;
    }
    if (res.reason === 'full') {
      closeTop3PickerModal();
      openTop3SwapModal(taskId);
      return false;
    }
    if (res.reason === 'milestone_month_mismatch') {
      window.EdenUI.showToast(res.message || 'Cột mốc thuộc tháng khác, không thể chuyển vào hôm nay!', '⚠️');
    }
    return false;
  }

  function handleQuickCreateTop3() {
    const store = window.EdenStore;
    const input = $('#top3-picker-quick-input');
    const title = (input ? input.value : '').trim();
    if (!title) return;
    const created = store.createTask({
      title,
      d: store.iso(new Date()),
      min: 45,
      priority: 'MEDIUM',
      s: 'todo'
    });
    if (!created) return;
    if (input) input.value = '';
    handlePinTop3Request(created.id, 'pin');
  }

  function checkTop3WinCelebration() {
    const store = window.EdenStore;
    if (!store || typeof store.computeTop3StreakSummary !== 'function') return;
    const w = store.computeTop3StreakSummary();
    if (!w || !w.todayIsWin) return;
    try {
      if (localStorage.getItem('eden_top3_win_celebrated_date') !== w.todayIso) {
        localStorage.setItem('eden_top3_win_celebrated_date', w.todayIso);
        window.EdenUI.showToast(`🏆 Toàn thắng 3/3 việc cốt lõi hôm nay! (Chuỗi 3/3: ${w.currentWinStreak} ngày)`, 'trophy');
      }
    } catch (e) {}
  }

  function checkStreakMilestoneCelebration() {
    const store = window.EdenStore;
    if (!store || typeof store.calculateStreakSummary !== 'function') return;
    const s = store.calculateStreakSummary();
    if (!s.keptToday) return;
    const todayIso = store.getEffectiveIsoDate ? store.getEffectiveIsoDate(new Date()) : store.iso(new Date());
    try {
      if (localStorage.getItem('eden_streak_celebrated_date') !== todayIso) {
        localStorage.setItem('eden_streak_celebrated_date', todayIso);
        window.EdenUI.showToast(`🔥 Chuỗi ${s.currentStreak} ngày đã được giữ cho hôm nay!`, 'flame');
      }
    } catch (e) {}
  }

  function openCultivationBreakthroughModal(summary, prevRealm) {
    const modal = $('#modal-cultivation-breakthrough');
    if (!modal || !summary) return;
    const store = window.EdenStore;
    const esc = window.EdenUI.esc;

    const emblemWrap = $('#breakthrough-emblem-wrap');
    if (emblemWrap && window.EdenUI.renderCultivationEmblemSvg) {
      emblemWrap.innerHTML = window.EdenUI.renderCultivationEmblemSvg(summary.realm.id, summary.realm.theme, 'lg', true, 'ceremony');
    }

    const isAscension = summary.realm.id === 'chan_tien';
    const kickerEl = $('#breakthrough-kicker');
    if (kickerEl) {
      kickerEl.textContent = prevRealm
        ? `${prevRealm.name} → ${summary.realm.name}`
        : (isAscension ? 'Phi Thăng Thành Tiên' : `Độ Kiếp ${summary.realm.name}`);
    }

    const titleEl = $('#breakthrough-title');
    if (titleEl) {
      titleEl.textContent = isAscension
        ? `Phi Thăng ${summary.realm.name} · ${summary.subStageLabel}!`
        : `Độ Kiếp Thành Công: ${summary.realm.name} · ${summary.subStageLabel}!`;
    }

    const subtitleEl = $('#breakthrough-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent = isAscension
        ? `Chúc mừng Đạo hữu vượt qua Đại Độ Kiếp, chính thức bước vào hàng ${summary.realm.name}. ${summary.realm.tagline}.`
        : `Chúc mừng Đạo hữu đã tự tay phá giải Bình Cảnh. ${summary.realm.tagline}.`;
    }

    const summaryEl = $('#breakthrough-summary');
    if (summaryEl) {
      const mTrial = summary.monthlyTrial;
      summaryEl.innerHTML = `
        <div class="flex items-center justify-between gap-2 font-mono tabular-nums">
          <span class="text-[#52605D] dark:text-[#94A3B8]">Tổng Tu Vi tích lũy</span>
          <span class="font-bold text-[#0D3B38] dark:text-[#2DD4BF]">${summary.totalXp.toLocaleString('vi-VN')} Tu Vi</span>
        </div>
        <div class="flex items-center justify-between gap-2 font-mono tabular-nums">
          <span class="text-[#52605D] dark:text-[#94A3B8]">Thí luyện tháng</span>
          <span class="font-bold text-[#0D3B38] dark:text-[#F8FAFC]">${esc(mTrial.currentRank.fullName)} (${mTrial.monthlyXp.toLocaleString('vi-VN')} đ)</span>
        </div>
        <div class="flex items-center justify-between gap-2 font-mono tabular-nums">
          <span class="text-[#52605D] dark:text-[#94A3B8]">Chiến công đột phá</span>
          <span class="font-semibold">${summary.stats.completedGoals} Mục tiêu · ${summary.stats.hardTasks} HARD</span>
        </div>
      `;
    }

    modal.classList.remove('hidden', 'opacity-0');
    modal.classList.add('flex', 'opacity-100');
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('scale-95', 'opacity-0');
      box.classList.add('scale-100', 'opacity-100');
    }
    window.EdenUI.refreshLucideIcons();
  }

  function closeCultivationBreakthroughModal() {
    const modal = $('#modal-cultivation-breakthrough');
    if (!modal) return;
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('scale-100', 'opacity-100');
      box.classList.add('scale-95', 'opacity-0');
    }
    modal.classList.add('hidden', 'opacity-0');
    modal.classList.remove('flex', 'opacity-100');
  }

  function handleManualAscension() {
    const store = window.EdenStore;
    if (!store || typeof store.ascendCultivationRealm !== 'function') return false;
    const res = store.ascendCultivationRealm();
    if (!res || !res.success) {
      window.EdenUI.showToast('Chưa đủ Tu Vi hoặc Điều kiện để Độ Kiếp!', '⚠️');
      return false;
    }
    return true;
  }

  function checkCultivationProgress(suppressXpToast = false) {
    const store = window.EdenStore;
    if (!store || typeof store.getCultivationSummary !== 'function') return;
    const summary = store.getCultivationSummary();
    const prevXp = lastCultivationXpSnapshot;
    const xpDelta = typeof prevXp === 'number' ? (summary.totalXp - prevXp) : 0;
    lastCultivationXpSnapshot = summary.totalXp;

    if (summary.isReadyToAscend && summary.nextRealm) {
      if (summary.lastNotifiedReadyRealmId !== summary.nextRealm.id) {
        store.markRealmCelebrated(undefined, summary.stageKey, summary.nextRealm.id);
        if (!suppressXpToast) {
          window.EdenUI.showToast(`⚡ Đủ điều kiện! Bấm "${summary.ascendActionLabel}" trong Động Phủ để lên cấp!`, 'sparkles');
        }
        return;
      }
    } else if (summary.lastNotifiedReadyRealmId) {
      store.markRealmCelebrated(undefined, undefined, null);
    }

    if (summary.stageKey !== summary.lastNotifiedStageKey && xpDelta > 0) {
      store.markRealmCelebrated(summary.realm.id, summary.stageKey);
      if (!suppressXpToast) {
        window.EdenUI.showToast(`✨ Tu vi tinh tiến: ${summary.realm.name} · ${summary.subStageLabel} (+${xpDelta} Tu Vi)`);
      }
      return;
    }

    if (xpDelta > 0 && !suppressXpToast) {
      window.EdenUI.showToast(`+${xpDelta} Tu Vi · ${summary.realm.shortName} ${summary.subStageLabel}`);
    }
  }

  function initStoreListener() {
    window.EdenStore.subscribe((state, changeType, detail) => {
      if (changeType === 'EXTERNAL_SYNC' || changeType === 'THEME_CHANGE' || changeType === 'DATA_IMPORTED') {
        initTheme();
      }
      if (window.EdenStats && typeof window.EdenStats.handleStoreUpdate === 'function') {
        if (!['TASK_FOCUS_CHANGE', 'FOCUS_RITUALS_UPDATED', 'NAV_CHANGE'].includes(changeType)) {
          window.EdenStats.handleStoreUpdate(changeType, detail);
        }
      }

      // 1. Optimistic fine-grained update when only toggling task status
      if (changeType === 'TASK_STATUS_TOGGLED') {
        const { task, newStatus } = detail;
        window.EdenUI.patchTaskCardStatus(task.id, newStatus);
        window.EdenUI.renderTodayFocus();
        window.EdenUI.renderMilestonesWidget();
        window.EdenUI.renderGoalsOverview();
        window.EdenUI.renderStreakWidget();
        if (window.EdenUI.renderCultivationWidget) {
          window.EdenUI.renderCultivationWidget();
        }

        const stepperModal = document.querySelector('#modal-stepper');
        if (stepperModal && !stepperModal.classList.contains('hidden')) {
          window.EdenUI.renderStepperModal();
        }
        const archiveModal = document.querySelector('#modal-goals-archive');
        if (archiveModal && !archiveModal.classList.contains('hidden')) {
          renderGoalsArchiveModal();
        }
        let customToastShown = false;
        const viewedYM = window.EdenStore.currentYM();
        if (newStatus === 'done' && task.g) {
          const gObj = state.goals.find(g => g.id === task.g);
          if (gObj) {
            const gYM = window.EdenStore.goalYM(gObj);
            const gTasks = state.tasks.filter(t => t.g === gObj.id);
            if (gYM < viewedYM && gTasks.length > 0 && gTasks.every(t => t.s === 'done')) {
              window.EdenUI.showToast(`Hoàn thành 100% "${gObj.name}"! Đã chuyển về Tháng ${gYM.slice(5)}/${gYM.slice(0, 4)} & Kho Lưu trữ.`, 'trophy');
              customToastShown = true;
            }
          }
        }
        if (!customToastShown && newStatus === 'done' && task.isExam) {
          const msDate = task.deadline || task.d || '';
          const msOriginYM = msDate ? String(msDate).slice(0, 7) : '';
          if (msOriginYM && msOriginYM !== viewedYM) {
            window.EdenUI.showToast(`✓ Đã hoàn thành cột mốc "${task.title}" (hiển thị hoàn thành tại T${msOriginYM.slice(5)}/${msOriginYM.slice(0, 4)})`, 'flag');
            customToastShown = true;
          }
        }
        checkCultivationProgress(customToastShown);
        checkTop3WinCelebration();
        window.EdenUI.refreshLucideIcons();
        return;
      }

      if (changeType === 'TOP3_UPDATED') {
        window.EdenUI.renderTodayFocus();
        window.EdenUI.renderStreakWidget();
        window.EdenUI.renderBacklog();
        const viewContainer = document.querySelector('#view-container');
        if (viewContainer) {
          const weeks = window.EdenStore.weeksInMonth(state.y, state.m);
          viewContainer.innerHTML = state.view === 'kanban'
            ? window.EdenUI.renderKanban(weeks)
            : window.EdenUI.renderTimeline(weeks);
          if (state.view === 'timeline') {
            setTimeout(window.EdenUI.initTimelineInteractions, 10);
          }
        }
        checkTop3WinCelebration();
        window.EdenUI.refreshLucideIcons();
        return;
      }

      // 2. Streak settings changed -> update streak pill/popover & habits cutoff indicator without full page redraw
      if (changeType === 'STREAK_SETTINGS_CHANGED') {
        window.EdenUI.renderStreakWidget();
        if (window.EdenUI.renderHabitsWidget) {
          window.EdenUI.renderHabitsWidget();
        }
        if (window.EdenUI.renderCultivationWidget) {
          window.EdenUI.renderCultivationWidget();
        }
        window.EdenUI.refreshLucideIcons();
        return;
      }

      // 2.2 Cultivation settings / manual ascension changed -> refresh & show ceremony if ascended
      if (changeType === 'CULTIVATION_SETTINGS_CHANGED') {
        if (window.EdenUI.renderCultivationWidget) {
          window.EdenUI.renderCultivationWidget();
        }
        window.EdenUI.refreshLucideIcons();
        return;
      }

      if (changeType === 'CULTIVATION_ASCENDED') {
        const { summary, prevRealm } = detail || {};
        if (window.EdenUI.renderCultivationWidget) {
          window.EdenUI.renderCultivationWidget();
        }
        if (window.EdenUI.toggleCultivationPopover) {
          window.EdenUI.toggleCultivationPopover(false);
        }
        if (summary) {
          lastCultivationXpSnapshot = summary.totalXp;
          if (summary.quietMode) {
            const verb = summary.realm.id === 'chan_tien' ? 'Phi Thăng' : 'Độ Kiếp';
            window.EdenUI.showToast(`✨ ${verb} thành công: ${summary.realm.name} · ${summary.subStageLabel}!`, 'sparkles');
          } else {
            openCultivationBreakthroughModal(summary, prevRealm);
          }
        }
        window.EdenUI.refreshLucideIcons();
        return;
      }

      // 2.5. Focus Rituals updated -> refresh checklist modals cleanly
      if (changeType === 'FOCUS_RITUALS_UPDATED') {
        const settingsModal = $('#modal-ritual-settings');
        if (settingsModal && !settingsModal.classList.contains('hidden')) {
          renderRitualSettingsModal();
        }
        const checklistModal = $('#modal-pre-session-checklist');
        if (checklistModal && !checklistModal.classList.contains('hidden') && ritualSessionTaskId !== null) {
          renderPreSessionChecklistModal();
        }
        return;
      }

      // 3. Focused task visual update
      if (changeType === 'TASK_FOCUS_CHANGE') {
        window.EdenUI.renderTodayFocus();
        $$('[data-task-card]').forEach(card => {
          const id = Number(card.dataset.taskCard);
          if (detail?.fromKeyboard && id === detail.taskId) {
            card.classList.add('is-keyboard-focused');
          } else {
            card.classList.remove('is-keyboard-focused');
          }
        });
        return;
      }

      // 3.5 Lightweight timer tick sync (patch actual minutes, Streak, and Cultivation without full DOM rebuild)
      if (changeType === 'TIMER_PROGRESS') {
        const taskId = detail && detail.taskId;
        const bareHabitId = (detail && detail.habitId) || (window.EdenStore.parseHabitTargetId ? window.EdenStore.parseHabitTargetId(taskId) : null);
        if (bareHabitId) {
          if (window.EdenUI.patchHabitCardActualMin) {
            window.EdenUI.patchHabitCardActualMin(bareHabitId);
          }
        } else if (window.EdenUI.patchTaskCardActualMin && taskId !== undefined && taskId !== null) {
          window.EdenUI.patchTaskCardActualMin(taskId);
        }
        window.EdenUI.renderStreakWidget();
        if (window.EdenUI.renderCultivationWidget) {
          window.EdenUI.renderCultivationWidget();
        }
        checkStreakMilestoneCelebration();
        checkCultivationProgress(false);
        return;
      }

      // 3.6 Daily Habits update (redraw Habits bar + Streak + Cultivation without wiping Kanban/Timeline)
      if (['HABIT_ADDED', 'HABIT_UPDATED', 'HABIT_DELETED', 'HABIT_LOGGED'].includes(changeType)) {
        if (window.EdenUI.renderHabitsWidget) {
          window.EdenUI.renderHabitsWidget();
        }
        window.EdenUI.renderStreakWidget();
        if (window.EdenUI.renderCultivationWidget) {
          window.EdenUI.renderCultivationWidget();
        }
        checkStreakMilestoneCelebration();
        checkCultivationProgress(false);
        window.EdenUI.refreshLucideIcons();
        return;
      }

      // 4. Complete re-render for structural or theme state changes
      if (changeType === 'EXTERNAL_SYNC' || changeType === 'THEME_CHANGE') {
        initTheme();
      }
      window.EdenUI.renderApp();
      const archiveModal = document.querySelector('#modal-goals-archive');
      if (archiveModal && !archiveModal.classList.contains('hidden')) {
        renderGoalsArchiveModal();
      }
      if (changeType === 'DATA_IMPORTED') {
        if (typeof window.EdenStore.getCultivationSummary === 'function') {
          lastCultivationXpSnapshot = window.EdenStore.getCultivationSummary().totalXp;
        }
        return;
      }
      if (changeType === 'EXTERNAL_SYNC' || changeType === 'TASK_PAUSED_ROLLOVER') {
        checkStreakMilestoneCelebration();
        checkTop3WinCelebration();
      }
      if (['TASK_CREATED', 'TASK_UPDATED', 'TASK_DELETED', 'EXTERNAL_SYNC', 'TASK_PAUSED_ROLLOVER', 'EXTENDED_TIMEBOX'].includes(changeType)) {
        checkCultivationProgress(false);
      }
    });
  }

  // --- IPC LISTENERS (SPOTLIGHT & DESKTOP INTEGRATION) ---
  function initIPCListeners() {
    if (ipcRenderer) {
      ipcRenderer.on('inbox-quick-add', (event, text) => {
        if (text && typeof text === 'string' && text.trim()) {
          const item = window.EdenStore.addInboxItem(text.trim());
          if (item) {
            if (window.EdenUI && window.EdenUI.expandInbox) {
              window.EdenUI.expandInbox();
            }
            window.EdenUI.showToast('⚡ Đã lưu vào Inbox', 'zap');
          }
        }
      });

      ipcRenderer.on('theme-changed', () => {
        window.EdenStore.load();
        initTheme();
        window.EdenUI.renderApp();
      });
    }
  }

  // --- STARTUP GOAL BRIEFING MODAL ---
  function pickSmallestActionableTask(unfinishedTasks, todayIso) {
    if (!Array.isArray(unfinishedTasks) || unfinishedTasks.length === 0) return null;
    const prioWeight = { EASY: 0, MEDIUM: 1, HARD: 2 };
    return [...unfinishedTasks].sort((a, b) => {
      const aRef = a.deadline || a.d || '';
      const bRef = b.deadline || b.d || '';
      const aOverdue = (aRef && aRef < todayIso) ? 0 : 1;
      const bOverdue = (bRef && bRef < todayIso) ? 0 : 1;
      if (aOverdue !== bOverdue) return aOverdue - bOverdue;

      const aPrio = prioWeight[a.priority] ?? 1;
      const bPrio = prioWeight[b.priority] ?? 1;
      const aMin = Number(a.min) || 30;
      const bMin = Number(b.min) || 30;
      if (aMin !== bMin) return aMin - bMin;
      if (aPrio !== bPrio) return aPrio - bPrio;
      return (Number(a.order) || 0) - (Number(b.order) || 0);
    })[0];
  }

  function buildStartupBriefingData() {
    const store = window.EdenStore;
    const goalItems = store.processGoals();
    if (!goalItems || goalItems.length === 0) return null;

    const s = store.getState();
    const todayIso = store.iso(new Date());

    const enriched = goalItems.map(item => {
      const tasks = store.getGoalTasks(item.goal.id) || [];
      const unfinished = tasks.filter(t => t.s !== 'done');
      const overdueTasks = unfinished.filter(t => {
        const ref = t.deadline || t.d || '';
        return Boolean(ref && ref < todayIso);
      });
      return {
        ...item,
        tasks,
        unfinished,
        overdueCount: overdueTasks.length,
        isRolloverOrOverdue: !item.isCompleted && (Boolean(item.isCarriedOver) || overdueTasks.length > 0),
        suggestedSmallTask: pickSmallestActionableTask(unfinished, todayIso)
      };
    });

    const overdueOrRollover = enriched.filter(it => it.isRolloverOrOverdue);
    const unfinishedGoals = enriched.filter(it => !it.isCompleted);
    const lowProgressGoals = unfinishedGoals.filter(it => it.pct < 30);

    let evaluation;
    if (overdueOrRollover.length > 0) {
      const target = [...overdueOrRollover].sort((a, b) => {
        if (Boolean(b.isCarriedOver) !== Boolean(a.isCarriedOver)) {
          return Number(Boolean(b.isCarriedOver)) - Number(Boolean(a.isCarriedOver));
        }
        if (b.overdueCount !== a.overdueCount) return b.overdueCount - a.overdueCount;
        return a.pct - b.pct;
      })[0];

      const reason = target.isCarriedOver && target.overdueCount > 0
        ? 'tồn đọng từ tháng trước và có việc trễ hạn'
        : (target.isCarriedOver ? 'bị dồn từ tháng trước' : 'có đầu việc trễ hạn');

      const actionHtml = target.suggestedSmallTask
        ? `Hãy xử lý ngay 1 việc nhỏ của mục tiêu này đầu tiên: <strong>"${window.EdenUI.esc(target.suggestedSmallTask.title)}"</strong> (${target.suggestedSmallTask.min || 25}p).`
        : 'Hãy tạo và giải quyết ngay 1 đầu việc nhỏ của mục tiêu này đầu tiên.';

      evaluation = {
        tone: 'alert',
        icon: 'alert-triangle',
        title: 'Ưu tiên gỡ tồn đọng',
        html: `Cảnh báo: <strong>${window.EdenUI.esc(target.goal.name)}</strong> đang ${reason}. ${actionHtml}`
      };
    } else if (lowProgressGoals.length > 0) {
      const lowest = [...lowProgressGoals].sort((a, b) => a.pct - b.pct || a.doneCount - b.doneCount)[0];
      const stepNote = lowest.suggestedSmallTask
        ? ` (gợi ý mở màn với <strong>"${window.EdenUI.esc(lowest.suggestedSmallTask.title)}"</strong>)`
        : '';
      evaluation = {
        tone: 'warn',
        icon: 'flame',
        title: 'Cần kéo nhịp tiến độ',
        html: `<strong>${window.EdenUI.esc(lowest.goal.name)}</strong> hiện có tiến độ thấp nhất (${lowest.pct}%). Hãy ưu tiên dành 1 block thời gian tập trung cho nó${stepNote} trước khi thêm việc mới.`
      };
    } else if (enriched.every(it => it.pct >= 80)) {
      if (unfinishedGoals.length === 0) {
        evaluation = {
          tone: 'good',
          icon: 'sparkles',
          title: 'Đà về đích xuất sắc',
          html: 'Tuyệt vời! Tất cả mục tiêu trong tháng đều đã đạt 100%. Hãy duy trì nhịp độ tốt hoặc rà soát lại các mốc quan trọng tiếp theo.'
        };
      } else {
        const nearest = [...unfinishedGoals].sort((a, b) => b.pct - a.pct || a.unfinished.length - b.unfinished.length)[0];
        const remaining = Math.max(1, nearest.totalCount - nearest.doneCount);
        evaluation = {
          tone: 'good',
          icon: 'sparkles',
          title: 'Đà tiến độ rất tốt',
          html: `Tiến độ đồng đều ấn tượng (≥ 80%)! Hãy dứt điểm nốt ${remaining} việc còn lại của <strong>${window.EdenUI.esc(nearest.goal.name)}</strong> (${nearest.pct}%) ngay hôm nay.`
        };
      }
    } else {
      const focusGoal = [...unfinishedGoals].sort((a, b) => a.pct - b.pct || a.doneCount - b.doneCount)[0];
      const stepNote = focusGoal && focusGoal.suggestedSmallTask
        ? ` Bắt đầu với <strong>"${window.EdenUI.esc(focusGoal.suggestedSmallTask.title)}"</strong>.`
        : '';
      evaluation = {
        tone: 'steady',
        icon: 'target',
        title: 'Giữ nhịp ổn định',
        html: focusGoal
          ? `Tiến độ đang đi đúng hướng. Hãy dành 1 phiên tập trung cho <strong>${window.EdenUI.esc(focusGoal.goal.name)}</strong> (${focusGoal.pct}%) để bứt phá lên mốc 80%.${stepNote}`
          : 'Tiến độ các mục tiêu đang ổn định. Hãy chọn 1 đầu việc quan trọng nhất để bắt đầu phiên làm việc.'
      };
    }

    return {
      monthLabel: `Tháng ${s.m + 1}/${s.y}`,
      goals: enriched,
      evaluation
    };
  }

  function renderStartupBriefingModal() {
    const data = buildStartupBriefingData();
    if (!data) return false;

    const badgeEl = $('#briefing-month-badge');
    if (badgeEl) badgeEl.textContent = data.monthLabel;

    const listEl = $('#briefing-goals-list');
    if (listEl) {
      listEl.innerHTML = data.goals.map(item => {
        const { goal, doneCount, totalCount, pct, isCarriedOver, isCompleted, overdueCount } = item;
        const barColor = goal.c || '#0D3B38';
        let statusChip = '';
        if (isCompleted) {
          statusChip = '<span class="rounded bg-[#E6F0EC] text-[#0D3B38] dark:bg-[#0D3B38] dark:text-[#2DD4BF] px-1.5 py-0.5 text-[10px] font-bold shrink-0">Hoàn thành</span>';
        } else if (isCarriedOver) {
          statusChip = '<span class="rounded bg-[#FEF3C7] text-[#92400E] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D] px-1.5 py-0.5 text-[10px] font-bold shrink-0">Dồn tháng</span>';
        } else if (overdueCount > 0) {
          statusChip = '<span class="rounded bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#E55353]/20 dark:text-[#FCA5A5] px-1.5 py-0.5 text-[10px] font-bold shrink-0">Trễ hạn</span>';
        }

        return `
          <div class="rounded-xl border border-[#DCE5E2] dark:border-[#2A3B38] bg-[#F5F6F2]/70 dark:bg-[#141D1B]/80 px-3.5 py-2.5 space-y-1.5">
            <div class="flex items-center justify-between gap-2 min-w-0">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${window.EdenUI.esc(barColor)}"></span>
                <span class="text-xs sm:text-[13px] font-bold text-[#0D3B38] dark:text-[#F8FAFC] truncate">${window.EdenUI.esc(goal.name)}</span>
                ${statusChip}
              </div>
              <div class="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                <span class="text-[11px] font-medium text-[#52605D] dark:text-[#94A3B8]">${doneCount}/${totalCount} việc</span>
                <span class="text-xs font-extrabold text-[#0D3B38] dark:text-[#2DD4BF] w-9 text-right">${pct}%</span>
              </div>
            </div>
            <div class="h-2 w-full rounded-full bg-[#DCE5E2] dark:bg-[#2A3B38] overflow-hidden">
              <div class="h-full rounded-full transition-all duration-300" style="width: ${pct}%; background-color: ${window.EdenUI.esc(barColor)}"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    const evalEl = $('#briefing-evaluation');
    if (evalEl) {
      const ev = data.evaluation;
      const toneClasses = {
        alert: 'border-[#E55353]/40 bg-[#FEF2F2] text-[#7F1D1D] dark:border-[#E55353]/40 dark:bg-[#E55353]/15 dark:text-[#FECACA]',
        warn: 'border-[#F59E0B]/40 bg-[#FFFBEB] text-[#78350F] dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/15 dark:text-[#FDE68A]',
        good: 'border-[#2DD4BF]/50 bg-[#E6F0EC] text-[#0D3B38] dark:border-[#2DD4BF]/40 dark:bg-[#0D3B38]/70 dark:text-[#CCFBF1]',
        steady: 'border-[#DCE5E2] bg-[#F5F6F2] text-[#0D3B38] dark:border-[#2A3B38] dark:bg-[#141D1B] dark:text-[#E2E8F0]'
      };
      evalEl.className = `rounded-xl border p-3.5 text-xs space-y-1 shrink-0 ${toneClasses[ev.tone] || toneClasses.steady}`;
      evalEl.innerHTML = `
        <div class="flex items-center gap-1.5 font-bold text-[11px] uppercase tracking-[0.04em]">
          <i data-lucide="${ev.icon}" class="w-3.5 h-3.5 shrink-0"></i>
          <span>${ev.title}</span>
        </div>
        <p class="leading-relaxed text-[12px]">${ev.html}</p>
      `;
    }

    const top3BriefEl = $('#briefing-top3-summary');
    if (top3BriefEl && window.EdenStore && typeof window.EdenStore.getTodayTop3 === 'function') {
      const t3 = window.EdenStore.getTodayTop3();
      const winSum = window.EdenStore.computeTop3StreakSummary ? window.EdenStore.computeTop3StreakSummary() : { currentWinStreak: 0, perfectDaysTotal: 0 };
      top3BriefEl.classList.remove('hidden');
      top3BriefEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="font-bold text-[#0D3B38] dark:text-[#2DD4BF]">🎯 Top 3 Hôm nay: ${t3.doneCount}/${t3.totalCount}/3</span>
            <span class="text-[#52605D] dark:text-[#94A3B8] ml-1.5">${t3.totalCount < 3 ? `(Còn ${t3.remainingSlots} việc cần chốt)` : '· Đã khóa đủ 3 việc cốt lõi'}</span>
            ${winSum.currentWinStreak > 0 ? `<span class="ml-1.5 font-mono text-[11px] font-bold text-[#92400E] dark:text-[#FBBF24]">🔥 ${winSum.currentWinStreak}d 3/3</span>` : ''}
          </div>
          ${t3.remainingSlots > 0 ? `
            <button type="button" data-act="briefing-open-top3" class="rounded-lg bg-[#0D3B38] hover:bg-[#134E4A] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#121817] px-2.5 py-1 text-[11px] font-bold shrink-0 transition">
              Chốt Top 3 ngay
            </button>
          ` : ''}
        </div>
      `;
    }

    window.EdenUI.refreshLucideIcons();
    return true;
  }

  function closeStartupBriefingModal() {
    const modal = $('#modal-startup-briefing');
    if (!modal) return;
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('scale-100', 'opacity-100');
      box.classList.add('scale-95', 'opacity-0');
    }
    modal.classList.add('hidden', 'opacity-0');
    modal.classList.remove('flex', 'opacity-100');
  }

  function maybeShowStartupBriefing() {
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('briefingShown') === 'true') {
        return false;
      }
    } catch (e) {}

    const modal = $('#modal-startup-briefing');
    if (!modal) return false;
    if (!renderStartupBriefingModal()) return false;

    modal.classList.remove('hidden', 'opacity-0');
    modal.classList.add('flex', 'opacity-100');
    const box = modal.querySelector('.modal-box');
    if (box) {
      box.classList.remove('scale-95', 'opacity-0');
      box.classList.add('scale-100', 'opacity-100');
    }

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('briefingShown', 'true');
      }
    } catch (e) {}

    return true;
  }

  // --- BOOTSTRAP ---
  function init() {
    initTheme();
    if (window.EdenStore && typeof window.EdenStore.getCultivationSummary === 'function') {
      lastCultivationXpSnapshot = window.EdenStore.getCultivationSummary().totalXp;
    }
    window.EdenUI.renderApp();
    bindGlobalEvents();
    initDragAndDrop();
    window.EdenShortcuts.initShortcuts();
    initStoreListener();
    initIPCListeners();
    maybeShowStartupBriefing();
  }

  const EdenApp = {
    init,
    openTaskModal,
    openHabitModal,
    openGoalsModal,
    openGoalsArchiveModal,
    closeGoalsArchiveModal,
    openPhaseModal,
    openAISettingsModal,
    openPreSessionChecklist,
    confirmChecklistAndStart,
    skipChecklistAndStart,
    closeChecklistModal,
    openRitualSettingsModal,
    closeRitualSettingsModal,
    openQuickCaptureModal,
    closeQuickCaptureModal,
    saveQuickCapture,
    closeStartupBriefingModal,
    maybeShowStartupBriefing,
    handleManualAscension,
    openCultivationBreakthroughModal,
    closeCultivationBreakthroughModal,
    promptDeleteTask,
    toggleTheme,
    openThemeStudioModal,
    closeThemeStudioModal,
    exportBackup,
    openTop3PickerModal,
    closeTop3PickerModal,
    openTop3SwapModal,
    closeTop3SwapModal,
    getMainView,
    switchMainView,
    openStatsWindow,
    closeBrowserTimerModal
  };

  if (typeof window !== 'undefined') {
    window.EdenApp = EdenApp;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = EdenApp;
  }
})();
