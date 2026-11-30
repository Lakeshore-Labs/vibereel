// The public `./theme` subpath: snapcn's theme, its provider and the string-typed colour helpers. The Rgb/Oklch
// helpers stay internal so the published declarations do not need culori's types.
export { mixOklch, withAlpha } from './lib/snap-cn-ui/color'
export { FONT_NAMES, FONTS, resolveFont } from './lib/snap-cn-ui/fonts'
export { defaultDarkTheme, defaultLightTheme, SnapCnUIProvider, useSnapCnTheme, type SnapCnTheme, type SnapCnUIProviderProps } from './lib/snap-cn-ui/theme'
