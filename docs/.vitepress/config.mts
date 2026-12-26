import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'ESPHome Lab',
  description: "ESPHome devices for my smart home, from water tank fillers to whatever's next.",
  base: '/esphome-lab/',
  cleanUrls: true,
  lastUpdated: true,
  head: [
    ['link', { rel: 'icon', href: '/esphome-lab/favicon.svg', type: 'image/svg+xml' }],
    // Counts visits with no cookies, on the live site only.
    ['script', { type: 'module', async: '', src: 'https://joaquincicetti.com.ar/analytics.js' }],
  ],
  themeConfig: {
    logo: '/favicon.svg',
    nav: [
      { text: 'Showcase', link: '/showcase/water-tank-filler' },
      { text: 'Getting started', link: '/getting-started' },
      { text: 'Devices', link: '/devices/' },
      { text: 'Shared packages', link: '/packages' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/getting-started' },
          { text: 'Shared packages', link: '/packages' },
        ],
      },
      {
        text: 'Devices',
        items: [
          { text: 'Overview', link: '/devices/' },
          { text: 'Water tank filler', link: '/devices/water-tank-filler' },
          { text: 'Water tank filler in 3D', link: '/showcase/water-tank-filler' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/JoaquinCicetti/esphome-lab' }],
    editLink: {
      pattern: 'https://github.com/JoaquinCicetti/esphome-lab/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },
    search: { provider: 'local' },
    outline: { level: [2, 3] },
    footer: { message: 'Built with ESPHome and VitePress.' },
  },
})
