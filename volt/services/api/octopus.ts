import { PricePoint } from '@/types/price';

const BASE_URL = 'https://api.octopus.energy/v1';
const PRODUCT_CODE = 'AGILE-FLEX-22-11-25';

export const UK_DNO_REGIONS: Record<string, string> = {
  A: 'Eastern England',
  B: 'East Midlands',
  C: 'London',
  D: 'Merseyside & North Wales',
  E: 'West Midlands',
  F: 'North East England',
  G: 'North West England',
  H: 'Southern England',
  J: 'South East England',
  K: 'South Wales',
  L: 'South West England',
  M: 'Yorkshire',
  N: 'South Scotland',
  P: 'North Scotland',
};

/**
 * Fetches Octopus Agile tariff rates for a given UK region.
 * Returns data in pence/kWh but normalises to EUR/MWh for our PricePoint format.
 * Note: The caller should apply appropriate GBP->EUR conversion if needed.
 */
export async function fetchAgileRates(
  region: string = 'C'
): Promise<PricePoint[]> {
  const tariffCode = `E-1R-${PRODUCT_CODE}-${region}`;
  const url = `${BASE_URL}/products/${PRODUCT_CODE}/electricity-tariffs/${tariffCode}/standard-unit-rates/`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Octopus API error: ${response.status}`);
  }

  const data = await response.json();

  if (!data.results || !Array.isArray(data.results)) {
    return [];
  }

  return data.results.map(
    (result: { valid_from: string; value_inc_vat: number }) => {
      // Octopus gives pence/kWh inc VAT. Convert to EUR/MWh:
      // pence/kWh * 10 = GBP/MWh (approximately, we store the raw GBP/MWh)
      const priceGbpMwh = result.value_inc_vat * 10;
      return {
        timestamp: new Date(result.valid_from),
        price: Math.round(priceGbpMwh * 100) / 100,
        currency: 'GBP',
        zone: 'GB',
        source: 'octopus' as const,
      };
    }
  );
}
