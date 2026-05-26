/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#bcd9ff',
          300: '#8dc0ff',
          400: '#579dff',
          500: '#2f7bff',
          600: '#1c5ef1',
          700: '#1849c4',
          800: '#193e9c',
          900: '#1a387b',
        },
        ink: {
          50:  '#f6f7f9',
          100: '#eceef2',
          200: '#d5d9e1',
          300: '#aeb5c2',
          400: '#7c8595',
          500: '#586172',
          600: '#404a5b',
          700: '#2f3848',
          800: '#1f2532',
          900: '#10141d',
          950: '#080b12',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        soft: '0 4px 20px -8px rgba(15, 23, 42, 0.15)',
      },
    },
  },
  plugins: [],
};
