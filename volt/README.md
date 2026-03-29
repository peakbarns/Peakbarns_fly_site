# VOLT — Electricity Spot Prices

A premium electricity spot price tracker and energy intelligence app for iOS and Android.

## Tech Stack

- **Framework**: Expo SDK 54 (managed workflow) + TypeScript
- **Navigation**: Expo Router (file-based routing)
- **State**: Zustand + TanStack Query v5
- **Charts**: Victory Native XL (Skia-based)
- **Styling**: NativeWind v4 (Tailwind CSS for React Native)
- **Notifications**: Expo Notifications (local push)
- **Storage**: Expo SecureStore + AsyncStorage

## Project Structure

```
volt/
├── app/                    # Expo Router screens
│   ├── (tabs)/             # Tab navigation
│   │   ├── index.tsx       # Today (home screen)
│   │   ├── forecast.tsx    # 7-day forecast
│   │   ├── alerts.tsx      # Alert rules
│   │   ├── tools.tsx       # Cost calculator, zone comparison, carbon
│   │   └── history.tsx     # Monthly heatmap + CSV export
│   ├── settings.tsx        # Settings modal
│   └── _layout.tsx         # Root layout (fonts, providers)
├── components/ui/          # Reusable UI components
├── constants/              # Theme, zones, copy strings
├── hooks/                  # Custom React hooks
├── services/
│   ├── api/                # API clients (ENTSO-E, Electricity Maps, Octopus)
│   └── priceUtils.ts       # Price calculation utilities
├── store/                  # Zustand store
└── types/                  # TypeScript type definitions
```

## Running Locally

```bash
cd volt
npm install
npx expo start
```

## API Keys

The app requires API keys for live data:

1. **ENTSO-E Transparency Platform** (required): Register at https://transparency.entsoe.eu — free, takes ~24 hours for approval
2. **Electricity Maps** (optional): Register at https://www.electricitymap.org/api — free tier available

Without API keys, the app runs in demo mode with sample data.

## Building for Production

```bash
npx eas build --profile production --platform ios
npx eas build --profile production --platform android
```
