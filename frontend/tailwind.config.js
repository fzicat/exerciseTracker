export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Gruvbox Dark (default)
        'bg-dark': '#282828',
        'fg-dark': '#ebdbb2',
        'accent-dark': '#fe8019',
        'gray-dark': '#928374',
        'surface-dark': '#3c3836',
        // Gruvbox Light
        'bg-light': '#fbf1c7',
        'fg-light': '#3c3836',
        'accent-light': '#d65d0e',
        'gray-light': '#928374',
        'surface-light': '#ebdbb2',
      },
    },
  },
  plugins: [],
}
