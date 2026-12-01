/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cocoa: {
          50: '#fbf6f1',
          100: '#f3e6d8',
          200: '#e6cbb0',
          400: '#c08a5a',
          600: '#8b5a2b',
          800: '#4e3118',
          900: '#2e1c0d',
        },
        frosting: '#f7b2c4',
      },
    },
  },
  plugins: [],
};
