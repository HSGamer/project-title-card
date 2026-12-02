import { El, Svg } from "./svg-builder.ts";
import { DescriptionFontConfig, ImageConfig, TitleFontConfig } from "../types.ts";

type Anchor = "start" | "middle" | "end";

/** Typography fields both font configs have in common. */
type FontLike = {
  color?: string;
  fontFamily?: string;
  fontWeight?: string;
  fontSize?: number;
};

/** Typography attributes shared by title and description text. */
function textStyle(
  font: FontLike,
  anchor: Anchor,
  defaults: { color: string; size: number; weight: string },
): Record<string, string | number> {
  return {
    "text-anchor": anchor,
    fill: font.color || defaults.color,
    "font-size": font.fontSize || defaults.size,
    "font-family": font.fontFamily || "sans-serif",
    "font-weight": font.fontWeight || defaults.weight,
  };
}

/** Renders an image element with shape clipping (circle / rounded / original). */
export function renderImage(
  draw: Svg,
  imageConfig: ImageConfig,
  pos: { x: number; y: number },
  width: number,
  height: number,
  clipIdPrefix = "logoClip",
): void {
  if (!imageConfig.show || !imageConfig.url) return;

  const image = draw
    .image(imageConfig.url)
    .size(width, height)
    .move(pos.x, pos.y)
    .attr({ role: "img", "aria-label": "Card Logo/Image" });

  if (imageConfig.shape === "original") return;

  const clipId = `${clipIdPrefix}_${imageConfig.shape}_${Math.floor(pos.x)}_${Math.floor(pos.y)}`;
  const clip = draw.defs().element("clipPath").attr("id", clipId);

  if (imageConfig.shape === "circle") {
    clip.element("circle").attr({
      cx: pos.x + width / 2,
      cy: pos.y + height / 2,
      r: Math.min(width, height) / 2,
    });
  } else {
    clip.element("rect").attr({
      x: pos.x,
      y: pos.y,
      width,
      height,
      rx: Math.min(16, width * 0.1),
      ry: Math.min(16, height * 0.1),
    });
  }

  image.attr("clip-path", `url(#${clipId})`);
}

/** Renders the title text with typographic options. */
export function renderTitle(
  draw: Svg,
  text: string,
  x: number,
  y: number,
  fontConfig: Partial<TitleFontConfig> = {},
  anchor: Anchor = "middle",
  dominantBaseline?: string,
): void {
  const label = draw.text(fontConfig.uppercase ? (text || "").toUpperCase() : text || "").attr({
    x,
    y,
    ...textStyle(fontConfig, anchor, {
      color: "#ffffff",
      size: 34,
      weight: "800",
    }),
    ...(dominantBaseline
      ? {
          "dominant-baseline": dominantBaseline,
          "alignment-baseline": dominantBaseline,
        }
      : {}),
  });

  if (fontConfig.letterSpacing) {
    label.attr("letter-spacing", `${fontConfig.letterSpacing}px`);
  }
}

/** Renders multi-line description text, one `<tspan>` per line. */
export function renderMultilineDescription(
  draw: Svg,
  text: string,
  x: number,
  y: number,
  fontConfig: Partial<DescriptionFontConfig> = {},
  anchor: Anchor = "middle",
): void {
  const lines = (text || "").split("\n");
  const lineSpacing = `${fontConfig.lineHeight || 1.3}em`;

  const description = draw
    .text((add) => {
      lines.forEach((line, index) => {
        add.tspan(line).attr({ x, dy: index === 0 ? "0em" : lineSpacing });
      });
    })
    .attr({
      x,
      y,
      ...textStyle(fontConfig, anchor, {
        color: "#94a3b8",
        size: 22,
        weight: "500",
      }),
    });

  if (fontConfig.opacity !== undefined && fontConfig.opacity < 1) {
    description.attr("fill-opacity", fontConfig.opacity);
  }
}
