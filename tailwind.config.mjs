/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#fff8ec',
          100: '#fff0d3',
          200: '#ffde9f',
          300: '#ffc764',
          400: '#ffaa2c',
          500: '#ff8f07',
          600: '#e06f00',
          700: '#ba5000',
          800: '#943f00',
          900: '#783400',
          950: '#451800',
        },
        brand: {
          orange: '#E8600A',
          dark:   '#1a1a2e',
          gray:   '#6b7280',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
