import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#CC8800',
        secondary: '#A3B18A',
        background: '#1A1614',
        'on-background': '#F5F2ED',
        surface: '#231F1C',
        'surface-container': '#2D2824',
        'surface-container-low': '#282320',
        'surface-container-lowest': '#151210',
        'surface-container-high': '#36302B',
        'surface-container-highest': '#423B35',
        'on-surface': '#F5F2ED',
        'on-surface-variant': '#C8C2B8',
        outline: '#6B635B',
        'outline-variant': '#4A443F',
        'on-primary': '#1A1614',
        'secondary-container': '#3F4536',
        'on-secondary-container': '#E3E7D3',
        error: '#E67E6E',
      },
      fontFamily: {
        headline: ['Newsreader', 'serif'],
        body: ['Manrope', 'sans-serif'],
        label: ['Manrope', 'sans-serif'],
        sans: ['Manrope', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0px',
        lg: '0px',
        xl: '0px',
        full: '9999px',
      },
    },
  },
  plugins: [],
};

export default config;
