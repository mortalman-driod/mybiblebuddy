/**
 * Parses duration strings like "2:01:21", "45:10", "3:45", or "120s" into total seconds.
 */
export function parseDurationText(str?: string | null): number {
  if (!str) return 0;
  const cleaned = str.trim().replace(/^PT/i, '');
  
  // Format: "HH:MM:SS" or "MM:SS"
  if (cleaned.includes(':')) {
    const parts = cleaned.split(':').map((p) => parseInt(p, 10));
    if (parts.some((n) => isNaN(n))) return 0;
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    if (parts.length === 1) {
      return parts[0];
    }
  }

  // Format: "2h 1m 21s"
  let total = 0;
  const hoursMatch = cleaned.match(/(\d+)\s*h(?:ours?)?/i);
  const minsMatch = cleaned.match(/(\d+)\s*m(?:in(?:utes?)?)?/i);
  const secsMatch = cleaned.match(/(\d+)\s*s(?:ec(?:onds?)?)?/i);
  
  if (hoursMatch) total += parseInt(hoursMatch[1], 10) * 3600;
  if (minsMatch) total += parseInt(minsMatch[1], 10) * 60;
  if (secsMatch) total += parseInt(secsMatch[1], 10);

  if (total > 0) return total;

  const num = parseFloat(cleaned);
  return !isNaN(num) && num > 0 ? num : 0;
}

/**
 * Formats seconds into a human-readable string:
 * - "H:MM:SS" if duration >= 1 hour or forceHours is true
 * - "M:SS" if duration < 1 hour
 */
export function formatSecondsToDisplay(seconds: number, forceHours = false): string {
  if (isNaN(seconds) || seconds < 0) return forceHours ? '0:00:00' : '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (h > 0 || forceHours) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}
