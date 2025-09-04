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
          red: '#C00000', // Màu chính - Đỏ
          white: '#FFFFFF', // Màu chính - Trắng
          blue: '#1976D2', // Màu chính - Xanh dương
        },
        button: {
          blue: '#1976D2', // Nút - Xanh dương
          orange: '#FF9800', // Nút - Cam
        },
        thumb: {
          red: '#C00000', // Thumbnail - Đỏ
          black: '#111111', // Thumbnail - Đen
        },
      },
    },
  },
  plugins: [],
} 