const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Theme tokens: CSS variables (RGB channels) defined per theme in src/index.css.
        bg: v('bg'),
        side: v('side'),
        panel: v('panel'),
        raise: v('raise'),
        hover: v('hover'),
        press: v('press'),
        sunk: v('sunk'),
        line: v('line'),
        line2: v('line2'),
        line3: v('line3'),
        line4: v('line4'),
        ink: v('ink'),
        soft: v('soft'),
        dim: v('dim'),
        mute: v('mute'),
        focus: v('focus'),
        accent: { DEFAULT: v('accent'), hi: v('accent-hi'), ink: v('accent-ink'), bg: v('accent-bg'), hover: v('accent-hover'), strong: v('accent-strong') },
        ok: { DEFAULT: v('ok'), bg: v('ok-bg') },
        warn: { DEFAULT: v('warn'), bg: v('warn-bg') },
        bad: { DEFAULT: v('bad'), bg: v('bad-bg') },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
