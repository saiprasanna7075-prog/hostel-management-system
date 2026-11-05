import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f5ff',
          100: '#e0ebff',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#0f172a', // Dark Navy primary
          DEFAULT: '#0f172a',
        },
        accent: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          500: '#14b8a6',
          600: '#0d9488', // Subtle teal accent
          DEFAULT: '#0d9488',
        },
        status: {
          available: '#16a34a', // Green
          allocated: '#f59e0b', // Amber
          checkedIn: '#2563eb', // Blue
          unavailable: '#dc2626', // Red
        }
      },
    },
  },
  plugins: [],
};
export default config;
