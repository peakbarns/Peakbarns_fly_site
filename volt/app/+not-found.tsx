import { Link, Stack } from 'expo-router';
import { View, Text } from 'react-native';
import { COLORS } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <View
        className="flex-1 items-center justify-center p-5"
        style={{ backgroundColor: COLORS.bg }}
      >
        <Text
          style={{ fontFamily: 'DMSans_700Bold', color: COLORS.textPrimary }}
          className="text-xl mb-4"
        >
          This screen does not exist.
        </Text>
        <Link href="/">
          <Text style={{ color: COLORS.amber }}>Go to home screen</Text>
        </Link>
      </View>
    </>
  );
}
