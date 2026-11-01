import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() || '';

  if (!q) {
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }

  try {
    const encoded = encodeURIComponent(q);
    const targetUrl = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encoded}`;

    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json({ suggestions: [] }, { status: 200 });
    }

    const data = await res.json();
    // format is [query, [suggestion1, suggestion2, ...], ...]
    const suggestions: string[] = Array.isArray(data[1])
      ? data[1].map((s: unknown) => String(s)).filter(Boolean)
      : [];

    return NextResponse.json({ suggestions }, { status: 200 });
  } catch (error) {
    console.error('YouTube suggestions route error:', error);
    return NextResponse.json({ suggestions: [] }, { status: 200 });
  }
}
