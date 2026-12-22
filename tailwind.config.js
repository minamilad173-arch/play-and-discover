/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './js/**/*.js',
    './data/**/*.js'
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F0F5FA',
          100: '#DCE6F2',
          200: '#B8CDE4',
          600: '#1A4574',
          700: '#14375E',
          800: '#0F294A',
          900: '#0A1C34'
        },
        tealbrand: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E'
        },
        emeraldbrand: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          400: '#34D399',
          500: '#10B981',
          600: '#0D9488',
          700: '#047857'
        },
        goldbrand: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706'
        }
      },
      fontFamily: {
        heading: ['"Noto Kufi Arabic"', '"Cairo"', '"Segoe UI"', 'Tahoma', 'sans-serif'],
        sans: ['"Noto Sans Arabic"', '"Cairo"', '"Segoe UI"', 'Tahoma', 'system-ui', 'sans-serif'],
        latin: ['"Cairo"', 'system-ui', '-apple-system', 'sans-serif']
      }
    }
  },
  safelist: [
    'bg-sky-50', 'border-sky-200', 'text-sky-800', 'bg-sky-500',
    'bg-purple-50', 'border-purple-200', 'text-purple-800', 'bg-purple-500',
    'bg-emerald-50', 'border-emerald-200', 'text-emerald-800', 'bg-emerald-500',
    'bg-amber-50', 'border-amber-200', 'text-amber-900', 'bg-amber-500',
    'bg-orange-50', 'border-orange-200', 'text-orange-900', 'bg-orange-500',
    'bg-teal-50', 'border-teal-200', 'text-teal-800', 'bg-teal-600',
    'from-emerald-500', 'to-teal-600', 'from-navy-800', 'to-navy-600',
    'from-sky-500', 'to-indigo-600', 'from-amber-400', 'to-amber-500',
    'bg-emerald-100', 'text-emerald-700', 'border-emerald-300',
    'bg-sky-100', 'text-sky-700', 'border-sky-300',
    'bg-rose-50', 'border-rose-200', 'text-rose-700', 'bg-rose-100',
    'bg-indigo-50', 'border-indigo-200', 'text-indigo-800'
  ],
  plugins: []
};
