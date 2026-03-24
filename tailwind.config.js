/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        'sf-navy': '#0D1B3E',
        'sf-navy-mid': '#1A2B54',
        'sf-cyan': '#00D4D8',
        'sf-cyan-light': '#E0FAFA',
        'sf-bg': '#F0F2F6',
        'sf-surface': '#FFFFFF',
        'sf-surface-2': '#F5F7FA',
        'sf-text-primary': '#0D1B3E',
        'sf-text-secondary': '#6B7A99',
        'sf-text-on-dark': '#FFFFFF',
      },
      fontFamily: {
        'lexend': ['Lexend', 'sans-serif'],
      },
      borderRadius: {
        'sf-sm': '8px',
        'sf-md': '16px',
        'sf-lg': '24px',
        'sf-xl': '32px',
        'sf-pill': '999px',
      },
      boxShadow: {
        'sf-card': '0 2px 12px rgba(13, 27, 62, 0.08)',
        'sf-fab': '0 4px 16px rgba(0, 212, 216, 0.35)',
      },
    },
  },
  plugins: [],
}
