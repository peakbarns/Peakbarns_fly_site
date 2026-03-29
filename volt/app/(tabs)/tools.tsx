import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { COLORS } from '@/constants/theme';
import { COPY } from '@/constants/copy';

export default function ToolsScreen() {
  return (
    <View className="flex-1 bg-volt-bg">
      <View className="px-4 pt-14 pb-3">
        <Text
          style={{ fontFamily: 'IBMPlexMono_700Bold', color: COLORS.textPrimary }}
          className="text-xl"
        >
          {COPY.tools.title}
        </Text>
      </View>
      <ScrollView className="flex-1 px-4">
        <View className="bg-volt-surface rounded-2xl p-6 items-center justify-center" style={{ minHeight: 200 }}>
          <Text
            style={{ fontFamily: 'DMSans_400Regular', color: COLORS.textMuted }}
            className="text-sm text-center"
          >
            Cost calculator, zone comparison, and carbon tools.{'\n'}Coming in Phase 4.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
