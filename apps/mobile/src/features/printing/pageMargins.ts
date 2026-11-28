/**
 * Printable-page margins shared by the CSS `@page` rule (Android) and expo-print's iOS options (iOS ignores
 * `@page`). 15 mm top and sides, 17 mm bottom: clear of the unprintable edge of home / office printers and
 * room for the page number.
 */
export const PAGE_MARGIN_MM = { top: 15, right: 15, bottom: 17, left: 15 } as const;
export const PAGE_MARGIN_CSS = `${PAGE_MARGIN_MM.top}mm ${PAGE_MARGIN_MM.right}mm ${PAGE_MARGIN_MM.bottom}mm ${PAGE_MARGIN_MM.left}mm`;
