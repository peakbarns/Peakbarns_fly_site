/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        volt: {
          bg: '#0D0F12',
          surface: '#161920',
          'surface-alt': '#1E2129',
          border: '#2A2D35',
          'text-primary': '#E8E9EC',
          'text-secondary': '#9B9DA3',
          'text-muted': '#6B6D73',
          amber: '#D4922B',
          'amber-light': '#E8A940',
          blue: '#4A6FA5',
          'blue-light': '#6B8FC5',
          teal: '#3A8A7D',
          'teal-light': '#4FAFA0',
          red: '#C45252',
          'red-light': '#D47272',
          cheap: '#4A6FA5',
          average: '#6B6D73',
          expensive: '#D4922B',
          'very-expensive': '#C45252',
          negative: '#3A8A7D',
        },
      },
      fontFamily: {
        mono: ['IBMPlexMono_400Regular'],
        'mono-medium': ['IBMPlexMono_500Medium'],
        'mono-bold': ['IBMPlexMono_700Bold'],
        sans: ['DMSans_400Regular'],
        'sans-medium': ['DMSans_500Medium'],
        'sans-bold': ['DMSans_700Bold'],
      },
    },
  },
  plugins: [],
};
