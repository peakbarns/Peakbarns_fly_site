import { ZONES } from '@/constants/zones';

const BASE_URL = 'https://api.electricitymap.org/v3';

export interface CarbonIntensityData {
  carbonIntensity: number;
  fossilFuelPercentage: number;
  renewablePercentage: number;
  updatedAt: Date;
}

/**
 * Fetches current carbon intensity for a zone from Electricity Maps.
 */
export async function fetchCarbonIntensity(
  zoneId: string,
  apiKey: string
): Promise<CarbonIntensityData> {
  const zone = ZONES[zoneId];
  if (!zone) throw new Error(`Unknown zone: ${zoneId}`);

  const response = await fetch(
    `${BASE_URL}/carbon-intensity/latest?zone=${zone.electricityMapsCode}`,
    {
      headers: {
        'auth-token': apiKey,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Electricity Maps API error: ${response.status}`);
  }

  const data = await response.json();

  return {
    carbonIntensity: data.carbonIntensity,
    fossilFuelPercentage: data.fossilFuelPercentage ?? 0,
    renewablePercentage: 100 - (data.fossilFuelPercentage ?? 0),
    updatedAt: new Date(data.datetime),
  };
}

/**
 * Fetches power breakdown (renewable percentage) for a zone.
 */
export async function fetchPowerBreakdown(
  zoneId: string,
  apiKey: string
): Promise<{ renewablePercent: number; breakdown: Record<string, number> }> {
  const zone = ZONES[zoneId];
  if (!zone) throw new Error(`Unknown zone: ${zoneId}`);

  const response = await fetch(
    `${BASE_URL}/power-breakdown/latest?zone=${zone.electricityMapsCode}`,
    {
      headers: {
        'auth-token': apiKey,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Electricity Maps API error: ${response.status}`);
  }

  const data = await response.json();

  return {
    renewablePercent: data.renewablePercentage ?? 0,
    breakdown: data.powerConsumptionBreakdown ?? {},
  };
}

/**
 * Tests the Electricity Maps API connection.
 */
export async function testElectricityMapsConnection(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch(
      `${BASE_URL}/carbon-intensity/latest?zone=LT`,
      {
        headers: {
          'auth-token': apiKey,
        },
      }
    );
    return response.ok;
  } catch {
    return false;
  }
}
