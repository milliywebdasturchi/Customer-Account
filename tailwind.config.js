/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'system-ui', 'Segoe UI', 'sans-serif'] },
      colors: {
        navy: {
          50: '#f1f5fb', 100: '#e1eaf6', 200: '#c3d4ec', 300: '#93b0da', 400: '#5e86c2',
          500: '#3a64a6', 600: '#274c88', 700: '#1d3a6b', 800: '#17305a', 900: '#0f2145', 950: '#0a1630',
        },
      },
      boxShadow: { card: '0 1px 2px rgba(15,33,69,.04), 0 1px 3px rgba(15,33,69,.06)' },
    },
  },
  plugins: [],
}
