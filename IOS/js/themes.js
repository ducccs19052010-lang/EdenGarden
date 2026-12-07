/**
 * Eden Garden — Multi-Theme & Seasonal Engine
 * Isomorphic module: works in browser (<script src="js/themes.js">) and Node/Electron (require('./js/themes.js')).
 * Provides 13 curated presets across Color Palettes, 4 Seasons, and Festivals, with crisp Light & Dark tokens.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EdenThemes = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const DEFAULT_PRESET_ID = 'eden';

  // Exact Gregorian windows around Mùng 1 Tết (5 days before to 9 days after) for 2025-2035
  const TET_WINDOWS = [
    ['2025-01-24', '2025-02-06'],
    ['2026-02-12', '2026-02-25'],
    ['2027-02-01', '2027-02-14'],
    ['2028-01-21', '2028-02-03'],
    ['2029-02-08', '2029-02-21'],
    ['2030-01-29', '2030-02-11'],
    ['2031-01-18', '2031-01-31'],
    ['2032-02-06', '2032-02-19'],
    ['2033-01-26', '2033-02-08'],
    ['2034-02-14', '2034-02-27'],
    ['2035-02-03', '2035-02-16']
  ];

  const CATEGORY_META = [
    { id: 'palette', label: 'Bảng màu tinh tuyển', desc: 'Tông màu chuyên biệt giúp tập trung sâu và dịu mắt' },
    { id: 'season', label: 'Bốn mùa thiên nhiên', desc: 'Không khí Xuân · Hạ · Thu · Đông chuyển sắc nhẹ nhàng' },
    { id: 'festival', label: 'Lễ hội đặc biệt', desc: 'Cảm hứng Giáng Sinh, Tết Nguyên Đán và Đêm Halloween' }
  ];

  const THEME_PRESETS = {
    // =========================================================================
    // 1. CURATED COLOR PALETTES (6)
    // =========================================================================
    eden: {
      id: 'eden',
      name: 'Ngọc Lục Bảo',
      subtitle: 'Mặc định Vườn Eden',
      category: 'palette',
      badge: 'Mặc định',
      emoji: '🌿',
      seasonalEffect: 'none',
      swatches: ['#0D3B38', '#2DD4BF', '#F5F6F2', '#121817'],
      light: {
        bg: '#F5F6F2',
        surface: '#FFFFFF',
        subtle: '#E6F0EC',
        deep: '#134E4A',
        border: '#DCE5E2',
        banner: '#0D3B38',
        bannerHover: '#134E4A',
        primaryText: '#0D3B38',
        primaryMid: '#0F766E',
        accent: '#2DD4BF',
        accentHover: '#14B8A6',
        accentSoft: '#CCFBF1',
        accentLight: '#5EEAD4',
        text: '#121817',
        muted: '#52605D',
        gold: '#F59E0B',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(45, 212, 191, 0.08), transparent 46%)',
        heat: ['#DCE5E2', '#CCFBF1', '#5EEAD4', '#14B8A6', '#0D3B38']
      },
      dark: {
        bg: '#121817',
        surface: '#1A2422',
        subtle: '#141D1B',
        deep: '#0B0F0E',
        border: '#2A3B38',
        banner: '#0D3B38',
        bannerHover: '#134E4A',
        primaryText: '#2DD4BF',
        primaryMid: '#5EEAD4',
        accent: '#2DD4BF',
        accentHover: '#5EEAD4',
        accentSoft: '#134E4A',
        accentLight: '#5EEAD4',
        text: '#F8FAFC',
        muted: '#94A3B8',
        gold: '#FBBF24',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(45, 212, 191, 0.09), transparent 48%)',
        heat: ['#212E2B', '#134E4A', '#0F766E', '#14B8A6', '#2DD4BF']
      }
    },

    ocean: {
      id: 'ocean',
      name: 'Đại Dương Sâu',
      subtitle: 'Sapphire & Lam Biển',
      category: 'palette',
      badge: 'Tĩnh lặng',
      emoji: '🌊',
      seasonalEffect: 'none',
      swatches: ['#0F294A', '#38BDF8', '#F2F6FA', '#0D1420'],
      light: {
        bg: '#F2F6FA',
        surface: '#FFFFFF',
        subtle: '#E5EFF8',
        deep: '#153A66',
        border: '#D3E1EE',
        banner: '#0F294A',
        bannerHover: '#163B6B',
        primaryText: '#0F294A',
        primaryMid: '#0369A1',
        accent: '#38BDF8',
        accentHover: '#0EA5E9',
        accentSoft: '#E0F2FE',
        accentLight: '#7DD3FC',
        text: '#0F172A',
        muted: '#4B5E73',
        gold: '#F59E0B',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(56, 189, 248, 0.11), transparent 46%)',
        heat: ['#D3E1EE', '#BAE6FD', '#38BDF8', '#0284C7', '#0F294A']
      },
      dark: {
        bg: '#0D1420',
        surface: '#152030',
        subtle: '#101A28',
        deep: '#080D15',
        border: '#25354D',
        banner: '#0F294A',
        bannerHover: '#163B6B',
        primaryText: '#38BDF8',
        primaryMid: '#7DD3FC',
        accent: '#38BDF8',
        accentHover: '#7DD3FC',
        accentSoft: '#153A66',
        accentLight: '#7DD3FC',
        text: '#F8FAFC',
        muted: '#94A3B8',
        gold: '#FBBF24',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(56, 189, 248, 0.10), transparent 48%)',
        heat: ['#1E2C40', '#164E63', '#0284C7', '#0EA5E9', '#38BDF8']
      }
    },

    violet: {
      id: 'violet',
      name: 'Tử Đinh Hương',
      subtitle: 'Tím Sâu & Oải Hương',
      category: 'palette',
      badge: 'Sáng tạo',
      emoji: '🔮',
      seasonalEffect: 'none',
      swatches: ['#2E1A52', '#A78BFA', '#F6F4FA', '#13101D'],
      light: {
        bg: '#F6F4FA',
        surface: '#FFFFFF',
        subtle: '#EEEAF8',
        deep: '#412670',
        border: '#DED7EE',
        banner: '#2E1A52',
        bannerHover: '#412670',
        primaryText: '#2E1A52',
        primaryMid: '#6D28D9',
        accent: '#A78BFA',
        accentHover: '#8B5CF6',
        accentSoft: '#EDE9FE',
        accentLight: '#C4B5FD',
        text: '#161124',
        muted: '#5D5473',
        gold: '#F59E0B',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(167, 139, 250, 0.12), transparent 46%)',
        heat: ['#DED7EE', '#DDD6FE', '#A78BFA', '#7C3AED', '#2E1A52']
      },
      dark: {
        bg: '#13101D',
        surface: '#1D182B',
        subtle: '#171323',
        deep: '#0B0912',
        border: '#312947',
        banner: '#2E1A52',
        bannerHover: '#412670',
        primaryText: '#C4B5FD',
        primaryMid: '#DDD6FE',
        accent: '#A78BFA',
        accentHover: '#C4B5FD',
        accentSoft: '#3B2366',
        accentLight: '#C4B5FD',
        text: '#F8FAFC',
        muted: '#A39BB8',
        gold: '#FBBF24',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(167, 139, 250, 0.11), transparent 48%)',
        heat: ['#272138', '#4C1D95', '#6D28D9', '#8B5CF6', '#C4B5FD']
      }
    },

    amber: {
      id: 'amber',
      name: 'Hổ Phách Ấm',
      subtitle: 'Espresso & Vàng Mật',
      category: 'palette',
      badge: 'Ấm áp',
      emoji: '🍯',
      seasonalEffect: 'none',
      swatches: ['#42260F', '#F59E0B', '#F9F6F0', '#181411'],
      light: {
        bg: '#F9F6F0',
        surface: '#FFFFFF',
        subtle: '#F3ECE0',
        deep: '#5C3414',
        border: '#E6DCCB',
        banner: '#42260F',
        bannerHover: '#5C3414',
        primaryText: '#42260F',
        primaryMid: '#B45309',
        accent: '#F59E0B',
        accentHover: '#D97706',
        accentSoft: '#FEF3C7',
        accentLight: '#FCD34D',
        text: '#1C1611',
        muted: '#6B5D4D',
        gold: '#D97706',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(245, 158, 11, 0.11), transparent 46%)',
        heat: ['#E6DCCB', '#FDE68A', '#FBBF24', '#D97706', '#42260F']
      },
      dark: {
        bg: '#181411',
        surface: '#231D18',
        subtle: '#1D1814',
        deep: '#0E0B09',
        border: '#3A3027',
        banner: '#42260F',
        bannerHover: '#5C3414',
        primaryText: '#FBBF24',
        primaryMid: '#FCD34D',
        accent: '#FBBF24',
        accentHover: '#FCD34D',
        accentSoft: '#4E2E14',
        accentLight: '#FDE68A',
        text: '#FAF8F5',
        muted: '#B0A191',
        gold: '#F59E0B',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(251, 191, 36, 0.10), transparent 48%)',
        heat: ['#2E2620', '#78350F', '#B45309', '#D97706', '#FBBF24']
      }
    },

    rose: {
      id: 'rose',
      name: 'Thạch Anh Hồng',
      subtitle: 'Hồng Trầm & Đá Thạch Anh',
      category: 'palette',
      badge: 'Thanh lịch',
      emoji: '🌷',
      seasonalEffect: 'none',
      swatches: ['#4C162B', '#FB7185', '#FAF4F6', '#191115'],
      light: {
        bg: '#FAF4F6',
        surface: '#FFFFFF',
        subtle: '#F6EBF0',
        deep: '#6B1D3B',
        border: '#EBD7DF',
        banner: '#4C162B',
        bannerHover: '#6B1D3B',
        primaryText: '#4C162B',
        primaryMid: '#BE123C',
        accent: '#FB7185',
        accentHover: '#F43F5E',
        accentSoft: '#FFE4E6',
        accentLight: '#FDA4AF',
        text: '#1E1217',
        muted: '#6E5560',
        gold: '#F59E0B',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(251, 113, 133, 0.11), transparent 46%)',
        heat: ['#EBD7DF', '#FECDD3', '#FDA4AF', '#E11D48', '#4C162B']
      },
      dark: {
        bg: '#191115',
        surface: '#24191F',
        subtle: '#1E1419',
        deep: '#0F0A0D',
        border: '#3C2832',
        banner: '#4C162B',
        bannerHover: '#6B1D3B',
        primaryText: '#FDA4AF',
        primaryMid: '#FECDD3',
        accent: '#FB7185',
        accentHover: '#FDA4AF',
        accentSoft: '#5A1B33',
        accentLight: '#FDA4AF',
        text: '#FAF6F8',
        muted: '#B59AA6',
        gold: '#FBBF24',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(251, 113, 133, 0.10), transparent 48%)',
        heat: ['#2E1F27', '#881337', '#BE123C', '#F43F5E', '#FDA4AF']
      }
    },

    mono: {
      id: 'mono',
      name: 'Graphite Tối Giản',
      subtitle: 'Đen Chì & Bạch Kim',
      category: 'palette',
      badge: 'Tối giản',
      emoji: '🖤',
      seasonalEffect: 'none',
      swatches: ['#18181B', '#E4E4E7', '#F4F4F5', '#0D0D10'],
      light: {
        bg: '#F4F4F5',
        surface: '#FFFFFF',
        subtle: '#EAEAEF',
        deep: '#27272A',
        border: '#D4D4D8',
        banner: '#18181B',
        bannerHover: '#27272A',
        primaryText: '#18181B',
        primaryMid: '#3F3F46',
        accent: '#71717A',
        accentHover: '#52525B',
        accentSoft: '#E4E4E7',
        accentLight: '#A1A1AA',
        text: '#09090B',
        muted: '#52525B',
        gold: '#EAB308',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(113, 113, 122, 0.08), transparent 46%)',
        heat: ['#D4D4D8', '#A1A1AA', '#71717A', '#3F3F46', '#18181B']
      },
      dark: {
        bg: '#0D0D10',
        surface: '#16161B',
        subtle: '#111115',
        deep: '#070709',
        border: '#2B2B33',
        banner: '#222229',
        bannerHover: '#2E2E37',
        primaryText: '#E4E4E7',
        primaryMid: '#F4F4F5',
        accent: '#E4E4E7',
        accentHover: '#FFFFFF',
        accentSoft: '#27272A',
        accentLight: '#F4F4F5',
        text: '#FAFAFA',
        muted: '#A1A1AA',
        gold: '#FACC15',
        backdrop: 'radial-gradient(circle at 85% 8%, rgba(228, 228, 231, 0.06), transparent 48%)',
        heat: ['#222228', '#3F3F46', '#71717A', '#A1A1AA', '#E4E4E7']
      }
    },

    macos: {
      id: 'macos',
      name: 'macOS · Tinh Thể',
      subtitle: 'Sonoma Frost, Đen Than & Xanh Cobalt',
      category: 'palette',
      badge: 'Apple UI',
      emoji: '💎',
      seasonalEffect: 'none',
      swatches: ['#1B3159', '#0066CC', '#5AC8FA', '#111114'],
      light: {
        bg: '#F5F5F7',
        surface: '#FFFFFF',
        subtle: '#ECECEF',
        deep: '#1C2D4F',
        border: '#D6D6DC',
        banner: '#1B3159',
        bannerHover: '#244073',
        primaryText: '#1D1D1F',
        primaryMid: '#0066CC',
        accent: '#5AC8FA',
        accentHover: '#38BDF8',
        accentSoft: '#E5F0FF',
        accentLight: '#BAE6FD',
        text: '#1D1D1F',
        muted: '#5C5C64',
        gold: '#FF9F0A',
        backdrop: 'radial-gradient(circle at 86% 6%, rgba(0, 122, 255, 0.11), transparent 46%), radial-gradient(circle at 12% 88%, rgba(90, 200, 250, 0.10), transparent 44%)',
        heat: ['#E2E2E8', '#CFE4FF', '#60A5FA', '#007AFF', '#1B3159']
      },
      dark: {
        bg: '#111114',
        surface: '#1B1B20',
        subtle: '#15151A',
        deep: '#09090C',
        border: '#2D2D35',
        banner: '#1B335B',
        bannerHover: '#254478',
        primaryText: '#5AC8FA',
        primaryMid: '#93C5FD',
        accent: '#5AC8FA',
        accentHover: '#7DD3FC',
        accentSoft: '#1A2E4D',
        accentLight: '#BAE6FD',
        text: '#F5F5F7',
        muted: '#9898A2',
        gold: '#FF9F0A',
        backdrop: 'radial-gradient(circle at 86% 6%, rgba(90, 200, 250, 0.10), transparent 46%), radial-gradient(circle at 12% 88%, rgba(10, 132, 255, 0.08), transparent 46%)',
        heat: ['#23232A', '#1E3A5F', '#0A84FF', '#38BDF8', '#7DD3FC']
      }
    },

    // =========================================================================
    // 2. FOUR SEASONS (4)
    // =========================================================================
    spring: {
      id: 'spring',
      name: 'Mùa Xuân · Anh Đào',
      subtitle: 'Hồng Sakura, Chồi Non & Nắng Mai',
      category: 'season',
      badge: 'Xuân',
      emoji: '🌸',
      seasonalEffect: 'petals',
      swatches: ['#6B1842', '#F472B6', '#34D399', '#FDE047'],
      light: {
        bg: '#FFF4F8',
        surface: '#FFFFFF',
        subtle: '#FDE8F1',
        deep: '#8A2156',
        border: '#F5CCE0',
        banner: '#6B1842',
        bannerHover: '#8A2156',
        primaryText: '#6B1842',
        primaryMid: '#C02674',
        accent: '#F472B6',
        accentHover: '#EC4899',
        accentSoft: '#FCE7F3',
        accentLight: '#F9A8D4',
        text: '#1F1319',
        muted: '#735664',
        gold: '#22C55E',
        festiveA: '#F472B6',
        festiveB: '#34D399',
        festiveC: '#FACC15',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(244, 114, 182, 0.22), transparent 46%), radial-gradient(circle at 12% 85%, rgba(52, 211, 153, 0.14), transparent 45%), radial-gradient(circle at 50% 0%, rgba(250, 204, 21, 0.08), transparent 40%)',
        heat: ['#F5CCE0', '#FBCFE8', '#F472B6', '#DB2777', '#6B1842']
      },
      dark: {
        bg: '#1D1018',
        surface: '#2A1722',
        subtle: '#22131C',
        deep: '#120A0F',
        border: '#4D283E',
        banner: '#741C48',
        bannerHover: '#96265E',
        primaryText: '#F9A8D4',
        primaryMid: '#FBCFE8',
        accent: '#F472B6',
        accentHover: '#F9A8D4',
        accentSoft: '#6D2645',
        accentLight: '#86EFAC',
        text: '#FDF6F9',
        muted: '#C2A0B0',
        gold: '#4ADE80',
        festiveA: '#F472B6',
        festiveB: '#4ADE80',
        festiveC: '#FDE047',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(244, 114, 182, 0.19), transparent 48%), radial-gradient(circle at 12% 85%, rgba(74, 222, 128, 0.12), transparent 46%), radial-gradient(circle at 52% 4%, rgba(250, 204, 21, 0.07), transparent 40%)',
        heat: ['#381F2D', '#831843', '#BE185D', '#F472B6', '#86EFAC']
      }
    },

    summer: {
      id: 'summer',
      name: 'Mùa Hạ · Biển Nắng',
      subtitle: 'Lam Nhiệt Đới, Nắng Vàng & San Hô',
      category: 'season',
      badge: 'Hạ',
      emoji: '☀️',
      seasonalEffect: 'sunbeams',
      swatches: ['#064E63', '#22D3EE', '#FACC15', '#FB7185'],
      light: {
        bg: '#ECFAFD',
        surface: '#FFFFFF',
        subtle: '#D9F5FA',
        deep: '#0A6782',
        border: '#B9E7F0',
        banner: '#064E63',
        bannerHover: '#0A6782',
        primaryText: '#064E63',
        primaryMid: '#0284C7',
        accent: '#06B6D4',
        accentHover: '#0891B2',
        accentSoft: '#CFFAFE',
        accentLight: '#67E8F9',
        text: '#0C1E22',
        muted: '#42656E',
        gold: '#EAB308',
        festiveA: '#06B6D4',
        festiveB: '#FACC15',
        festiveC: '#FB7185',
        backdrop: 'radial-gradient(circle at 88% 6%, rgba(250, 204, 21, 0.24), transparent 42%), radial-gradient(circle at 14% 86%, rgba(6, 182, 212, 0.18), transparent 46%), radial-gradient(circle at 82% 88%, rgba(251, 113, 133, 0.11), transparent 40%)',
        heat: ['#B9E7F0', '#A5F3FC', '#22D3EE', '#0284C7', '#064E63']
      },
      dark: {
        bg: '#091A21',
        surface: '#102A34',
        subtle: '#0C212A',
        deep: '#061116',
        border: '#1D4657',
        banner: '#0A556B',
        bannerHover: '#0E708D',
        primaryText: '#67E8F9',
        primaryMid: '#FDE047',
        accent: '#22D3EE',
        accentHover: '#67E8F9',
        accentSoft: '#115866',
        accentLight: '#FDE047',
        text: '#F2FCFD',
        muted: '#8EB8C4',
        gold: '#FACC15',
        festiveA: '#22D3EE',
        festiveB: '#FACC15',
        festiveC: '#FB7185',
        backdrop: 'radial-gradient(circle at 88% 6%, rgba(250, 204, 21, 0.16), transparent 44%), radial-gradient(circle at 14% 86%, rgba(34, 211, 238, 0.16), transparent 46%), radial-gradient(circle at 82% 88%, rgba(251, 113, 133, 0.10), transparent 42%)',
        heat: ['#163642', '#155E75', '#06B6D4', '#22D3EE', '#FDE047']
      }
    },

    autumn: {
      id: 'autumn',
      name: 'Mùa Thu · Lá Phong',
      subtitle: 'Đỏ Phong, Hổ Phách & Vàng Mật',
      category: 'season',
      badge: 'Thu',
      emoji: '🍁',
      seasonalEffect: 'leaves',
      swatches: ['#6B2410', '#FB923C', '#FACC15', '#DC2626'],
      light: {
        bg: '#FDF3EB',
        surface: '#FFFFFF',
        subtle: '#FAE5D6',
        deep: '#8A3016',
        border: '#EFCAB2',
        banner: '#6B2410',
        bannerHover: '#8A3016',
        primaryText: '#6B2410',
        primaryMid: '#C2410C',
        accent: '#F97316',
        accentHover: '#EA580C',
        accentSoft: '#FFEDD5',
        accentLight: '#FDBA74',
        text: '#21140E',
        muted: '#735445',
        gold: '#EAB308',
        festiveA: '#EA580C',
        festiveB: '#FACC15',
        festiveC: '#DC2626',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(249, 115, 22, 0.22), transparent 46%), radial-gradient(circle at 12% 84%, rgba(220, 38, 38, 0.13), transparent 45%), radial-gradient(circle at 48% 5%, rgba(250, 204, 21, 0.11), transparent 40%)',
        heat: ['#EFCAB2', '#FDE68A', '#FB923C', '#EA580C', '#7C2D12']
      },
      dark: {
        bg: '#1E110C',
        surface: '#2B1811',
        subtle: '#23130E',
        deep: '#110906',
        border: '#4D2B1E',
        banner: '#732610',
        bannerHover: '#943216',
        primaryText: '#FDBA74',
        primaryMid: '#FDE047',
        accent: '#FB923C',
        accentHover: '#FDBA74',
        accentSoft: '#6B2C16',
        accentLight: '#FDE047',
        text: '#FCF6F2',
        muted: '#C2A091',
        gold: '#FBBF24',
        festiveA: '#FB923C',
        festiveB: '#FACC15',
        festiveC: '#EF4444',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(251, 146, 60, 0.18), transparent 46%), radial-gradient(circle at 12% 84%, rgba(239, 68, 68, 0.13), transparent 44%), radial-gradient(circle at 50% 6%, rgba(251, 191, 36, 0.08), transparent 40%)',
        heat: ['#382219', '#9A3412', '#EA580C', '#FB923C', '#FACC15']
      }
    },

    winter: {
      id: 'winter',
      name: 'Mùa Đông · Cực Quang',
      subtitle: 'Xanh Băng, Cực Quang Tím & Tuyết Trắng',
      category: 'season',
      badge: 'Đông',
      emoji: '❄️',
      seasonalEffect: 'snow',
      swatches: ['#143359', '#38BDF8', '#A78BFA', '#E0F2FE'],
      light: {
        bg: '#EFF6FF',
        surface: '#FFFFFF',
        subtle: '#E1EEFF',
        deep: '#1D477A',
        border: '#C6DCF8',
        banner: '#143359',
        bannerHover: '#1D477A',
        primaryText: '#143359',
        primaryMid: '#0284C7',
        accent: '#38BDF8',
        accentHover: '#0EA5E9',
        accentSoft: '#E0F2FE',
        accentLight: '#93C5FD',
        text: '#0F1A26',
        muted: '#4C637D',
        gold: '#818CF8',
        festiveA: '#38BDF8',
        festiveB: '#818CF8',
        festiveC: '#2DD4BF',
        backdrop: 'radial-gradient(circle at 86% 8%, rgba(56, 189, 248, 0.22), transparent 46%), radial-gradient(circle at 14% 84%, rgba(129, 140, 248, 0.16), transparent 45%), radial-gradient(circle at 52% 0%, rgba(186, 230, 253, 0.24), transparent 42%)',
        heat: ['#C6DCF8', '#BAE6FD', '#60A5FA', '#6366F1', '#143359']
      },
      dark: {
        bg: '#0B1422',
        surface: '#132136',
        subtle: '#0F1A2B',
        deep: '#070D17',
        border: '#253D61',
        banner: '#163B66',
        bannerHover: '#1E4E85',
        primaryText: '#7DD3FC',
        primaryMid: '#C4B5FD',
        accent: '#7DD3FC',
        accentHover: '#BAE6FD',
        accentSoft: '#193957',
        accentLight: '#A5B4FC',
        text: '#F5FAFF',
        muted: '#94ABC9',
        gold: '#A78BFA',
        festiveA: '#38BDF8',
        festiveB: '#A78BFA',
        festiveC: '#5EEAD4',
        backdrop: 'radial-gradient(circle at 86% 8%, rgba(125, 211, 252, 0.18), transparent 46%), radial-gradient(circle at 14% 84%, rgba(167, 139, 250, 0.15), transparent 45%), radial-gradient(circle at 50% 4%, rgba(94, 234, 212, 0.08), transparent 40%)',
        heat: ['#1B2D47', '#1E40AF', '#0284C7', '#38BDF8', '#A78BFA']
      }
    },

    // =========================================================================
    // 3. FESTIVALS & HOLIDAYS (3)
    // =========================================================================
    christmas: {
      id: 'christmas',
      name: 'Giáng Sinh · Noel',
      subtitle: 'Xanh Thông, Đỏ Trạng Nguyên & Sao Vàng',
      category: 'festival',
      badge: 'Lễ hội Noel',
      emoji: '🎄',
      seasonalEffect: 'snow',
      swatches: ['#0F4D2F', '#EF4444', '#FACC15', '#F4F9F4'],
      light: {
        bg: '#F4F9F4',
        surface: '#FFFFFF',
        subtle: '#E5F5EA',
        deep: '#991B1B',
        border: '#C7E0CD',
        banner: '#0F4D2F',
        bannerHover: '#16663F',
        primaryText: '#0F4D2F',
        primaryMid: '#DC2626',
        accent: '#EF4444',
        accentHover: '#DC2626',
        accentSoft: '#FEE2E2',
        accentLight: '#4ADE80',
        text: '#111C15',
        muted: '#4D6354',
        gold: '#EAB308',
        festiveA: '#EF4444',
        festiveB: '#22C55E',
        festiveC: '#FACC15',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(239, 68, 68, 0.17), transparent 42%), radial-gradient(circle at 10% 85%, rgba(34, 197, 94, 0.16), transparent 44%), radial-gradient(circle at 50% 0%, rgba(250, 204, 21, 0.16), transparent 40%)',
        heat: ['#C7E0CD', '#86EFAC', '#22C55E', '#EF4444', '#EAB308']
      },
      dark: {
        bg: '#0A1A12',
        surface: '#11291D',
        subtle: '#0D2117',
        deep: '#7F1D1D',
        border: '#234C36',
        banner: '#881337',
        bannerHover: '#9F1239',
        primaryText: '#F87171',
        primaryMid: '#4ADE80',
        accent: '#F87171',
        accentHover: '#FCA5A5',
        accentSoft: '#7F1D1D',
        accentLight: '#4ADE80',
        text: '#F7FAF7',
        muted: '#9AB8A6',
        gold: '#FACC15',
        festiveA: '#EF4444',
        festiveB: '#22C55E',
        festiveC: '#FACC15',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(239, 68, 68, 0.20), transparent 44%), radial-gradient(circle at 12% 85%, rgba(34, 197, 94, 0.17), transparent 45%), radial-gradient(circle at 50% 4%, rgba(250, 204, 21, 0.13), transparent 40%)',
        heat: ['#1B3627', '#15803D', '#22C55E', '#EF4444', '#FACC15']
      }
    },

    tet: {
      id: 'tet',
      name: 'Tết Nguyên Đán',
      subtitle: 'Đỏ Son Lì Xì, Mai Vàng & Đào Hồng',
      category: 'festival',
      badge: 'Tết Cổ Truyền',
      emoji: '🧧',
      seasonalEffect: 'blossom_tet',
      swatches: ['#991B1B', '#FACC15', '#FB7185', '#FFF6EC'],
      light: {
        bg: '#FFF6EC',
        surface: '#FFFFFF',
        subtle: '#FDE8DF',
        deep: '#B91C1C',
        border: '#F2C9B8',
        banner: '#991B1B',
        bannerHover: '#B91C1C',
        primaryText: '#881313',
        primaryMid: '#DC2626',
        accent: '#F59E0B',
        accentHover: '#D97706',
        accentSoft: '#FEF3C7',
        accentLight: '#FACC15',
        text: '#211111',
        muted: '#78524A',
        gold: '#EAB308',
        festiveA: '#DC2626',
        festiveB: '#FACC15',
        festiveC: '#FB7185',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(250, 204, 21, 0.24), transparent 44%), radial-gradient(circle at 10% 84%, rgba(220, 38, 38, 0.17), transparent 44%), radial-gradient(circle at 50% 2%, rgba(251, 113, 133, 0.12), transparent 42%)',
        heat: ['#F2C9B8', '#FDE68A', '#FACC15', '#EF4444', '#991B1B']
      },
      dark: {
        bg: '#1E0B0C',
        surface: '#2E1214',
        subtle: '#260E10',
        deep: '#450A0A',
        border: '#5E2426',
        banner: '#991B1B',
        bannerHover: '#B91C1C',
        primaryText: '#FACC15',
        primaryMid: '#FDA4AF',
        accent: '#FACC15',
        accentHover: '#FDE047',
        accentSoft: '#7F1D1D',
        accentLight: '#FDA4AF',
        text: '#FFF9F2',
        muted: '#CBA39D',
        gold: '#FDE047',
        festiveA: '#EF4444',
        festiveB: '#FACC15',
        festiveC: '#FB7185',
        backdrop: 'radial-gradient(circle at 88% 8%, rgba(250, 204, 21, 0.18), transparent 46%), radial-gradient(circle at 12% 84%, rgba(239, 68, 68, 0.20), transparent 46%), radial-gradient(circle at 50% 4%, rgba(251, 113, 133, 0.10), transparent 40%)',
        heat: ['#421B1D', '#991B1B', '#EF4444', '#F59E0B', '#FACC15']
      }
    },

    halloween: {
      id: 'halloween',
      name: 'Halloween · Đêm Bí Ngô',
      subtitle: 'Tím Ma Mị, Cam Bí Ngô & Xanh Độc Dược',
      category: 'festival',
      badge: 'Lễ hội Ma Mị',
      emoji: '🎃',
      seasonalEffect: 'spooky',
      swatches: ['#3B0764', '#FF7A1A', '#A3E635', '#110B1A'],
      light: {
        bg: '#F7F1FC',
        surface: '#FFFFFF',
        subtle: '#EEE1FA',
        deep: '#581C87',
        border: '#DEC2F5',
        banner: '#3B0764',
        bannerHover: '#581C87',
        primaryText: '#3B0764',
        primaryMid: '#C2410C',
        accent: '#FF7A1A',
        accentHover: '#EA580C',
        accentSoft: '#FFEDD5',
        accentLight: '#A3E635',
        text: '#181022',
        muted: '#624E78',
        gold: '#9333EA',
        festiveA: '#FF7A1A',
        festiveB: '#9333EA',
        festiveC: '#84CC16',
        backdrop: 'radial-gradient(circle at 86% 8%, rgba(255, 122, 26, 0.20), transparent 44%), radial-gradient(circle at 12% 86%, rgba(147, 51, 234, 0.16), transparent 45%), radial-gradient(circle at 82% 84%, rgba(132, 204, 22, 0.12), transparent 40%)',
        heat: ['#DEC2F5', '#FED7AA', '#FB923C', '#9333EA', '#3B0764']
      },
      dark: {
        bg: '#110B1A',
        surface: '#1C1329',
        subtle: '#160E21',
        deep: '#0A0610',
        border: '#3C2759',
        banner: '#3B0764',
        bannerHover: '#581C87',
        primaryText: '#FF8C3B',
        primaryMid: '#A3E635',
        accent: '#FF8C3B',
        accentHover: '#FFA866',
        accentSoft: '#4C1D95',
        accentLight: '#A3E635',
        text: '#F9F6FC',
        muted: '#AE9BC7',
        gold: '#A3E635',
        festiveA: '#FF8C3B',
        festiveB: '#A855F7',
        festiveC: '#A3E635',
        backdrop: 'radial-gradient(circle at 86% 8%, rgba(255, 140, 59, 0.19), transparent 46%), radial-gradient(circle at 12% 86%, rgba(168, 85, 247, 0.18), transparent 46%), radial-gradient(circle at 82% 86%, rgba(163, 230, 53, 0.10), transparent 40%)',
        heat: ['#2B1B42', '#6B21A8', '#9333EA', '#FF7A1A', '#A3E635']
      }
    }
  };

  const PRESET_ORDER = [
    'eden', 'macos', 'ocean', 'violet', 'amber', 'rose', 'mono',
    'spring', 'summer', 'autumn', 'winter',
    'christmas', 'tet', 'halloween'
  ];

  function isValidPreset(id) {
    return !!(id && Object.prototype.hasOwnProperty.call(THEME_PRESETS, id));
  }

  function normalizePresetId(id) {
    return isValidPreset(id) ? id : DEFAULT_PRESET_ID;
  }

  function formatIsoDate(date) {
    const d = date instanceof Date ? date : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /**
   * Detect the seasonal or holiday preset for a calendar date.
   * Holiday windows take precedence over meteorological seasons.
   */
  function detectSeasonalThemePreset(date) {
    const d = date instanceof Date ? date : new Date();
    const iso = formatIsoDate(d);

    for (let i = 0; i < TET_WINDOWS.length; i++) {
      const [start, end] = TET_WINDOWS[i];
      if (iso >= start && iso <= end) return 'tet';
    }

    const month = d.getMonth() + 1;
    const day = d.getDate();

    if (month === 12 && day >= 15 && day <= 27) return 'christmas';
    if ((month === 10 && day >= 20) || (month === 11 && day <= 2)) return 'halloween';

    if (month >= 3 && month <= 5) return 'spring';
    if (month >= 6 && month <= 8) return 'summer';
    if (month >= 9 && month <= 11) return 'autumn';
    return 'winter';
  }

  function getPreset(presetId) {
    return THEME_PRESETS[normalizePresetId(presetId)];
  }

  function listPresets() {
    return PRESET_ORDER.map(id => THEME_PRESETS[id]);
  }

  function resolveTokens(themeMode, presetId) {
    const preset = getPreset(presetId);
    const mode = themeMode === 'light' ? 'light' : 'dark';
    return {
      preset,
      mode,
      tokens: preset[mode]
    };
  }

  function readThemePrefsFromStorage(storageObj) {
    try {
      const store = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!store) return { theme: 'dark', themePreset: DEFAULT_PRESET_ID, seasonalEffects: true, autoSeasonalTheme: false };
      const raw = store.getItem('eden-roadmap-v4-state');
      if (!raw) return { theme: 'dark', themePreset: DEFAULT_PRESET_ID, seasonalEffects: true, autoSeasonalTheme: false };
      const parsed = JSON.parse(raw);
      const isLight = !!(parsed && parsed.uiThemeVersion === 2 && parsed.theme === 'light');
      const autoSeasonalTheme = !!(parsed && parsed.autoSeasonalTheme === true);
      const rawPreset = parsed ? parsed.themePreset : DEFAULT_PRESET_ID;
      const effectivePreset = autoSeasonalTheme
        ? detectSeasonalThemePreset()
        : normalizePresetId(rawPreset);
      const seasonalEffects = parsed && typeof parsed.seasonalEffects === 'boolean'
        ? parsed.seasonalEffects
        : true;
      return {
        theme: isLight ? 'light' : 'dark',
        themePreset: effectivePreset,
        storedPreset: normalizePresetId(rawPreset),
        seasonalEffects,
        autoSeasonalTheme
      };
    } catch (e) {
      return {
        theme: 'dark',
        themePreset: DEFAULT_PRESET_ID,
        storedPreset: DEFAULT_PRESET_ID,
        seasonalEffects: true,
        autoSeasonalTheme: false
      };
    }
  }

  const EFFECT_SYMBOLS = {
    snow: ['❄', '❅', '❆', '✨', '🎄', '🔔'],
    petals: ['🌸', '❀', '✿', '🌷', '🍃'],
    leaves: ['🍁', '🍂', '✨', '🌾'],
    blossom_tet: ['🌼', '🌸', '✨', '🧧', '🪙'],
    sunbeams: ['✦', '☀', '✧', '🌊'],
    spooky: ['🦇', '🎃', '✨', '🕸️', '👻']
  };

  const BURST_SYMBOLS_BY_PRESET = {
    christmas: ['❄️', '🎄', '⭐', '🔔', '✨'],
    tet: ['🧧', '🌼', '✨', '🌸', '🪙'],
    halloween: ['🎃', '🦇', '✨', '🕸️'],
    spring: ['🌸', '🌺', '🍃', '✨'],
    summer: ['☀️', '🌊', '✨', '✦'],
    autumn: ['🍁', '🍂', '✨'],
    winter: ['❄️', '❅', '💎', '✨']
  };

  function syncAmbientLayer(doc, effectName, enabled, presetId) {
    if (!doc || typeof doc.getElementById !== 'function') return;
    const layer = doc.getElementById('seasonal-ambient-layer');
    if (!layer) return;

    if (!enabled || !effectName || effectName === 'none') {
      if (layer.dataset.activeEffect !== 'none') {
        layer.innerHTML = '';
        layer.dataset.activeEffect = 'none';
        layer.dataset.activePreset = '';
      }
      return;
    }

    const activePreset = presetId || effectName;
    if (layer.dataset.activeEffect === effectName && layer.dataset.activePreset === activePreset && layer.childElementCount > 0) {
      return;
    }

    const preset = getPreset(activePreset);
    const symbols = preset.id === 'christmas'
      ? ['❄', '❅', '🎄', '✨', '🔔', '⭐']
      : (preset.id === 'winter' ? ['❄', '❅', '❆', '💎', '✨'] : (EFFECT_SYMBOLS[effectName] || ['•']));
    const count = effectName === 'sunbeams' ? 6 : 11;
    let html = '';
    for (let i = 0; i < count; i++) {
      const sym = symbols[i % symbols.length];
      const left = Math.round(((i + 0.35) / count) * 94 + ((i % 3) * 1.5));
      const delay = (-1 * ((i * 1.7) % 11)).toFixed(1);
      const duration = (10.5 + (i % 5) * 2.6).toFixed(1);
      const size = (12 + (i % 4) * 3);
      html += `<span class="seasonal-particle seasonal-particle--${effectName}" style="left:${left}%;animation-delay:${delay}s;animation-duration:${duration}s;font-size:${size}px;">${sym}</span>`;
    }
    layer.innerHTML = html;
    layer.dataset.activeEffect = effectName;
    layer.dataset.activePreset = activePreset;
  }

  let lastClickBurstMs = 0;
  function spawnThemeClickBurst(doc, clientX, clientY) {
    if (!doc || !doc.body || typeof doc.createElement !== 'function' || !doc.documentElement || !doc.documentElement.dataset) return;
    if (doc.documentElement.dataset.edenEffects !== 'on') return;
    const cat = doc.documentElement.dataset.edenCategory;
    if (cat !== 'season' && cat !== 'festival') return;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      } catch (e) {}
    }

    const nowMs = Date.now();
    if (nowMs - lastClickBurstMs < 85) return;
    lastClickBurstMs = nowMs;

    const presetId = normalizePresetId(doc.documentElement.dataset.edenTheme);
    const symbols = BURST_SYMBOLS_BY_PRESET[presetId] || ['✨'];
    const host = doc.createElement('div');
    host.className = 'eden-click-burst-host';
    host.setAttribute('aria-hidden', 'true');
    host.style.left = `${Math.round(clientX)}px`;
    host.style.top = `${Math.round(clientY)}px`;

    const ring = doc.createElement('span');
    ring.className = 'eden-click-ripple';
    host.appendChild(ring);

    const sparkCount = 6;
    for (let i = 0; i < sparkCount; i++) {
      const spark = doc.createElement('span');
      spark.className = 'eden-click-spark';
      const angle = (Math.PI * 2 * i) / sparkCount + ((i % 2) * 0.25);
      const dist = 24 + (i % 3) * 10;
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist - 8);
      const rot = Math.round(((i % 2 === 0 ? 1 : -1) * (45 + i * 25)));
      spark.textContent = symbols[i % symbols.length];
      spark.style.setProperty('--spark-tx', `${tx}px`);
      spark.style.setProperty('--spark-ty', `${ty}px`);
      spark.style.setProperty('--spark-rot', `${rot}deg`);
      spark.style.setProperty('--spark-delay', `${(i % 3) * 20}ms`);
      host.appendChild(spark);
    }

    doc.body.appendChild(host);
    setTimeout(() => {
      if (host.parentNode) host.parentNode.removeChild(host);
    }, 680);
  }

  function bindInteractiveButtonEffects(doc) {
    if (!doc || !doc.documentElement || typeof doc.addEventListener !== 'function') return;
    if (doc.documentElement.dataset && doc.documentElement.dataset.edenBurstBound === '1') return;
    if (doc.documentElement.dataset) {
      doc.documentElement.dataset.edenBurstBound = '1';
    }
    doc.addEventListener('click', e => {
      if (!e || typeof e.clientX !== 'number' || typeof e.clientY !== 'number') return;
      if (e.clientX === 0 && e.clientY === 0) return; // skip keyboard synthetic clicks without coordinates
      const target = e.target && typeof e.target.closest === 'function'
        ? e.target.closest('button, [data-act], .task-card input[type="checkbox"]')
        : null;
      if (!target || target.disabled) return;
      spawnThemeClickBurst(doc, e.clientX, e.clientY);
    }, { passive: true });
  }

  function applyThemeToDocument(themeMode, presetId, seasonalEffects = true, targetDoc) {
    const doc = targetDoc || (typeof document !== 'undefined' ? document : null);
    if (!doc || !doc.documentElement) return null;

    const { preset, mode, tokens } = resolveTokens(themeMode, presetId);
    const rootEl = doc.documentElement;
    const isDark = mode === 'dark';

    if (rootEl.classList) {
      if (isDark) rootEl.classList.add('dark');
      else rootEl.classList.remove('dark');
    }
    if (rootEl.dataset) {
      rootEl.dataset.edenTheme = preset.id;
      rootEl.dataset.edenCategory = preset.category || 'palette';
      rootEl.dataset.edenEffect = preset.seasonalEffect || 'none';
      rootEl.dataset.edenEffects = seasonalEffects ? 'on' : 'off';
    }

    const style = rootEl.style;
    if (style && typeof style.setProperty === 'function') {
      style.setProperty('--t-bg', tokens.bg);
      style.setProperty('--t-surface', tokens.surface);
      style.setProperty('--t-subtle', tokens.subtle);
      style.setProperty('--t-deep', tokens.deep);
      style.setProperty('--t-border', tokens.border);
      style.setProperty('--t-banner', tokens.banner);
      style.setProperty('--t-banner-hover', tokens.bannerHover);
      style.setProperty('--t-primary-text', tokens.primaryText);
      style.setProperty('--t-primary-mid', tokens.primaryMid);
      style.setProperty('--t-accent', tokens.accent);
      style.setProperty('--t-accent-hover', tokens.accentHover);
      style.setProperty('--t-accent-soft', tokens.accentSoft);
      style.setProperty('--t-accent-light', tokens.accentLight);
      style.setProperty('--t-text', tokens.text);
      style.setProperty('--t-muted', tokens.muted);
      style.setProperty('--t-gold', tokens.gold);
      style.setProperty('--t-festive-a', tokens.festiveA || tokens.accent);
      style.setProperty('--t-festive-b', tokens.festiveB || tokens.gold);
      style.setProperty('--t-festive-c', tokens.festiveC || tokens.bannerHover);
      style.setProperty('--t-backdrop', tokens.backdrop || 'none');

      // Sync canonical Eden CSS vars so custom classes & SVG fills also follow
      style.setProperty('--bg-app', tokens.bg);
      style.setProperty('--bg-surface', tokens.surface);
      style.setProperty('--bg-surface-subtle', tokens.subtle);
      style.setProperty('--border-subtle', tokens.border);
      style.setProperty('--accent-primary', tokens.banner);
      style.setProperty('--accent-turquoise', tokens.accent);
      style.setProperty('--accent-amber', tokens.gold);
      style.setProperty('--text-main', tokens.text);
      style.setProperty('--text-muted', tokens.muted);

      if (Array.isArray(tokens.heat) && tokens.heat.length >= 5) {
        for (let i = 0; i < 5; i++) {
          style.setProperty(`--hm-l${i}`, tokens.heat[i]);
        }
      }
    }

    syncAmbientLayer(doc, preset.seasonalEffect, !!seasonalEffects, preset.id);
    bindInteractiveButtonEffects(doc);
    return { preset, mode, tokens };
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return `rgba(45, 212, 191, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getChartPalette(themeMode, presetId) {
    const { mode, tokens } = resolveTokens(themeMode, presetId);
    const isDark = mode === 'dark';
    const primaryLine = isDark ? tokens.accent : tokens.banner;
    const velocityBar = isDark ? tokens.accent : tokens.banner;
    return {
      isDark,
      primaryLine,
      primaryFill: isDark ? hexToRgba(tokens.accent, 0.14) : hexToRgba(tokens.banner, 0.10),
      targetLine: isDark ? hexToRgba(tokens.muted, 0.55) : hexToRgba(tokens.muted, 0.45),
      velocityBar,
      velocityBarHover: isDark ? tokens.accentHover : tokens.accent,
      velocityTrack: tokens.subtle,
      gridColor: isDark ? hexToRgba(tokens.border, 0.45) : hexToRgba(tokens.border, 0.65),
      tickColor: tokens.muted,
      tooltipBg: isDark ? tokens.surface : tokens.banner,
      tooltipBorder: isDark ? tokens.border : tokens.bannerHover,
      gold: tokens.gold,
      heat: tokens.heat
    };
  }

  function getTitleBarOverlaySpec(themeMode, presetId) {
    const { mode, tokens } = resolveTokens(themeMode, presetId);
    const isDark = mode === 'dark';
    return {
      color: tokens.bg,
      symbolColor: isDark ? tokens.muted : tokens.banner,
      height: 36
    };
  }

  return {
    DEFAULT_PRESET_ID,
    CATEGORY_META,
    THEME_PRESETS,
    PRESET_ORDER,
    TET_WINDOWS,
    isValidPreset,
    normalizePresetId,
    detectSeasonalThemePreset,
    getPreset,
    listPresets,
    resolveTokens,
    readThemePrefsFromStorage,
    applyThemeToDocument,
    syncAmbientLayer,
    spawnThemeClickBurst,
    getChartPalette,
    getTitleBarOverlaySpec,
    hexToRgba
  };
});
