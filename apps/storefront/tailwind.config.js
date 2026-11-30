/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontSize: {
        '2xs': ['0.8125rem', { lineHeight: '1.15rem' }], // 13px
        xs: ['0.875rem', { lineHeight: '1.35rem' }],     // 14px
        sm: ['0.9375rem', { lineHeight: '1.45rem' }],    // 15px
        base: ['1rem', { lineHeight: '1.55rem' }],       // 16px (tăng 1 cỡ từ 15px)
        lg: ['1.125rem', { lineHeight: '1.65rem' }],     // 18px
        xl: ['1.25rem', { lineHeight: '1.75rem' }],      // 20px
        '2xl': ['1.375rem', { lineHeight: '1.85rem' }],  // 22px
        '3xl': ['1.75rem', { lineHeight: '2.1rem' }],    // 28px
        '4xl': ['2.125rem', { lineHeight: '2.45rem' }],  // 34px
        '5xl': ['2.375rem', { lineHeight: '1.2' }],      // 38px
        '6xl': ['3.75rem', { lineHeight: '1.15' }],      // 60px
      },
      colors: {
        // ZENORA Master Palette (Japanese Zen + Natural Luxury)
        zenora: {
          bg: '#F3F0E8',         // Washi warm background
          surface: '#FBFAF6',    // Tatami / pure surface
          primary: '#56624A',    // Mori moss green
          primaryHover: '#444E3B',
          text: '#292820',       // Sumi dark ink
          muted: '#777568',      // Aged stone
          accent: '#B69A68',     // Warm artisan gold
          accentLight: '#D4BF95',
          border: '#DED9CC',     // Fine linen line
          dark: '#34372D',       // Bamboo shadow
        },
        // Aliases for compatibility
        zen: {
          primary: '#56624A',
          dark: '#34372D',
          bg: '#F3F0E8',
          surface: '#FBFAF6',
          text: '#292820',
          muted: '#777568',
          accent: '#B69A68',
          accentLight: '#D4BF95',
          border: '#DED9CC',
          card: '#FBFAF6',
          red: '#9E3A26',
        },
        // Preserve pts legacy aliases mapped to luxury palette
        pts: {
          bg: '#F3F0E8',
          fg: '#292820',
          muted: '#777568',
          surface: '#FBFAF6',
          surface2: '#ECE7DB',
          line: '#DED9CC',
          gold: '#B69A68',
          goldHi: '#D4BF95',
          goldMid: '#B69A68',
          btn: '#56624A',
          btnFg: '#FBFAF6',
          btnHover: '#444E3B',
          hdr: '#34372D',
          heroA: '#34372D',
          heroB: '#45493B',
          paper: '#F3F0E8',
          paperSoft: '#EAE5D8',
          ruby: '#9E3A26',
          jade: '#56624A',
        },
      },
      fontFamily: {
        display: ['"Times New Roman"', 'Times', 'serif'],
        sans: ['"Times New Roman"', 'Times', 'serif'],
        serif: ['"Times New Roman"', 'Times', 'serif'],
      },
    },
  },
  plugins: [],
};
