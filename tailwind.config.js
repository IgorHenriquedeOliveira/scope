/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        background: {
          dark: '#0C0D0F',
          light: '#F9FAFB',
        },
        surface: {
          dark: '#131518',
          light: '#FFFFFF',
        },
        elevated: {
          dark: '#1A1D21',
          light: '#F3F4F6',
        },
        border: {
          dark: '#262930',
          light: '#E5E7EB',
        },
        text: {
          primary: {
            dark: '#F3F4F6',
            light: '#111827',
          },
          secondary: {
            dark: '#8E95A2',
            light: '#6B7280',
          },
        },
        accent: '#2563EB',
      },
    },
  },
  plugins: [],
}
