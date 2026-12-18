import { BRAND } from '@agi/shared';
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AGI Community',
    short_name: 'AGI',
    description: 'Verified opportunities, events, Circles and introductions for African professionals.',
    start_url: '/home',
    display: 'standalone',
    background_color: BRAND.cream,
    theme_color: BRAND.forest,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
