import React from 'react';
import { View, Text } from 'react-native';
import { COLORS, TIER_COLORS } from '@/constants/theme';
import { getPriceTier } from '@/services/priceUtils';
import type { PricePoint, PriceTierThresholds } from '@/types/price';

interface PriceChartProps {
  prices: PricePoint[];
  tierThresholds: PriceTierThresholds;
}

/**
 * Simple bar chart showing 24-hour prices.
 * Uses basic View-based bars for Phase 1.
 * Will be replaced with Victory Native XL in Phase 2.
 */
export function PriceChart({ prices, tierThresholds }: PriceChartProps) {
  if (prices.length === 0) {
    return (
      <View className="bg-volt-surface rounded-2xl p-4 items-center justify-center" style={{ height: 200 }}>
        <Text
          style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textMuted }}
          className="text-sm"
        >
          No price data to display
        </Text>
      </View>
    );
  }

  const maxPrice = Math.max(...prices.map((p) => Math.abs(p.price)), 1);
  const currentHour = new Date().getUTCHours();

  return (
    <View className="bg-volt-surface rounded-2xl p-4">
      <Text
        style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textPrimary }}
        className="text-sm mb-3"
      >
        24-Hour Prices
      </Text>

      <View className="flex-row items-end" style={{ height: 140 }}>
        {prices.slice(0, 24).map((point, i) => {
          const hour = point.timestamp.getUTCHours();
          const tier = getPriceTier(point.price, tierThresholds);
          const color = TIER_COLORS[tier];
          const heightPercent = Math.max((Math.abs(point.price) / maxPrice) * 100, 4);
          const isCurrent = hour === currentHour;

          return (
            <View key={i} className="flex-1 items-center justify-end mx-px">
              <View
                style={{
                  height: `${heightPercent}%`,
                  backgroundColor: color,
                  opacity: isCurrent ? 1 : 0.7,
                  borderRadius: 2,
                  width: '100%',
                  minHeight: 4,
                  borderWidth: isCurrent ? 1 : 0,
                  borderColor: COLORS.textPrimary,
                }}
              />
            </View>
          );
        })}
      </View>

      {/* Hour labels */}
      <View className="flex-row mt-1">
        {prices.slice(0, 24).map((point, i) => {
          const hour = point.timestamp.getUTCHours();
          if (hour % 6 !== 0) return <View key={i} className="flex-1" />;
          return (
            <View key={i} className="flex-1 items-center">
              <Text
                style={{
                  fontFamily: 'IBMPlexMono_400Regular',
                  color: COLORS.textMuted,
                  fontSize: 8,
                }}
              >
                {String(hour).padStart(2, '0')}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
