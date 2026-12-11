import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'rgb(var(--public-brand-primary, 25 78 221) / <alpha-value>)',
          primaryDark: 'rgb(var(--public-brand-primaryDark, 16 52 165) / <alpha-value>)',
          secondary: 'rgb(var(--public-brand-secondary, 36 88 211) / <alpha-value>)',
          light: 'rgb(var(--public-brand-light, 238 244 255) / <alpha-value>)',
          soft: 'rgb(var(--public-brand-soft, 226 236 255) / <alpha-value>)',
          hover: 'rgb(var(--public-brand-hover, 247 250 255) / <alpha-value>)',
          border: 'rgb(var(--public-brand-border, 214 226 248) / <alpha-value>)',
          text: 'rgb(var(--public-brand-text, 16 35 71) / <alpha-value>)',
          muted: 'rgb(var(--public-brand-muted, 72 90 120) / <alpha-value>)',
          placeholder: 'rgb(var(--public-brand-placeholder, 90 106 134) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
    },
  },
  plugins: [],
};

export default config;
