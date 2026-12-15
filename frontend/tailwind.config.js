/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fundo: '#1E2619',
        superficie: '#2A3521',
        borda: '#3D4D2E',
        'verde-suave': '#A8C686',
        amarelo: '#FFC93C',
        creme: '#F6F1E3',
      },
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        suave: '0 8px 24px rgba(0, 0, 0, 0.28)',
        brilho: '0 6px 20px rgba(255, 201, 60, 0.22)',
      },
    },
  },
  plugins: [],
};
