/**
 * Paper size and margins for expo-print. Android's print WebView honours the CSS `@page` rule of the A4 HTML; iOS
 * ignores it and lays the page out edge to edge on US Letter, so there the size (A4, in points) and the same
 * margins as the CSS (./pageMargins) are passed explicitly.
 */
import { Platform } from 'react-native';
import { PAGE_MARGIN_MM } from './pageMargins';

const MM = 72 / 25.4;

export function a4PageOptions(): { width?: number; height?: number; margins?: { left: number; top: number; right: number; bottom: number } } {
  if (Platform.OS !== 'ios') return {};
  const m = (v: number) => Math.round(v * MM);
  return { width: 595, height: 842, margins: { top: m(PAGE_MARGIN_MM.top), right: m(PAGE_MARGIN_MM.right), bottom: m(PAGE_MARGIN_MM.bottom), left: m(PAGE_MARGIN_MM.left) } };
}
