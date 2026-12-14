import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AGI Community',
    short_name: 'AGI',
    description: 'Verified opportunities, events, Circles and introductions for African professionals.',
    start_url: '/home',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#16213E',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
