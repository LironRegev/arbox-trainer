/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // ← חשוב! מצב כהה לפי קלאס .dark
  content: [
    './index.html',          // אם יש
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      // אפשר להרחיב פה צבעים/טיפוגרפיה/אנימציות בהמשך
    },
  },
  plugins: [],
};
