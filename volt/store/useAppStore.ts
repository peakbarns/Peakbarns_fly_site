import { create } from 'zustand';
import { DEFAULT_ZONE } from '@/constants/zones';
import { DEFAULT_TIER_THRESHOLDS } from '@/constants/theme';
import type { AlertRule, Appliance, PriceTierThresholds } from '@/types/price';

interface AppState {
  // Onboarding
  hasOnboarded: boolean;
  isDemoMode: boolean;
  setHasOnboarded: (value: boolean) => void;
  setIsDemoMode: (value: boolean) => void;

  // Zone
  primaryZone: string;
  savedZones: string[];
  setPrimaryZone: (zone: string) => void;
  addSavedZone: (zone: string) => void;
  removeSavedZone: (zone: string) => void;
  reorderSavedZones: (zones: string[]) => void;

  // Display
  currency: string;
  priceUnit: 'MWh' | 'kWh';
  tierThresholds: PriceTierThresholds;
  showCarbonOverlay: boolean;
  showRenewableOverlay: boolean;
  setCurrency: (currency: string) => void;
  setPriceUnit: (unit: 'MWh' | 'kWh') => void;
  setTierThresholds: (thresholds: PriceTierThresholds) => void;
  setShowCarbonOverlay: (show: boolean) => void;
  setShowRenewableOverlay: (show: boolean) => void;

  // Notifications
  notificationsEnabled: boolean;
  morningBriefing: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  setMorningBriefing: (enabled: boolean) => void;

  // Alerts
  alerts: AlertRule[];
  addAlert: (alert: AlertRule) => void;
  removeAlert: (id: string) => void;
  toggleAlert: (id: string) => void;
  updateAlertTriggered: (id: string, timestamp: Date) => void;

  // Custom Appliances
  customAppliances: Appliance[];
  addCustomAppliance: (appliance: Appliance) => void;
  removeCustomAppliance: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  hasOnboarded: false,
  isDemoMode: true,
  setHasOnboarded: (value) => set({ hasOnboarded: value }),
  setIsDemoMode: (value) => set({ isDemoMode: value }),

  primaryZone: DEFAULT_ZONE,
  savedZones: [DEFAULT_ZONE],
  setPrimaryZone: (zone) => set({ primaryZone: zone }),
  addSavedZone: (zone) =>
    set((state) => ({
      savedZones: state.savedZones.includes(zone)
        ? state.savedZones
        : [...state.savedZones, zone].slice(0, 8),
    })),
  removeSavedZone: (zone) =>
    set((state) => ({
      savedZones: state.savedZones.filter((z) => z !== zone),
    })),
  reorderSavedZones: (zones) => set({ savedZones: zones }),

  currency: 'EUR',
  priceUnit: 'MWh',
  tierThresholds: { ...DEFAULT_TIER_THRESHOLDS },
  showCarbonOverlay: true,
  showRenewableOverlay: true,
  setCurrency: (currency) => set({ currency }),
  setPriceUnit: (unit) => set({ priceUnit: unit }),
  setTierThresholds: (thresholds) => set({ tierThresholds: thresholds }),
  setShowCarbonOverlay: (show) => set({ showCarbonOverlay: show }),
  setShowRenewableOverlay: (show) => set({ showRenewableOverlay: show }),

  notificationsEnabled: false,
  morningBriefing: false,
  setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
  setMorningBriefing: (enabled) => set({ morningBriefing: enabled }),

  alerts: [],
  addAlert: (alert) =>
    set((state) => ({ alerts: [...state.alerts, alert] })),
  removeAlert: (id) =>
    set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) })),
  toggleAlert: (id) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id ? { ...a, active: !a.active } : a
      ),
    })),
  updateAlertTriggered: (id, timestamp) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id ? { ...a, lastTriggeredAt: timestamp } : a
      ),
    })),

  customAppliances: [],
  addCustomAppliance: (appliance) =>
    set((state) => ({
      customAppliances: [...state.customAppliances, appliance],
    })),
  removeCustomAppliance: (id) =>
    set((state) => ({
      customAppliances: state.customAppliances.filter((a) => a.id !== id),
    })),
}));
