import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Aarnav Anand | Full Stack Developer',
    short_name: 'Aarnav Anand',
    description:
      'Portfolio of Aarnav Anand, a full stack developer building reliable web products with Next.js, React, TypeScript, and practical backend architecture.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b0b1a',
    theme_color: '#0b0b1a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
