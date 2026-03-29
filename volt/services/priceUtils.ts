import type { PricePoint, PriceTier, PriceTierThresholds, BestWindow } from '@/types/price';
import { DEFAULT_TIER_THRESHOLDS } from '@/constants/theme';

/**
 * Determines the price tier for a given price (EUR/MWh).
 */
export function getPriceTier(
  price: number,
  thresholds: PriceTierThresholds = DEFAULT_TIER_THRESHOLDS
): PriceTier {
  if (price < 0) return 'negative';
  if (price < thresholds.cheap) return 'cheap';
  if (price < thresholds.average) return 'average';
  if (price < thresholds.expensive) return 'expensive';
  return 'very-expensive';
}

/**
 * Converts EUR/MWh to the display unit.
 */
export function convertPrice(
  priceEurMwh: number,
  unit: 'MWh' | 'kWh'
): number {
  if (unit === 'kWh') {
    return Math.round((priceEurMwh / 10) * 100) / 100;
  }
  return Math.round(priceEurMwh * 100) / 100;
}

/**
 * Formats a price for display with appropriate precision.
 */
export function formatPrice(
  price: number,
  unit: 'MWh' | 'kWh',
  currency: string = 'EUR'
): string {
  const converted = convertPrice(price, unit);
  const decimals = unit === 'kWh' ? 2 : 2;
  const formatted = converted.toFixed(decimals);

  const symbols: Record<string, string> = {
    EUR: '\u20AC',
    GBP: '\u00A3',
    SEK: 'kr',
    NOK: 'kr',
    PLN: 'z\u0142',
  };

  const symbol = symbols[currency] ?? currency;
  return `${formatted} ${symbol}/${unit}`;
}

/**
 * Gets the current hour's price from an array of price points.
 */
export function getCurrentPrice(prices: PricePoint[]): PricePoint | null {
  const now = new Date();
  const currentHourStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours())
  );

  return (
    prices.find(
      (p) => p.timestamp.getTime() === currentHourStart.getTime()
    ) ?? null
  );
}

/**
 * Finds the best (cheapest) consecutive windows of a given duration.
 */
export function findBestWindows(
  prices: PricePoint[],
  windowHours: number = 2,
  count: number = 3
): BestWindow[] {
  if (prices.length < windowHours) return [];

  const labels = ['Best for laundry', 'Best for EV charging', 'Best for dishwasher'];
  const windows: BestWindow[] = [];

  for (let i = 0; i <= prices.length - windowHours; i++) {
    const windowPrices = prices.slice(i, i + windowHours);
    const avg =
      windowPrices.reduce((sum, p) => sum + p.price, 0) / windowHours;

    windows.push({
      startHour: windowPrices[0].timestamp.getUTCHours(),
      endHour: (windowPrices[windowHours - 1].timestamp.getUTCHours() + 1) % 24,
      averagePrice: Math.round(avg * 100) / 100,
      label: '',
    });
  }

  // Sort by average price and take the cheapest non-overlapping ones
  windows.sort((a, b) => a.averagePrice - b.averagePrice);

  const result: BestWindow[] = [];
  const usedHours = new Set<number>();

  for (const w of windows) {
    if (result.length >= count) break;

    // Check for overlap
    const hours: number[] = [];
    for (let h = w.startHour; h !== w.endHour; h = (h + 1) % 24) {
      hours.push(h);
    }

    if (hours.some((h) => usedHours.has(h))) continue;

    hours.forEach((h) => usedHours.add(h));
    result.push({
      ...w,
      label: labels[result.length] ?? '',
    });
  }

  // Sort result by start hour for display
  return result.sort((a, b) => a.startHour - b.startHour);
}

/**
 * Calculates daily average price.
 */
export function getDailyAverage(prices: PricePoint[]): number {
  if (prices.length === 0) return 0;
  const sum = prices.reduce((s, p) => s + p.price, 0);
  return Math.round((sum / prices.length) * 100) / 100;
}

/**
 * Gets min and max prices from an array.
 */
export function getMinMaxPrices(prices: PricePoint[]): {
  min: PricePoint | null;
  max: PricePoint | null;
} {
  if (prices.length === 0) return { min: null, max: null };

  let min = prices[0];
  let max = prices[0];

  for (const p of prices) {
    if (p.price < min.price) min = p;
    if (p.price > max.price) max = p;
  }

  return { min, max };
}
