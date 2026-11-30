/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B0E14',
        card: '#151A23',
        cardHover: '#1B2230',
        neonOrange: '#FF4D00',
        neonGold: '#FFB800',
        esportsGreen: '#00E676',
        esportsRed: '#FF2A4D',
      },
      fontFamily: {
        gaming: ['Rajdhani', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
