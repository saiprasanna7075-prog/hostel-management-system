import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#050811',
          900: '#0b1120',
          850: '#0f172a',
          800: '#162038',
        },
        primary: {
          50: '#ecfeff',
          100: '#cffafe',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490',
          800: '#155e75',
          900: '#0b1120',
          DEFAULT: '#06b6d4',
        },
        accent: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          DEFAULT: '#14b8a6',
        },
        status: {
          available: '#10b981', // Glowing Emerald Green
          allocated: '#f59e0b', // Glowing Amber
          checkedIn: '#3b82f6', // Glowing Electric Blue
          unavailable: '#f43f5e', // Glowing Rose Red
        },
      },
      animation: {
        'pulse-slow': 'pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
export default config;
