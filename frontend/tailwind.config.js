/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF7EB',
          100: '#FFEED6',
          200: '#FFD7A8',
          300: '#FFBF7A',
          400: '#FFA54C',
          500: '#FF8A3D', // Primary Orange
          600: '#E56F20',
          700: '#B85210',
          800: '#8A3B0B',
          900: '#382B24', // Dark Brown
        },
        cream: {
          light: '#FFFDF9',
          DEFAULT: '#FFF7EB',
          dark: '#F5E8D3',
        },
        darkbrown: {
          light: '#54433A',
          DEFAULT: '#382B24',
          dark: '#241B16',
        },
      },
      fontFamily: {
        sans: ['Prompt', 'Noto Sans Thai', 'sans-serif'],
        thai: ['Prompt', 'Noto Sans Thai', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(56, 43, 36, 0.08)',
        'soft-lg': '0 10px 30px -4px rgba(56, 43, 36, 0.12)',
        'soft-xl': '0 20px 40px -8px rgba(56, 43, 36, 0.16)',
        'soft-2xl': '0 25px 60px -12px rgba(56, 43, 36, 0.22)',
        'card': '0 8px 30px rgba(56, 43, 36, 0.06)',
        'glow': '0 0 25px rgba(255, 138, 61, 0.35)',
        'glow-warm': '0 0 35px rgba(245, 158, 11, 0.30)',
      },
      animation: {
        'spin-slow': 'spin 12s linear infinite',
        'bounce-subtle': 'bounceSubtle 2s ease-in-out infinite',
        'pulse-warm': 'pulseWarm 2s ease-in-out infinite',
        'float-slow': 'floatSlow 4s ease-in-out infinite',
        'shine-sweep': 'shineSweep 2.5s ease-in-out infinite',
      },
      keyframes: {
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseWarm: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.85', transform: 'scale(1.02)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        shineSweep: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(200%)' },
        },
      },
    },
  },
  plugins: [],
}

