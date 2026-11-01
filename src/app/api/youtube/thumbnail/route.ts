import { NextRequest, NextResponse } from 'next/server';

// High-quality SVG worship placeholder if YouTube thumbnail cannot be reached
const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#18181b"/>
      <stop offset="50%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#020617"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <circle cx="240" cy="180" r="100" fill="url(#glow)"/>
  <circle cx="240" cy="180" r="42" fill="#1e1b4b" stroke="#f59e0b" stroke-width="2"/>
  <polygon points="232,164 256,180 232,196" fill="#f59e0b"/>
  <text x="240" y="255" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" letter-spacing="0.5">CHRISTIAN SOAKING WORSHIP</text>
  <text x="240" y="278" text-anchor="middle" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500">Audio Stream Sanctuary</text>
</svg>`;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  // Validate YouTube video ID format (11 alphanumeric, hyphen, underscore characters)
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) {
    return new NextResponse(FALLBACK_SVG, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
      },
    });
  }

  // Attempt thumbnail fetch candidates from YouTube CDN server-side
  const candidateUrls = [
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/default.jpg`,
  ];

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Referer: 'https://www.youtube.com/',
        },
        next: { revalidate: 86400 },
      });

      if (res.ok) {
        const contentType = res.headers.get('content-type') || 'image/jpeg';
        const buffer = await res.arrayBuffer();

        // Avoid returning tiny 1x1 or error placeholders (valid thumbnails are usually > 1000 bytes)
        if (buffer.byteLength > 800) {
          return new NextResponse(buffer, {
            status: 200,
            headers: {
              'Content-Type': contentType,
              'Cache-Control':
                'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
            },
          });
        }
      }
    } catch {
      // Continue to next candidate
    }
  }

  // Return clean SVG placeholder if all upstream images fail
  return new NextResponse(FALLBACK_SVG, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
    },
  });
}
