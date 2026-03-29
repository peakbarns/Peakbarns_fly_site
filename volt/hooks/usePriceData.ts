import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { fetchDayAheadPrices } from '@/services/api/entsoe';
import { generateMockTodayAndTomorrow } from '@/services/api/mockData';
import type { PricePoint } from '@/types/price';

interface PriceData {
  todayPrices: PricePoint[];
  tomorrowPrices: PricePoint[] | null;
  renewablePercent: number | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Hook that fetches price data for a zone, falling back to mock data in demo mode.
 */
export function usePriceData(zoneId: string): PriceData {
  const isDemoMode = useAppStore((s) => s.isDemoMode);

  const query = useQuery({
    queryKey: ['prices', zoneId, isDemoMode],
    queryFn: async (): Promise<{
      today: PricePoint[];
      tomorrow: PricePoint[] | null;
    }> => {
      if (isDemoMode) {
        return generateMockTodayAndTomorrow(zoneId);
      }

      // In real mode, we'd retrieve the API key from SecureStore
      // For now, fall back to mock data if no key is available
      try {
        // TODO: Get API key from SecureStore in Phase 2
        const apiKey = '';
        if (!apiKey) {
          return generateMockTodayAndTomorrow(zoneId);
        }

        const allPrices = await fetchDayAheadPrices(zoneId, apiKey);

        const now = new Date();
        const todayStart = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
        );
        const tomorrowStart = new Date(
          todayStart.getTime() + 24 * 60 * 60 * 1000
        );
        const dayAfterTomorrow = new Date(
          tomorrowStart.getTime() + 24 * 60 * 60 * 1000
        );

        const today = allPrices.filter(
          (p) =>
            p.timestamp.getTime() >= todayStart.getTime() &&
            p.timestamp.getTime() < tomorrowStart.getTime()
        );

        const tomorrow = allPrices.filter(
          (p) =>
            p.timestamp.getTime() >= tomorrowStart.getTime() &&
            p.timestamp.getTime() < dayAfterTomorrow.getTime()
        );

        return {
          today,
          tomorrow: tomorrow.length > 0 ? tomorrow : null,
        };
      } catch {
        // Fall back to mock data on API failure
        return generateMockTodayAndTomorrow(zoneId);
      }
    },
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000, // Refetch every 15 minutes
  });

  // Mock renewable percentage for now
  const renewablePercent = isDemoMode ? Math.round(35 + Math.random() * 40) : null;

  return {
    todayPrices: query.data?.today ?? [],
    tomorrowPrices: query.data?.tomorrow ?? null,
    renewablePercent,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
