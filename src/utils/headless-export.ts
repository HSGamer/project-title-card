import { writeFile } from "node:fs/promises";
import { CardOptions } from "../types.ts";
import { generateSVG } from "../generators/index.ts";
import { Resvg } from "@resvg/resvg-js";

/**
 * Generates an SVG string from CardOptions. Works the same in the browser and in
 * Node — no DOM is needed, the layouts build markup directly.
 */
export function generateSVGString(options: CardOptions): string {
  return generateSVG(options);
}

/** Generates a PNG binary Uint8Array from CardOptions using resvg-js. */
export function generatePNGBuffer(options: CardOptions, scale = 1): Uint8Array {
  const resvg = new Resvg(generateSVGString(options), {
    fitTo: { mode: "zoom", value: scale },
    font: { loadSystemFonts: true, defaultFontFamily: "sans-serif" },
    shapeRendering: 2,
    textRendering: 2,
    imageRendering: 0,
  });

  return resvg.render().asPng();
}

/** Writes a generated SVG or PNG card to disk. */
export async function writeCardToFile(
  options: CardOptions,
  filePath: string,
  scale = 1,
): Promise<void> {
  if (filePath.toLowerCase().endsWith(".png")) {
    await writeFile(filePath, generatePNGBuffer(options, scale));
  } else {
    await writeFile(filePath, generateSVGString(options));
  }
}
