import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/client/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: {
          850: '#1a2332',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
