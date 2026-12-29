/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'var(--nodi-brand)',
          soft: 'var(--nodi-brand-soft)',
          hover: 'var(--nodi-brand-hover)'
        },
        ink: 'var(--nodi-ink)',
        canvas: 'var(--nodi-bg)',
        surface: 'var(--nodi-surface)',
        line: 'var(--nodi-border)',
        success: 'var(--nodi-success)',
        warning: 'var(--nodi-warning)',
        danger: 'var(--nodi-error)',
        info: 'var(--nodi-info)'
      },
      fontFamily: {
        sans: ['var(--nodi-font-sans)'],
        serif: ['var(--nodi-font-serif)'],
        mono: ['var(--nodi-font-mono)']
      },
      borderRadius: {
        control: 'var(--nodi-radius-control)',
        card: 'var(--nodi-radius-card)',
        pill: 'var(--nodi-radius-pill)'
      },
      boxShadow: {
        soft: 'var(--nodi-shadow-soft)',
        card: 'var(--nodi-shadow-card)',
        glow: 'var(--nodi-shadow-glow)',
        focus: 'var(--nodi-focus-ring)'
      },
      transitionTimingFunction: {
        brand: 'var(--nodi-ease)'
      }
    }
  },
  plugins: []
}
