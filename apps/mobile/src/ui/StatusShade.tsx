/** Screens whose coloured header scrolls away: keeps the phone's clock and icons on a solid strip, never under text. */
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from './colors';

export function StatusShade() {
  const insets = useSafeAreaInsets();
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.grad[1] }} />;
}

/**
 * App-wide: a solid brand-coloured strip behind the phone's clock and icons, with light (white) content, on every
 * screen. Light screens no longer leave a white clock on a near-white background (iOS in dark mode keeps the clock
 * white whatever the app asks).
 */
export function StatusBand() {
  const insets = useSafeAreaInsets();
  if (!insets.top) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.grad[1], zIndex: 1000, elevation: 1000 }} />;
}
