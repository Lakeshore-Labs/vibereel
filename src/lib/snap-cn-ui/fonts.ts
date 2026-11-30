"use client";

import { brandFontLoaded } from "../../brand-font-loader";
import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadInstrumentSerif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadOutfit } from "@remotion/google-fonts/Outfit";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";

// Loading on access lets a system-font film render without fetching a remote family.
export const FONTS: Record<string, string> = {
  get Inter() {
    return loadInter("normal", {
      weights: ["400", "500", "600", "700"],
      subsets: ["latin"],
    }).fontFamily;
  },
  get Geist() {
    return loadGeist("normal", {
      weights: ["400", "500", "600", "700"],
      subsets: ["latin"],
    }).fontFamily;
  },
  get "Space Grotesk"() {
    return loadSpaceGrotesk("normal", {
      weights: ["400", "500", "600", "700"],
      subsets: ["latin"],
    }).fontFamily;
  },
  get Outfit() {
    return loadOutfit("normal", {
      weights: ["400", "500", "600", "700"],
      subsets: ["latin"],
    }).fontFamily;
  },
  get Montserrat() {
    return loadMontserrat("normal", {
      weights: ["400", "500", "600", "700"],
      subsets: ["latin"],
    }).fontFamily;
  },
  // 400 is the only weight this family ships. Asking for 600 throws.
  get "Instrument Serif"() {
    return loadInstrumentSerif("normal", {
      weights: ["400"],
      subsets: ["latin"],
    }).fontFamily;
  },
};

/**
 * What a select control offers. `DEFAULT_FONT` first: a scene's own face is a
 * design decision, so the knob has to have an "off", and it has to be the
 * value it ships at.
 */
export const DEFAULT_FONT = "Default";
export const FONT_NAMES = [DEFAULT_FONT, ...Object.keys(FONTS)];

/**
 * Label → loaded CSS family. Anything unrecognised passes through unchanged, so
 * a caller's own stack is never swallowed. `undefined` in, `undefined` out —
 * that is the signal for "keep the component's own face".
 */
export const resolveFont = (name?: string): string | undefined => {
  if (!name || name === DEFAULT_FONT) return undefined;
  if (brandFontLoaded(name) || !Object.hasOwn(FONTS, name)) return name;
  return FONTS[name];
};
