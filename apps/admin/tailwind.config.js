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
        '2xs': ['0.875rem', { lineHeight: '1.25rem' }], // 14px
        xs: ['0.9375rem', { lineHeight: '1.45rem' }],   // 15px (never below 15px!)
        sm: ['1rem', { lineHeight: '1.55rem' }],        // 16px (admin tables, forms, edit-mode bar >= 16px)
        base: ['1.0625rem', { lineHeight: '1.65rem' }], // 17px
        lg: ['1.25rem', { lineHeight: '1.75rem' }],     // 20px
        xl: ['1.375rem', { lineHeight: '1.85rem' }],    // 22px
        '2xl': ['1.5rem', { lineHeight: '2rem' }],      // 24px
      },
      colors: {
        zenora: {
          bg: '#F3F0E8',
          surface: '#FBFAF6',
          primary: '#56624A',
          primaryHover: '#444E3B',
          text: '#292820',
          muted: '#777568',
          accent: '#B69A68',
          accentLight: '#D4BF95',
          border: '#DED9CC',
          dark: '#34372D',
        },
      },
      fontFamily: {
        display: ['var(--font-main)'],
        sans: ['var(--font-main)'],
        serif: ['var(--font-main)'],
      },
    },
  },
  plugins: [],
};
