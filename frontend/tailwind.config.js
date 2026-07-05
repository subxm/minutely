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
          bg: '#FAF9F6',        // Warm off-white/cream
          card: '#FFFFFF',      // Surface/cards
          hover: '#F2F0EB',     // Hover/active surface
          border: '#E8E6E1',    // Soft warm-gray border
          divider: '#EAE7E1',   // Divider
          accent: '#1A1A18',    // Monochrome near-black
          accentHover: '#000000',
          text: '#1A1A18',      // Text primary
          textMuted: '#6B6862', // Text secondary
          textTertiary: '#A8A49C', // Text tertiary/muted
          warning: '#1A1A18',   // Monochrome
          success: '#1A1A18',   // Monochrome
        }
      },
      fontFamily: {
        serif: ['Lora', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
}
