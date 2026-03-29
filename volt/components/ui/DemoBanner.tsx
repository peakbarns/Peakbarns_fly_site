import React from 'react';
import { View, Text } from 'react-native';
import { COLORS } from '@/constants/theme';
import { COPY } from '@/constants/copy';

export function DemoBanner() {
  return (
    <View
      className="items-center py-1"
      style={{ backgroundColor: COLORS.amber + '40' }}
    >
      <Text
        style={{
          fontFamily: 'IBMPlexMono_500Medium',
          color: COLORS.amber,
          fontSize: 10,
          letterSpacing: 2,
        }}
      >
        {COPY.demo.banner}
      </Text>
    </View>
  );
}
