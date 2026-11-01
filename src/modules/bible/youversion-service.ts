/**
 * Client service to interface with YouVersion API through our Next.js API route.
 */

export interface YouVersionPassage {
  id: string; // e.g. 'JHN.3.16'
  content: string;
  reference: string;
}

export interface YouVersionVotdResult {
  ok: boolean;
  day: number;
  passageId: string;
  versionId: string;
  reference: string;
  text: string;
  provider: string;
}

export interface YouVersionBibleMeta {
  id: number;
  abbreviation: string;
  title: string;
  localized_title: string;
  language_tag: string;
  youversion_deep_link: string;
}

/**
 * Fetches the official YouVersion Verse of the Day.
 */
export async function fetchYouVersionVotd(
  dayOfYear?: number,
  versionId: string = '113' // Default: NIV
): Promise<YouVersionVotdResult | null> {
  try {
    const url = new URL('/api/youversion', window.location.origin);
    url.searchParams.set('type', 'votd');
    url.searchParams.set('version', versionId);
    if (dayOfYear) url.searchParams.set('day', String(dayOfYear));

    const res = await fetch(url.toString());
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('Failed to fetch YouVersion VOTD:', err);
    return null;
  }
}

/**
 * Fetches a single passage or verse range in NIV, BSB, or any available YouVersion Bible.
 */
export async function fetchYouVersionPassage(
  passageId: string, // e.g. 'JHN.3.16' or 'PSA.23'
  versionId: string = '113' // Default: 113 (NIV)
): Promise<YouVersionPassage | null> {
  try {
    const url = new URL('/api/youversion', window.location.origin);
    url.searchParams.set('type', 'passage');
    url.searchParams.set('version', versionId);
    url.searchParams.set('passage', passageId);

    const res = await fetch(url.toString());
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('Failed to fetch YouVersion passage:', err);
    return null;
  }
}

/**
 * Fetches available Bibles on the user's YouVersion App Key.
 */
export async function fetchYouVersionBibles(): Promise<YouVersionBibleMeta[]> {
  try {
    const url = new URL('/api/youversion', window.location.origin);
    url.searchParams.set('type', 'bibles');

    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('Failed to fetch YouVersion Bibles:', err);
    return [];
  }
}
