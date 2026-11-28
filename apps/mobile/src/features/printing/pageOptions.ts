/**
 * Paper size and margins for expo-print. Android's print WebView honours the CSS `@page` rule of the A4 HTML; iOS
 * ignores it and lays the page out edge to edge on US Letter, so there the size (A4, in points) and margins are passed
 * explicitly — the same 14 / 12 / 16 mm as the CSS.
 */
import { Platform } from 'react-native';

const MM = 72 / 25.4;

export function a4PageOptions(): { width?: number; height?: number; margins?: { left: number; top: number; right: number; bottom: number } } {
  if (Platform.OS !== 'ios') return {};
  return { width: 595, height: 842, margins: { top: Math.round(14 * MM), right: Math.round(12 * MM), bottom: Math.round(16 * MM), left: Math.round(12 * MM) } };
}
