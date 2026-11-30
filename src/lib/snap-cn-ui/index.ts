// The part of snapcn's lib/snap-cn-ui core that the five components Video Vibe ships (screen-recording,
// cursor-track, word-captions, phone-frame, pulsing-border) paint from. `npx shadcn add @snapcn/<name>` copies the
// full core into a consumer project.
export {
  mixOklch,
  oklchToRgb,
  parseColor,
  rgbToOklch,
  toCss,
  withAlpha,
} from "./color";
export { FONT_NAMES, FONTS, resolveFont } from "./fonts";
export type { SnapCnTheme, SnapCnUIProviderProps } from "./theme";
export {
  defaultDarkTheme,
  defaultLightTheme,
  SnapCnUIProvider,
  useSnapCnTheme,
} from "./theme";
