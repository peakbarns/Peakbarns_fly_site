import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { COLORS } from '@/constants/theme';
import { COPY } from '@/constants/copy';

export default function SettingsScreen() {
  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: COLORS.bg }}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      {/* Zone Management */}
      <View className="px-4 pt-4">
        <Text
          style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textMuted }}
          className="text-xs uppercase mb-2"
        >
          {COPY.settings.zoneManagement}
        </Text>
        <View className="bg-volt-surface rounded-xl p-4 mb-4">
          <Text
            style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textSecondary }}
            className="text-sm"
          >
            Zone selector and API key configuration.{'\n'}Full implementation in Phase 2.
          </Text>
        </View>
      </View>

      {/* Display Preferences */}
      <View className="px-4">
        <Text
          style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textMuted }}
          className="text-xs uppercase mb-2"
        >
          {COPY.settings.display}
        </Text>
        <View className="bg-volt-surface rounded-xl p-4 mb-4">
          <Text
            style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textSecondary }}
            className="text-sm"
          >
            Currency, price unit, and tier threshold settings.{'\n'}Full implementation in Phase 2.
          </Text>
        </View>
      </View>

      {/* About */}
      <View className="px-4">
        <Text
          style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textMuted }}
          className="text-xs uppercase mb-2"
        >
          {COPY.settings.about}
        </Text>
        <View className="bg-volt-surface rounded-xl p-4">
          <Text
            style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textSecondary }}
            className="text-sm"
          >
            VOLT v1.0.0{'\n'}
            Data: ENTSO-E Transparency Platform, Electricity Maps{'\n'}
            All data stored locally. No personal data collected.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
