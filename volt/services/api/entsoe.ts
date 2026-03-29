import { PricePoint } from '@/types/price';
import { ZONES } from '@/constants/zones';

const BASE_URL = 'https://web-api.transparency.entsoe.eu/api';

/**
 * Formats a Date to ENTSO-E required format: YYYYMMDDHH00
 */
function formatEntsoeDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  return `${y}${m}${d}${h}00`;
}

/**
 * Parses ENTSO-E XML response for day-ahead prices (A44 document type).
 * Returns an array of PricePoint objects.
 */
function parseA44Response(xml: string, zoneId: string): PricePoint[] {
  const points: PricePoint[] = [];

  // Extract all TimeSeries blocks
  const timeSeriesRegex = /<TimeSeries>([\s\S]*?)<\/TimeSeries>/g;
  let tsMatch: RegExpExecArray | null;

  while ((tsMatch = timeSeriesRegex.exec(xml)) !== null) {
    const tsContent = tsMatch[1];

    // Extract Period blocks within each TimeSeries
    const periodRegex = /<Period>([\s\S]*?)<\/Period>/g;
    let periodMatch: RegExpExecArray | null;

    while ((periodMatch = periodRegex.exec(tsContent)) !== null) {
      const periodContent = periodMatch[1];

      // Get the start time of the period
      const startMatch = periodContent.match(/<start>(.*?)<\/start>/);
      if (!startMatch) continue;

      const periodStart = new Date(startMatch[1]);

      // Get the resolution (usually PT60M for hourly)
      const resolutionMatch = periodContent.match(/<resolution>(.*?)<\/resolution>/);
      const resolution = resolutionMatch ? resolutionMatch[1] : 'PT60M';
      const intervalMinutes = resolution === 'PT60M' ? 60 : resolution === 'PT30M' ? 30 : 60;

      // Extract each Point
      const pointRegex = /<Point>\s*<position>(\d+)<\/position>\s*<price\.amount>([-\d.]+)<\/price\.amount>\s*<\/Point>/g;
      let pointMatch: RegExpExecArray | null;

      while ((pointMatch = pointRegex.exec(periodContent)) !== null) {
        const position = parseInt(pointMatch[1], 10);
        const price = parseFloat(pointMatch[2]);

        const timestamp = new Date(periodStart.getTime() + (position - 1) * intervalMinutes * 60 * 1000);

        points.push({
          timestamp,
          price: Math.round(price * 100) / 100,
          currency: 'EUR',
          zone: zoneId,
          source: 'entsoe',
        });
      }
    }
  }

  return points.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

/**
 * Fetches day-ahead prices from ENTSO-E for the given zone.
 * Fetches today and tomorrow in a single request.
 */
export async function fetchDayAheadPrices(
  zoneId: string,
  apiKey: string
): Promise<PricePoint[]> {
  const zone = ZONES[zoneId];
  if (!zone) throw new Error(`Unknown zone: ${zoneId}`);

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  const endOfTomorrow = new Date(startOfToday.getTime() + 2 * 24 * 60 * 60 * 1000);

  const periodStart = formatEntsoeDate(startOfToday);
  const periodEnd = formatEntsoeDate(endOfTomorrow);

  const params = new URLSearchParams({
    securityToken: apiKey,
    documentType: 'A44',
    in_Domain: zone.entsoeCode,
    out_Domain: zone.entsoeCode,
    periodStart,
    periodEnd,
  });

  const url = `${BASE_URL}?${params.toString()}`;

  const response = await fetch(url);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Invalid ENTSO-E API key');
    }
    if (response.status === 400) {
      // Might be that tomorrow's data isn't available yet
      throw new Error('No data available for requested period');
    }
    throw new Error(`ENTSO-E API error: ${response.status}`);
  }

  const xml = await response.text();
  return parseA44Response(xml, zoneId);
}

/**
 * Tests the ENTSO-E API connection with the given key.
 */
export async function testEntsoeConnection(apiKey: string): Promise<boolean> {
  try {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

    const params = new URLSearchParams({
      securityToken: apiKey,
      documentType: 'A44',
      in_Domain: '10YLT-1001A0008Q',
      out_Domain: '10YLT-1001A0008Q',
      periodStart: formatEntsoeDate(start),
      periodEnd: formatEntsoeDate(end),
    });

    const response = await fetch(`${BASE_URL}?${params.toString()}`);
    return response.ok;
  } catch {
    return false;
  }
}
