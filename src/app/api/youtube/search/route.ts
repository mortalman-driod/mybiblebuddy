import { NextRequest, NextResponse } from 'next/server';

export interface YouTubeSearchResult {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || 'peaceful christian soaking worship instrumental';

  try {
    const encodedQuery = encodeURIComponent(q);
    const targetUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;

    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      next: { revalidate: 1800 },
    });

    if (!res.ok) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const html = await res.text();
    const match = html.match(/ytInitialData\s*=\s*({.+?});<\/script>/);

    if (!match) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const json = JSON.parse(match[1]);
    const contents =
      json.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];

    const results: YouTubeSearchResult[] = [];

    for (const item of contents) {
      const v = item.videoRenderer;
      if (!v || !v.videoId) continue;

      const title =
        v.title?.runs?.map((r: { text: string }) => r.text).join('') ||
        v.title?.simpleText ||
        'Christian Meditation Stream';
      const channel =
        v.ownerText?.runs?.map((r: { text: string }) => r.text).join('') ||
        'Worship Sanctuary';
      const duration = v.lengthText?.simpleText || 'Soaking Track';

      // Serve thumbnail via same-origin cached proxy to prevent client-side adblocking or flickering
      const thumbnail = `/api/youtube/thumbnail?id=${v.videoId}`;

      results.push({
        id: v.videoId,
        title,
        channel,
        duration,
        thumbnail,
      });

      if (results.length >= 24) break;
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error('YouTube search route error:', error);
    return NextResponse.json({ results: [] }, { status: 200 });
  }
}
