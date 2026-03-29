import React, { useMemo } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Link } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useAppStore } from '@/store/useAppStore';
import { ZONES } from '@/constants/zones';
import { COLORS, TIER_COLORS } from '@/constants/theme';
import { COPY } from '@/constants/copy';
import { usePriceData } from '@/hooks/usePriceData';
import {
  getCurrentPrice,
  getPriceTier,
  formatPrice,
  findBestWindows,
  getDailyAverage,
  getMinMaxPrices,
} from '@/services/priceUtils';
import { PriceChart } from '@/components/ui/PriceChart';
import { DemoBanner } from '@/components/ui/DemoBanner';

export default function TodayScreen() {
  const { primaryZone, priceUnit, currency, tierThresholds, isDemoMode } =
    useAppStore();
  const zone = ZONES[primaryZone];
  const { todayPrices, tomorrowPrices, renewablePercent, isLoading } =
    usePriceData(primaryZone);

  const currentPrice = useMemo(
    () => getCurrentPrice(todayPrices),
    [todayPrices]
  );

  const tier = currentPrice
    ? getPriceTier(currentPrice.price, tierThresholds)
    : 'average';

  const tierColor = TIER_COLORS[tier];

  const bestWindows = useMemo(
    () => findBestWindows(todayPrices),
    [todayPrices]
  );

  const todayAvg = useMemo(() => getDailyAverage(todayPrices), [todayPrices]);
  const tomorrowAvg = tomorrowPrices
    ? getDailyAverage(tomorrowPrices)
    : null;
  const tomorrowMinMax = tomorrowPrices
    ? getMinMaxPrices(tomorrowPrices)
    : null;

  return (
    <View className="flex-1 bg-volt-bg">
      {isDemoMode && <DemoBanner />}

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-14 pb-3">
        <Pressable className="flex-row items-center">
          <Text className="text-2xl mr-2">{zone?.flag}</Text>
          <Text
            style={{ fontFamily: 'DMSans_500Medium', color: COLORS.textSecondary }}
            className="text-sm"
          >
            {zone?.name}
          </Text>
          <FontAwesome
            name="chevron-down"
            size={10}
            color={COLORS.textMuted}
            style={{ marginLeft: 6 }}
          />
        </Pressable>

        <Text
          style={{ fontFamily: 'IBMPlexMono_700Bold', color: COLORS.amber }}
          className="text-lg"
        >
          {COPY.app.name}
        </Text>

        <Link href="/settings" asChild>
          <Pressable>
            <FontAwesome name="cog" size={22} color={COLORS.textSecondary} />
          </Pressable>
        </Link>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View
          className="mx-4 rounded-2xl p-6 mb-4"
          style={{ backgroundColor: tierColor + '18' }}
        >
          {isLoading ? (
            <View className="items-center py-8">
              <Text
                style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textMuted }}
              >
                Loading prices...
              </Text>
            </View>
          ) : currentPrice ? (
            <>
              <Text
                style={{
                  fontFamily: 'IBMPlexMono_700Bold',
                  color: COLORS.textPrimary,
                  fontSize: 48,
                  lineHeight: 56,
                }}
                className="text-center"
              >
                {currentPrice.price.toFixed(2)}
              </Text>
              <Text
                style={{
                  fontFamily: 'IBMPlexMono_400Regular',
                  color: COLORS.textSecondary,
                }}
                className="text-center text-sm mt-1"
              >
                {formatPrice(currentPrice.price, priceUnit, currency)}
              </Text>

              <View
                className="self-center mt-3 px-3 py-1 rounded-full"
                style={{ backgroundColor: tierColor + '30' }}
              >
                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: tierColor,
                  }}
                  className="text-xs"
                >
                  {COPY.tiers[tier]}
                </Text>
              </View>

              {renewablePercent !== null && (
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: COLORS.tealLight,
                  }}
                  className="text-center text-xs mt-3"
                >
                  ⚡ {renewablePercent}% {COPY.today.renewableNow}
                </Text>
              )}
            </>
          ) : (
            <Text
              style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textMuted }}
              className="text-center py-8"
            >
              No price data available
            </Text>
          )}
        </View>

        {/* 24-Hour Chart */}
        <View className="mx-4 mb-4">
          <PriceChart
            prices={todayPrices}
            tierThresholds={tierThresholds}
          />
        </View>

        {/* Best Windows */}
        {bestWindows.length > 0 && (
          <View className="mx-4 mb-4 bg-volt-surface rounded-2xl p-4">
            <Text
              style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textPrimary }}
              className="text-sm mb-3"
            >
              {COPY.today.bestWindows}
            </Text>
            {bestWindows.map((w, i) => (
              <View
                key={i}
                className="flex-row items-center justify-between py-2"
                style={{
                  borderBottomWidth: i < bestWindows.length - 1 ? 1 : 0,
                  borderBottomColor: COLORS.border,
                }}
              >
                <View className="flex-row items-center">
                  <View
                    className="w-2 h-2 rounded-full mr-3"
                    style={{ backgroundColor: COLORS.blue }}
                  />
                  <Text
                    style={{
                      fontFamily: 'IBMPlexMono_400Regular',
                      color: COLORS.textPrimary,
                    }}
                    className="text-sm"
                  >
                    {String(w.startHour).padStart(2, '0')}:00–
                    {String(w.endHour).padStart(2, '0')}:00
                  </Text>
                </View>
                <View className="items-end">
                  <Text
                    style={{
                      fontFamily: 'IBMPlexMono_500Medium',
                      color: COLORS.blueLight,
                    }}
                    className="text-sm"
                  >
                    avg {w.averagePrice.toFixed(0)}€
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: COLORS.textMuted,
                    }}
                    className="text-xs"
                  >
                    {w.label}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Tomorrow Preview */}
        <View className="mx-4 mb-4 bg-volt-surface rounded-2xl p-4">
          <Text
            style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textPrimary }}
            className="text-sm mb-3"
          >
            {COPY.today.tomorrowPreview}
          </Text>
          {tomorrowPrices ? (
            <>
              <View className="flex-row justify-between mb-2">
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: COLORS.textSecondary,
                  }}
                  className="text-xs"
                >
                  {tomorrowAvg !== null && tomorrowAvg < todayAvg
                    ? COPY.today.tomorrowCheaper
                    : COPY.today.tomorrowExpensive}
                </Text>
              </View>
              <View className="flex-row justify-between">
                {tomorrowMinMax?.min && (
                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: COLORS.textMuted,
                      }}
                      className="text-xs"
                    >
                      Min
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'IBMPlexMono_500Medium',
                        color: COLORS.blueLight,
                      }}
                      className="text-sm"
                    >
                      {tomorrowMinMax.min.price.toFixed(0)} €/MWh
                    </Text>
                  </View>
                )}
                {tomorrowMinMax?.max && (
                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: COLORS.textMuted,
                      }}
                      className="text-xs"
                    >
                      Max
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'IBMPlexMono_500Medium',
                        color: COLORS.amberLight,
                      }}
                      className="text-sm"
                    >
                      {tomorrowMinMax.max.price.toFixed(0)} €/MWh
                    </Text>
                  </View>
                )}
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: COLORS.textMuted,
                    }}
                    className="text-xs"
                  >
                    Avg
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'IBMPlexMono_500Medium',
                      color: COLORS.textPrimary,
                    }}
                    className="text-sm"
                  >
                    {tomorrowAvg?.toFixed(0)} €/MWh
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: COLORS.textMuted,
              }}
              className="text-xs"
            >
              {COPY.today.tomorrowNotAvailable}
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
