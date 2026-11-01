import { NextResponse } from 'next/server';

const YOUVERSION_API_BASE = 'https://api.youversion.com/v1';

// Server-side in-memory cache to stay well within rate limits
const cache = new Map<string, { data: unknown; expiresAt: number }>();

function getCached<T>(key: string): T | null {
  const item = cache.get(key);
  if (item && item.expiresAt > Date.now()) {
    return item.data as T;
  }
  return null;
}

function setCached(key: string, data: unknown, ttlMs: number = 3600000) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export async function GET(req: Request) {
  const appKey =
    process.env.YOUVERSION_APP_KEY ||
    'Ld1ooMCnqu1JXZg0kBAc3Ijcs2yErAI1AGDb6A9kAHxAulzE';

  if (!appKey) {
    return NextResponse.json(
      { error: 'YOUVERSION_APP_KEY is not configured' },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'votd';
  const versionId = searchParams.get('version') || '113'; // Default to 113 (NIV)
  const passageId = searchParams.get('passage');
  const book = searchParams.get('book');
  const chapter = searchParams.get('chapter');
  const day = searchParams.get('day');

  try {
    // 1. LIST BIBLES
    if (type === 'bibles') {
      const cacheKey = `bibles-${searchParams.get('language') || 'en'}`;
      const cached = getCached(cacheKey);
      if (cached) return NextResponse.json(cached);

      const res = await fetch(
        `${YOUVERSION_API_BASE}/bibles?language_ranges[]=en`,
        {
          headers: {
            'X-YVP-App-Key': appKey,
          },
        }
      );

      if (!res.ok) {
        return NextResponse.json(
          { error: `YouVersion API error: ${res.statusText}` },
          { status: res.status }
        );
      }

      const json = await res.json();
      setCached(cacheKey, json, 86400000); // Cache for 24h
      return NextResponse.json(json);
    }

    // 2. VERSE OF THE DAY
    if (type === 'votd') {
      const today = new Date();
      const currentDayOfYear =
        day ||
        Math.floor(
          (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) /
            86400000
        );

      const cacheKey = `votd-${currentDayOfYear}-${versionId}`;
      const cached = getCached(cacheKey);
      if (cached) return NextResponse.json(cached);

      // Fetch VOTD Schedule
      const schedRes = await fetch(
        `${YOUVERSION_API_BASE}/verse_of_the_days`,
        {
          headers: { 'X-YVP-App-Key': appKey },
        }
      );

      let targetPassageId = 'JHN.3.16';
      if (schedRes.ok) {
        const schedJson = await schedRes.json();
        const found = schedJson.data?.find(
          (d: any) => d.day === Number(currentDayOfYear)
        );
        if (found?.passage_id) {
          targetPassageId = found.passage_id;
        }
      }

      // Fetch passage text
      const passageRes = await fetch(
        `${YOUVERSION_API_BASE}/bibles/${versionId}/passages/${targetPassageId}`,
        {
          headers: { 'X-YVP-App-Key': appKey },
        }
      );

      let passageData = {
        id: targetPassageId,
        content:
          'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.',
        reference: 'John 3:16',
      };

      if (passageRes.ok) {
        passageData = await passageRes.json();
      }

      const result = {
        ok: true,
        day: Number(currentDayOfYear),
        passageId: targetPassageId,
        versionId,
        reference: passageData.reference,
        text: passageData.content,
        provider: 'YouVersion Developer Platform',
      };

      setCached(cacheKey, result, 43200000); // Cache 12h
      return NextResponse.json(result);
    }

    // 3. SINGLE PASSAGE LOOKUP
    if (type === 'passage' && passageId) {
      const cacheKey = `passage-${versionId}-${passageId}`;
      const cached = getCached(cacheKey);
      if (cached) return NextResponse.json(cached);

      const res = await fetch(
        `${YOUVERSION_API_BASE}/bibles/${versionId}/passages/${passageId}`,
        {
          headers: { 'X-YVP-App-Key': appKey },
        }
      );

      if (!res.ok) {
        return NextResponse.json(
          { error: `Passage not found or unauthorized (${res.status})` },
          { status: res.status }
        );
      }

      const json = await res.json();
      setCached(cacheKey, json, 604800000); // Cache 7 days
      return NextResponse.json(json);
    }

    // 4. WHOLE CHAPTER LOOKUP
    if (type === 'chapter' && book && chapter) {
      const cacheKey = `chapter-${versionId}-${book}-${chapter}`;
      const cached = getCached(cacheKey);
      if (cached) return NextResponse.json(cached);

      // Fetch whole chapter passage string
      const wholePassageId = `${book}.${chapter}`;
      const res = await fetch(
        `${YOUVERSION_API_BASE}/bibles/${versionId}/passages/${wholePassageId}`,
        {
          headers: { 'X-YVP-App-Key': appKey },
        }
      );

      if (!res.ok) {
        return NextResponse.json(
          { error: `Chapter not found (${res.status})` },
          { status: res.status }
        );
      }

      const json = await res.json();
      setCached(cacheKey, json, 604800000);
      return NextResponse.json(json);
    }

    return NextResponse.json(
      { error: 'Invalid request parameters' },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to communicate with YouVersion API' },
      { status: 500 }
    );
  }
}
