import type { Config } from 'tailwindcss'

/**
 * DQMS design tokens — "Ink & Lagoon"
 *
 * ink     → cool neutral ramp used for text, surfaces and borders
 * brand   → lagoon green; brand-600 is the AA-compliant action color on white
 * signal  → amber; reserved for attention moments ("it's your turn")
 * info    → blue; "being served" states
 * danger  → rose; destructive and terminal states
 *
 * Tailwind's default palette is kept (extend) so admin screens continue to render.
 */
const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          50: '#F7F8FA',
          100: '#EEF0F4',
          200: '#DFE3EA',
          300: '#C5CBD6',
          400: '#9AA3B2',
          500: '#6B7587',
          600: '#4C5566',
          700: '#363E4D',
          800: '#232A36',
          900: '#141A24',
          950: '#0A0E16',
        },
        brand: {
          50: '#EEFBF7',
          100: '#D5F5EB',
          200: '#AEEAD8',
          300: '#78D9BF',
          400: '#3FC0A1',
          500: '#17A487',
          600: '#0B846D',
          700: '#0A6A59',
          800: '#0C5549',
          900: '#0D463D',
          950: '#032822',
        },
        signal: {
          50: '#FFF8EB',
          100: '#FEEBC7',
          200: '#FDD58A',
          300: '#FCBA4D',
          400: '#FA9F24',
          500: '#EE840B',
          600: '#D06606',
          700: '#AD4B09',
          800: '#8C3B0E',
          900: '#73310F',
        },
        info: {
          50: '#EEF4FF',
          100: '#DCE7FE',
          200: '#BCD0FD',
          500: '#3B6FF0',
          600: '#2756D9',
          700: '#1E44B0',
        },
        danger: {
          DEFAULT: '#CC2338',
          foreground: '#FFFFFF',
          50: '#FFF1F2',
          100: '#FFE1E4',
          200: '#FEC8CE',
          500: '#E5374C',
          600: '#CC2338',
          700: '#AB1A2D',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#0B846D',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#4C5566',
          foreground: '#FFFFFF',
        },
        success: {
          DEFAULT: '#0B846D',
          foreground: '#FFFFFF',
        },
        warning: {
          DEFAULT: '#EE840B',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        xl: 'calc(var(--radius) + 4px)',
        '2xl': 'calc(var(--radius) + 8px)',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(10 14 22 / 0.05)',
        card: '0 1px 2px 0 rgb(10 14 22 / 0.04), 0 1px 3px 0 rgb(10 14 22 / 0.06)',
        raised: '0 1px 2px 0 rgb(10 14 22 / 0.04), 0 8px 24px -6px rgb(10 14 22 / 0.12)',
        overlay: '0 24px 64px -12px rgb(10 14 22 / 0.28)',
        'brand-glow': '0 10px 30px -10px rgb(11 132 109 / 0.55)',
        'signal-glow': '0 10px 30px -8px rgb(238 132 11 / 0.55)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'live-ping': {
          '75%, 100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        'signal-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(238 132 11 / 0.45)' },
          '50%': { boxShadow: '0 0 0 12px rgb(238 132 11 / 0)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        shimmer: 'shimmer 1.6s infinite',
        'live-ping': 'live-ping 1.6s cubic-bezier(0, 0, 0.2, 1) infinite',
        'signal-pulse': 'signal-pulse 2s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
