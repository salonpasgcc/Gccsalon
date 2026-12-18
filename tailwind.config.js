/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0A0A0B',
          900: '#0A0A0B',
          850: '#0E0E10',
          800: '#141417',
          700: '#1C1C21',
          600: '#26262C',
          500: '#33333B',
        },
        gold: {
          50: '#FBF6E7',
          100: '#F5EBC8',
          200: '#EBD996',
          300: '#E0C56A',
          400: '#D4AF37',
          500: '#C39A2B',
          600: '#A37F1F',
          700: '#7F6218',
          800: '#5C4611',
          900: '#3A2C0B',
        },
        pearl: {
          50: '#FDFCF9',
          100: '#F5F2EB',
          200: '#E8E4D8',
          300: '#D6D1C0',
          400: '#B0A98F',
          500: '#8F876E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,0.45)',
        'glow-gold': '0 0 24px rgba(212,175,55,0.18), 0 0 60px rgba(212,175,55,0.07)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(60px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.55s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fade-in 0.3s ease both',
        'slide-in-right': 'slide-in-right 0.4s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 3.2s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
