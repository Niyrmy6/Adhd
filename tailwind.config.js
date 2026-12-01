/** Palette sampled from the reference: coral header, cream body, maroon outlines, pastel arcs. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        coral: { DEFAULT: '#EE4D63', dark: '#C93550', deep: '#8F2040' },
        maroon: { DEFAULT: '#4A1024', soft: '#7A3347' },
        cream: { DEFAULT: '#FFF5E1', deep: '#F5E6C8' },
        parchment: '#FBEBC8',
        brass: '#D9A441',
        sun: '#FFC24B',
        sky: '#8FD3F4',
        rose: '#F59BB8',
        mint: '#A6DDB0',
        peach: '#FFB27D',
        lilac: '#B9A0E0',
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        silk: ['Silkscreen', '"Press Start 2P"', 'monospace'],
        body: ['"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
