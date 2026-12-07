/**
 * Eden Garden – Keyboard Shortcuts & Command Palette (Raycast / Linear Style)
 * Standard: Keyboard-first navigation, J/K focus, Ctrl+K palette
 */

(function () {
  'use strict';

  let currentSelectedPaletteIndex = 0;
  let filteredCommands = [];

  const COMMANDS = [
    { id: 'quick-capture', title: 'Ghi nhanh việc phát sinh (Quick Capture)', shortcut: 'Ctrl+Shift+Space', icon: 'zap', action: () => window.EdenApp.openQuickCaptureModal() },
    { id: 'shortcuts-help', title: 'Bảng tra cứu phím tắt (?)', shortcut: '?', icon: 'keyboard', action: () => openShortcutsHelp() },
    { id: 'create-task', title: 'Tạo công việc mới', shortcut: 'C', icon: 'plus', action: () => window.EdenApp.openTaskModal() },
    { id: 'create-habit', title: 'Tạo Thói quen hằng ngày mới', shortcut: '', icon: 'repeat', action: () => window.EdenApp.openHabitModal && window.EdenApp.openHabitModal() },
    { id: 'create-today-task', title: 'Thêm việc cho ngày hôm nay', shortcut: '', icon: 'calendar-plus', action: () => window.EdenApp.openTaskModal(null, window.EdenStore.iso(new Date())) },
    { id: 'manage-top3', title: 'Chọn / Sắp xếp Top 3 Việc Quan Trọng Nhất', shortcut: '', icon: 'pin', action: () => { if (window.EdenApp && window.EdenApp.switchMainView) window.EdenApp.switchMainView('workspace'); if (window.EdenApp && window.EdenApp.openTop3PickerModal) window.EdenApp.openTop3PickerModal(); } },
    { id: 'focus-top3-hero', title: 'Bấm giờ cho việc Top 3 #1 hôm nay', shortcut: '', icon: 'timer', action: () => { const t3 = window.EdenStore.getTodayTop3 && window.EdenStore.getTodayTop3(); const target = t3 && t3.tasks && (t3.tasks.find(t => t.s !== 'done') || t3.tasks[0]); if (target && window.EdenApp && window.EdenApp.openPreSessionChecklist) { window.EdenApp.openPreSessionChecklist(target.id); } else if (window.EdenUI) { window.EdenUI.showToast('Hôm nay chưa ghim việc nào vào Top 3!'); } } },
    { id: 'view-timeline', title: 'Chuyển sang chế độ Timeline', shortcut: '1', icon: 'list', action: () => { if (window.EdenApp && window.EdenApp.switchMainView) window.EdenApp.switchMainView('workspace'); window.EdenStore.setView('timeline'); } },
    { id: 'view-kanban', title: 'Chuyển sang chế độ Kanban', shortcut: '2', icon: 'columns', action: () => { if (window.EdenApp && window.EdenApp.switchMainView) window.EdenApp.switchMainView('workspace'); window.EdenStore.setView('kanban'); } },
    { id: 'go-today', title: 'Quay về Hôm nay', shortcut: 'T', icon: 'calendar', action: () => { if (window.EdenApp && window.EdenApp.switchMainView) window.EdenApp.switchMainView('workspace'); window.EdenStore.goToday(); } },
    { id: 'view-streak', title: 'Xem chi tiết & Cài đặt Chuỗi học (Streak)', shortcut: '', icon: 'flame', action: () => window.EdenUI.toggleStreakPopover(true) },
    { id: 'focus-ritual-settings', title: 'Cài đặt Pre-session Checklist (Focus Ritual)', shortcut: '', icon: 'list-checks', action: () => window.EdenApp.openRitualSettingsModal() },
    { id: 'manage-goals', title: 'Quản lý Mục tiêu Tháng', shortcut: '', icon: 'target', action: () => { if (window.EdenApp && window.EdenApp.switchMainView) window.EdenApp.switchMainView('workspace'); window.EdenApp.openGoalsModal(); } },
    { id: 'switch-workspace', title: 'Quay về Không gian Làm việc (Timeline / Kanban)', shortcut: 'Esc', icon: 'layout-grid', action: () => { if (window.EdenApp && window.EdenApp.switchMainView) window.EdenApp.switchMainView('workspace'); } },
    { id: 'open-stats', title: 'Chuyển sang Báo cáo & Thống kê Hiệu suất', shortcut: '', icon: 'bar-chart-2', action: () => window.EdenApp.openStatsWindow() },
    { id: 'ai-settings', title: 'Cấu hình Google Gemini AI Key', shortcut: '', icon: 'sparkles', action: () => window.EdenApp.openAISettingsModal() },
    { id: 'open-theme-studio', title: 'Mở Kho Chủ đề Màu & Theo Mùa (Giáng Sinh, Tết, 4 Mùa...)', shortcut: '', icon: 'palette', action: () => window.EdenApp.openThemeStudioModal && window.EdenApp.openThemeStudioModal() },
    { id: 'toggle-seasonal-effects', title: 'Bật / Tắt hiệu ứng không khí theo mùa', shortcut: '', icon: 'sparkles', action: () => { const cfg = window.EdenStore.getEffectiveThemeConfig && window.EdenStore.getEffectiveThemeConfig(); if (cfg && window.EdenStore.setSeasonalEffects) { const next = window.EdenStore.setSeasonalEffects(!cfg.seasonalEffects); window.EdenUI.showToast(next ? '✨ Đã bật hiệu ứng mùa' : 'Đã tắt hiệu ứng mùa'); } } },
    { id: 'toggle-theme', title: 'Đổi giao diện Sáng / Tối', shortcut: '', icon: 'sun-moon', action: () => window.EdenApp.toggleTheme() },
    { id: 'export-backup', title: 'Xuất file sao lưu (JSON Backup)', shortcut: '', icon: 'download', action: () => window.EdenApp.exportBackup() },
    { id: 'import-backup', title: 'Nhập dữ liệu sao lưu (JSON Restore)', shortcut: '', icon: 'upload', action: () => document.getElementById('import-file').click() }
  ];

  function isInputFocused() {
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || active.isContentEditable;
  }

  function isAnyModalOpen() {
    const openModals = document.querySelectorAll('.modal-backdrop:not(.hidden)');
    return openModals.length > 0;
  }

  // --- COMMAND PALETTE LOGIC ---
  function openCommandPalette() {
    const palette = document.getElementById('modal-command-palette');
    if (!palette) return;

    const input = document.getElementById('palette-input');
    if (input) input.value = '';
    currentSelectedPaletteIndex = 0;
    renderPaletteResults('');

    palette.classList.remove('hidden');
    palette.classList.add('flex');
    requestAnimationFrame(() => {
      palette.classList.remove('opacity-0');
      const box = palette.querySelector('.palette-box');
      if (box) box.classList.remove('scale-95', 'opacity-0');
      if (input) input.focus();
    });
  }

  function closeCommandPalette() {
    const palette = document.getElementById('modal-command-palette');
    if (!palette || palette.classList.contains('hidden')) return;

    palette.classList.add('opacity-0');
    const box = palette.querySelector('.palette-box');
    if (box) box.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
      palette.classList.add('hidden');
      palette.classList.remove('flex');
    }, 150);
  }

  // --- SHORTCUTS HELP MODAL LOGIC ---
  function openShortcutsHelp() {
    const modal = document.getElementById('modal-shortcuts-help');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    requestAnimationFrame(() => {
      modal.classList.remove('opacity-0');
      const box = modal.querySelector('.modal-box');
      if (box) box.classList.remove('scale-95', 'opacity-0');
    });
  }

  function closeShortcutsHelp() {
    const modal = document.getElementById('modal-shortcuts-help');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('opacity-0');
    const box = modal.querySelector('.modal-box');
    if (box) box.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }, 150);
  }

  function renderPaletteResults(query = '') {
    const list = document.getElementById('palette-list');
    if (!list) return;

    const q = query.toLowerCase().trim();
    const dynamicThemeCmds = (window.EdenThemes && typeof window.EdenThemes.listPresets === 'function')
      ? window.EdenThemes.listPresets().map(p => ({
          id: `theme-preset-${p.id}`,
          title: `Chủ đề ${p.emoji} ${p.name} (${p.subtitle})`,
          shortcut: '',
          icon: 'palette',
          action: () => {
            if (window.EdenStore && window.EdenStore.setThemePreset) {
              window.EdenStore.setThemePreset(p.id);
              window.EdenUI.showToast(`${p.emoji} Đã áp dụng chủ đề ${p.name}`);
            }
          }
        }))
      : [];
    const allCommands = [...COMMANDS, ...dynamicThemeCmds];
    filteredCommands = allCommands.filter(cmd => cmd.title.toLowerCase().includes(q));

    if (currentSelectedPaletteIndex >= filteredCommands.length) {
      currentSelectedPaletteIndex = 0;
    }

    if (filteredCommands.length === 0) {
      list.innerHTML = `<div class="p-4 text-center text-xs text-[#52605D] dark:text-[#94A3B8]">Không tìm thấy lệnh phù hợp</div>`;
      return;
    }

    list.innerHTML = filteredCommands.map((cmd, idx) => {
      const isSel = idx === currentSelectedPaletteIndex;
      return `
        <div data-palette-idx="${idx}" class="palette-item ${isSel ? 'is-selected' : ''}">
          <i data-lucide="${cmd.icon}" class="w-4 h-4 shrink-0 opacity-70"></i>
          <span class="flex-1 font-medium truncate">${cmd.title}</span>
          ${cmd.shortcut ? `<span class="kbd-shortcut font-mono">${cmd.shortcut}</span>` : ''}
        </div>
      `;
    }).join('');

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function executeSelectedCommand() {
    if (filteredCommands[currentSelectedPaletteIndex]) {
      const cmd = filteredCommands[currentSelectedPaletteIndex];
      closeCommandPalette();
      setTimeout(() => cmd.action(), 50);
    }
  }

  // --- KEYBOARD TASK NAVIGATION (J / K) ---
  function getVisibleTaskCards() {
    return Array.from(document.querySelectorAll('[data-task-card]'));
  }

  function navigateTask(direction) {
    const cards = getVisibleTaskCards();
    if (!cards.length) return;

    const currentFocusedId = window.EdenStore.getState().focusedTaskId;
    let nextIndex = 0;

    if (currentFocusedId) {
      const currentIndex = cards.findIndex(c => Number(c.dataset.taskCard) === currentFocusedId);
      if (currentIndex !== -1) {
        nextIndex = currentIndex + direction;
      }
    }

    if (nextIndex < 0) nextIndex = 0;
    if (nextIndex >= cards.length) nextIndex = cards.length - 1;

    const targetCard = cards[nextIndex];
    if (targetCard) {
      const targetId = Number(targetCard.dataset.taskCard);
      window.EdenStore.setFocusedTaskId(targetId, true);

      // Scroll into view gently
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      // Update highlight styles
      cards.forEach(c => c.classList.remove('is-keyboard-focused'));
      targetCard.classList.add('is-keyboard-focused');
    }
  }

  function initShortcuts() {
    document.addEventListener('keydown', e => {
      // 1. ESCAPE: Priority-layered modal escape handling
      if (e.key === 'Escape') {
        const palette = document.getElementById('modal-command-palette');
        if (palette && !palette.classList.contains('hidden')) {
          closeCommandPalette();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }

        const confirmModal = document.getElementById('modal-confirm');
        if (confirmModal && !confirmModal.classList.contains('hidden')) {
          window.EdenUI.closeModal('#modal-confirm');
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }

        const ritualSettingsModal = document.getElementById('modal-ritual-settings');
        if (ritualSettingsModal && !ritualSettingsModal.classList.contains('hidden')) {
          if (window.EdenApp && window.EdenApp.closeRitualSettingsModal) {
            window.EdenApp.closeRitualSettingsModal();
          } else {
            window.EdenUI.closeModal('#modal-ritual-settings');
          }
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }

        const checklistModal = document.getElementById('modal-pre-session-checklist');
        if (checklistModal && !checklistModal.classList.contains('hidden')) {
          if (window.EdenApp && window.EdenApp.skipChecklistAndStart) {
            window.EdenApp.skipChecklistAndStart();
          }
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }

        const briefingModal = document.getElementById('modal-startup-briefing');
        if (briefingModal && !briefingModal.classList.contains('hidden')) {
          if (window.EdenApp && window.EdenApp.closeStartupBriefingModal) {
            window.EdenApp.closeStartupBriefingModal();
          } else {
            window.EdenUI.closeModal('#modal-startup-briefing');
          }
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }

        const breakthroughModal = document.getElementById('modal-cultivation-breakthrough');
        if (breakthroughModal && !breakthroughModal.classList.contains('hidden')) {
          if (window.EdenApp && window.EdenApp.closeCultivationBreakthroughModal) {
            window.EdenApp.closeCultivationBreakthroughModal();
          } else {
            window.EdenUI.closeModal('#modal-cultivation-breakthrough');
          }
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          return;
        }

        const streakPop = document.getElementById('streak-popover');
        const cultPop = document.getElementById('cultivation-popover');
        const shortcutsHelpModal = document.getElementById('modal-shortcuts-help');
        const hadPopupOpen =
          isAnyModalOpen() ||
          Boolean(streakPop && !streakPop.classList.contains('hidden')) ||
          Boolean(cultPop && !cultPop.classList.contains('hidden')) ||
          Boolean(shortcutsHelpModal && !shortcutsHelpModal.classList.contains('hidden'));

        window.EdenUI.closeModal('#modal-task');
        window.EdenUI.closeModal('#modal-habit');
        window.EdenUI.closeModal('#modal-goals');
        window.EdenUI.closeModal('#modal-goals-archive');
        window.EdenUI.closeModal('#modal-phase');
        window.EdenUI.closeModal('#modal-confirm');
        window.EdenUI.closeModal('#modal-stepper');
        window.EdenUI.closeModal('#modal-ai-settings');
        window.EdenUI.closeModal('#modal-quick-capture');
        window.EdenUI.closeModal('#modal-top3-picker');
        window.EdenUI.closeModal('#modal-top3-swap');
        window.EdenUI.closeModal('#modal-theme-studio');
        if (window.EdenApp && window.EdenApp.closeBrowserTimerModal) {
          window.EdenApp.closeBrowserTimerModal();
        } else {
          window.EdenUI.closeModal('#modal-browser-timer');
        }
        if (window.EdenUI && window.EdenUI.toggleStreakPopover) {
          window.EdenUI.toggleStreakPopover(false);
        }
        if (window.EdenUI && window.EdenUI.toggleCultivationPopover) {
          window.EdenUI.toggleCultivationPopover(false);
        }
        closeShortcutsHelp();
        window.EdenStore.setFocusedTaskId(null);
        document.querySelectorAll('.is-keyboard-focused').forEach(el => el.classList.remove('is-keyboard-focused'));
        if (hadPopupOpen && typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }
        return;
      }

      // 2. CMD+K / CTRL+K: Toggle Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const palette = document.getElementById('modal-command-palette');
        if (palette && !palette.classList.contains('hidden')) {
          closeCommandPalette();
        } else {
          openCommandPalette();
        }
        return;
      }

      // 2.5. CTRL+SHIFT+SPACE: Quick Capture Modal (Triggerable anywhere)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar')) {
        e.preventDefault();
        if (window.EdenApp && window.EdenApp.openQuickCaptureModal) {
          window.EdenApp.openQuickCaptureModal();
        }
        return;
      }

      // 3. Inside Command Palette navigation
      const palette = document.getElementById('modal-command-palette');
      if (palette && !palette.classList.contains('hidden')) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          currentSelectedPaletteIndex = (currentSelectedPaletteIndex + 1) % Math.max(1, filteredCommands.length);
          renderPaletteResults(document.getElementById('palette-input')?.value || '');
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          currentSelectedPaletteIndex = (currentSelectedPaletteIndex - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length);
          renderPaletteResults(document.getElementById('palette-input')?.value || '');
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          executeSelectedCommand();
          return;
        }
        return;
      }

      // If user is typing in regular input or modal is open, or in Stats view, do not trigger Workspace shortcuts
      if (isInputFocused() || isAnyModalOpen()) {
        return;
      }
      if (window.EdenApp && typeof window.EdenApp.getMainView === 'function' && window.EdenApp.getMainView() === 'stats') {
        return;
      }

      // 4. GLOBAL PRODUCTIVITY SHORTCUTS
      const key = e.key.toLowerCase();

      // C or N -> Quick Create Task
      if (key === 'c' || key === 'n') {
        e.preventDefault();
        window.EdenApp.openTaskModal();
        return;
      }

      // ? or Shift + / -> Shortcuts Help Modal
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        openShortcutsHelp();
        return;
      }

      // 1 -> Timeline View
      if (key === '1') {
        e.preventDefault();
        window.EdenStore.setView('timeline');
        return;
      }

      // 2 -> Kanban View
      if (key === '2') {
        e.preventDefault();
        window.EdenStore.setView('kanban');
        return;
      }

      // T -> Today
      if (key === 't') {
        e.preventDefault();
        window.EdenStore.goToday();
        window.EdenUI.showToast('Đã quay về hôm nay!');
        return;
      }

      // J / ArrowDown -> Next task
      if (key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        navigateTask(1);
        return;
      }

      // K / ArrowUp -> Previous task
      if (key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        navigateTask(-1);
        return;
      }

      // Space or X -> Toggle Status of Focused Task
      if (e.key === ' ' || key === 'x') {
        const focusedId = window.EdenStore.getState().focusedTaskId;
        if (focusedId) {
          e.preventDefault();
          window.EdenStore.toggleTaskStatus(focusedId);
        }
        return;
      }

      // E -> Edit Focused Task
      if (key === 'e') {
        const focusedId = window.EdenStore.getState().focusedTaskId;
        if (focusedId) {
          e.preventDefault();
          const task = window.EdenStore.getTask(focusedId);
          if (task) window.EdenApp.openTaskModal(task);
        }
        return;
      }

      // Delete or Backspace -> Delete Focused Task
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const focusedId = window.EdenStore.getState().focusedTaskId;
        if (focusedId) {
          e.preventDefault();
          window.EdenApp.promptDeleteTask(focusedId);
        }
        return;
      }
    });

    // Palette input event
    const paletteInput = document.getElementById('palette-input');
    if (paletteInput) {
      paletteInput.addEventListener('input', e => {
        renderPaletteResults(e.target.value);
      });
    }

    // Palette item click
    const paletteList = document.getElementById('palette-list');
    if (paletteList) {
      paletteList.addEventListener('click', e => {
        const item = e.target.closest('[data-palette-idx]');
        if (item) {
          currentSelectedPaletteIndex = Number(item.dataset.paletteIdx);
          executeSelectedCommand();
        }
      });
    }

    // Palette backdrop click
    const paletteModal = document.getElementById('modal-command-palette');
    if (paletteModal) {
      paletteModal.addEventListener('click', e => {
        if (e.target.id === 'modal-command-palette') {
          closeCommandPalette();
        }
      });
    }

    // Shortcuts help modal click
    const shortcutsModal = document.getElementById('modal-shortcuts-help');
    if (shortcutsModal) {
      shortcutsModal.addEventListener('click', e => {
        if (e.target.id === 'modal-shortcuts-help' || e.target.closest('[data-act="close-shortcuts-help"]')) {
          closeShortcutsHelp();
        }
      });
    }
  }

  const EdenShortcuts = {
    initShortcuts,
    openCommandPalette,
    closeCommandPalette,
    openShortcutsHelp,
    closeShortcutsHelp
  };

  if (typeof window !== 'undefined') {
    window.EdenShortcuts = EdenShortcuts;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = EdenShortcuts;
  }
})();
