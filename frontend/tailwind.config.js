/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F1F4F1',
        ink: '#0B1B24',
        line: '#D6E0DC',
        teal: { DEFAULT: '#0F766E', soft: '#D9EEEA' },
        weak: { DEFAULT: '#D9363E', soft: '#FCE4E4' },
        medium: { DEFAULT: '#B7790C', soft: '#FBF0D6' },
        strong: { DEFAULT: '#238C5C', soft: '#DDF3E7' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: { lift: '0 1px 0 rgba(11,27,36,.04), 0 12px 32px -12px rgba(11,27,36,.18)' },
    },
  },
  plugins: [],
}
