import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'My Bible Buddy — Your Daily Spiritual Walk & Christian Library',
    short_name: 'My Bible Buddy',
    description:
      'My Bible Buddy: 365-day morning and evening devotionals with scripture, inspiration & prayer burdens, Holy Bible, 159 Christian classics, scripture companion, and voice notes.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8f4ec',
    theme_color: '#8c5a2b',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/logo.png',
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    shortcuts: [
      {
        name: 'Daily Devotional (Morning & Evening)',
        short_name: 'Devotional',
        description: 'Read and pray through today’s scripture, inspiration & prayer burdens',
        url: '/devotional',
      },
      {
        name: 'Read Holy Bible',
        short_name: 'Bible',
        description: 'Open the offline Bible & cross references',
        url: '/bible',
      },
      {
        name: 'Classics Library',
        short_name: 'Library',
        description: 'Read or listen to your ministry PDF books offline',
        url: '/library',
      },
      {
        name: 'Journal & Reflections',
        short_name: 'Journal',
        description: 'Record your spiritual revelations, highlights & voice notes',
        url: '/notes',
      },
      {
        name: 'Sanctuary Meditations',
        short_name: 'Sanctuary',
        description: 'Ambient soaking worship, peace & Scripture listening',
        url: '/meditate',
      },
    ],
  };
}
