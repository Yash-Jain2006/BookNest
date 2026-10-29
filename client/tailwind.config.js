/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f1f6f4',
          100: '#ddebe5',
          200: '#bed8cd',
          300: '#93bfae',
          400: '#5f9e87',
          500: '#397e68',
          600: '#286452',
          700: '#193D32', // Primary Heritage Forest
          800: '#143229',
          900: '#0f261f',
          950: '#081712',
        },
        sage: {
          50: '#f7f8f6',
          100: '#edf2eb',
          200: '#dbe3d8',
          300: '#c3d2be',
          400: '#a5b69c', // Heritage Sage
          500: '#879c7d',
          600: '#697d60',
          700: '#53634c',
          800: '#434f3e',
          900: '#384234',
        },
        sand: {
          50: '#faf8f3',
          100: '#f4efe3',
          200: '#e9dfc6',
          300: '#d9c7a2', // Heritage Sand
          400: '#c7af7d',
          500: '#b3965d',
          600: '#987b47',
          700: '#796038',
          800: '#644f31',
          900: '#54432c',
        },
        ink: {
          50: '#f6f7f6',
          100: '#ebedeb',
          200: '#d7dad5',
          300: '#b9beb6',
          400: '#949a8f',
          500: '#747b6f',
          600: '#595e55',
          700: '#474b43',
          800: '#292C27', // Heritage Ink
          900: '#1e201d',
          950: '#121311',
        },
        ivory: {
          50: '#ffffff',
          100: '#fcfbf8',
          200: '#f7f5ef', // Heritage Ivory
          300: '#eee9dc',
          400: '#ded4be',
          500: '#cbbba0',
        },
        library: {
          50: '#fcfbf8',
          100: '#f7f5ef', // Ivory
          200: '#e9dfc6', // Soft Sand
          300: '#d9c7a2', // Sand
          400: '#c3d2be', // Soft Sage
          500: '#a5b69c', // Sage
          600: '#5f9e87',
          700: '#286452',
          800: '#193D32', // Forest
          900: '#143229',
          950: '#081712',
        }
      }
    },
  },
  plugins: [],
}
