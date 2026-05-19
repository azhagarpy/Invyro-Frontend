/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#FAF9F6',
        surface: '#FFFFFF',
        'surface-container-low': '#F7F7F9',
        'surface-container-lowest': '#FFFFFF',
        primary: '#1A1A1A',
        'primary-variant': '#333333',
        error: '#D32F2F',
        tertiary: '#ff5c5c',
        border: '#EAEAEA',
      },
      fontFamily: {
        headline: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        label: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        'xl': '16px',
        '2xl': '24px',
        '3xl': '32px',
      },
      boxShadow: {
        'sm': '0 2px 8px rgba(0,0,0,0.04)',
        'md': '0 4px 16px rgba(0,0,0,0.06)',
        'lg': '0 8px 32px rgba(0,0,0,0.08)',
      }
    },
  },
  plugins: [],
}
