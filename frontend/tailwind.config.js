/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        signal: {
          blue: '#1D74E5',
          'blue-dark': '#0B7DDB',
          bg: '#F0F0F0',
          'bg-dark': '#0D0D0D',
          surface: '#FFFFFF',
          'surface-dark': '#1B1B1B',
          'surface-2': '#E9E9E9',
          'surface-2-dark': '#2A2A2A',
          bubble: '#FFFFFF',
          'bubble-dark': '#2A2A2A',
          text: '#111111',
          'text-secondary': '#666666',
          'text-dark': '#E0E0E0',
          'text-secondary-dark': '#999999',
          green: '#3DDC84',
        },
      },
    },
  },
  plugins: [],
};