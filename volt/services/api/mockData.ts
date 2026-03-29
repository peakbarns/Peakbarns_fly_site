import { PricePoint } from '@/types/price';

/**
 * Generates realistic-looking mock price data for demo mode.
 * Produces a 24-hour price curve with typical patterns:
 * - Low prices overnight (00:00-06:00)
 * - Morning peak (07:00-09:00)
 * - Moderate midday (10:00-15:00)
 * - Evening peak (17:00-20:00)
 * - Declining evening (21:00-23:00)
 */
export function generateMockPrices(zoneId: string, date: Date): PricePoint[] {
  const baseDate = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );

  // Typical hourly price shape (EUR/MWh)
  const hourlyShape = [
    28, 25, 22, 20, 19, 21, 30, 65, 82, 75,
    60, 55, 48, 45, 42, 50, 58, 95, 110, 88,
    65, 52, 40, 32,
  ];

  // Add some randomness
  const jitter = () => (Math.random() - 0.5) * 20;

  return hourlyShape.map((basePrice, hour) => {
    const price = Math.round((basePrice + jitter()) * 100) / 100;
    return {
      timestamp: new Date(baseDate.getTime() + hour * 60 * 60 * 1000),
      price,
      currency: 'EUR',
      zone: zoneId,
      source: 'entsoe' as const,
      renewablePercent: Math.round(35 + Math.random() * 40),
      carbonIntensity: Math.round(100 + Math.random() * 200),
    };
  });
}

/**
 * Generates mock prices for today and tomorrow.
 */
export function generateMockTodayAndTomorrow(zoneId: string): {
  today: PricePoint[];
  tomorrow: PricePoint[] | null;
} {
  const now = new Date();
  const today = generateMockPrices(zoneId, now);

  // Simulate tomorrow's data being available after 13:00 CET
  const cetHour = now.getUTCHours() + 1; // Rough CET approximation
  const tomorrowAvailable = cetHour >= 13;

  let tomorrow: PricePoint[] | null = null;
  if (tomorrowAvailable) {
    const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    tomorrow = generateMockPrices(zoneId, tomorrowDate);
  }

  return { today, tomorrow };
}

/**
 * Generates mock historical price data for a given number of days.
 */
export function generateMockHistoricalPrices(
  zoneId: string,
  days: number
): PricePoint[] {
  const points: PricePoint[] = [];
  const now = new Date();

  for (let d = days; d >= 0; d--) {
    const date = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    points.push(...generateMockPrices(zoneId, date));
  }

  return points;
}
