export interface PricePoint {
  timestamp: Date;
  /** Price in EUR/MWh */
  price: number;
  /** Original currency code */
  currency: string;
  /** Internal zone code */
  zone: string;
  /** Data source identifier */
  source: 'entsoe' | 'electricitymaps' | 'octopus';
  /** Carbon intensity in gCO2eq/kWh */
  carbonIntensity?: number;
  /** Renewable percentage (0-100) */
  renewablePercent?: number;
}

export type PriceTier = 'negative' | 'cheap' | 'average' | 'expensive' | 'very-expensive';

export interface PriceTierThresholds {
  cheap: number;
  average: number;
  expensive: number;
}

export interface BestWindow {
  startHour: number;
  endHour: number;
  averagePrice: number;
  label: string;
}

export interface ZoneInfo {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  flag: string;
  entsoeCode: string;
  electricityMapsCode: string;
  timezone: string;
  currency: string;
}

export interface AlertRule {
  id: string;
  zone: string;
  condition: 'below' | 'above';
  threshold: number;
  active: boolean;
  createdAt: Date;
  lastTriggeredAt?: Date;
}

export interface Appliance {
  id: string;
  name: string;
  powerKw: number;
  durationHours: number;
  isPreset: boolean;
}
