import { El, Svg } from "./svg-builder.ts";
import { BackgroundConfig, BorderConfig, CardOptions, GradientDirection } from "../types.ts";
import { getSvgFontImports, loadWebFont } from "../utils/fonts.ts";

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
}

/**
 * Maps gradient direction enum to SVG coordinate percentages
 */
export function getGradientCoordinates(dir: GradientDirection): {
  x1: string;
  y1: string;
  x2: string;
  y2: string;
} {
  switch (dir) {
    case "to-r":
      return { x1: "0%", y1: "0%", x2: "100%", y2: "0%" };
    case "to-b":
      return { x1: "0%", y1: "0%", x2: "0%", y2: "100%" };
    case "to-bl":
      return { x1: "100%", y1: "0%", x2: "0%", y2: "100%" };
    case "to-br":
    default:
      return { x1: "0%", y1: "0%", x2: "100%", y2: "100%" };
  }
}

/** Emits a gradient def and returns the `url(#id)` fill. */
function gradientFill(defs: El, id: string, bg: BackgroundConfig): string {
  const radial = bg.gradientDirection === "radial";
  const gradient = defs
    .element(radial ? "radialGradient" : "linearGradient")
    .attr(
      radial
        ? { id, cx: "50%", cy: "50%", r: "70%" }
        : { id, ...getGradientCoordinates(bg.gradientDirection || "to-br") },
    );

  gradient.element("stop").attr({ offset: "0%", "stop-color": bg.gradientStart });
  if (bg.gradientMiddle) {
    gradient.element("stop").attr({ offset: "50%", "stop-color": bg.gradientMiddle });
  }
  gradient.element("stop").attr({ offset: "100%", "stop-color": bg.gradientEnd });

  return `url(#${id})`;
}

interface ShadowLayer {
  dy: number;
  blur: number;
  opacity: number;
  color?: string;
}

/** Drop-shadow presets; glow stacks two layers for a neon falloff. */
function SHADOW_LAYERS(glowColor: string): Record<string, ShadowLayer[]> {
  return {
    subtle: [{ dy: 3, blur: 5, opacity: 0.18 }],
    soft: [{ dy: 8, blur: 14, opacity: 0.28 }],
    strong: [{ dy: 14, blur: 22, opacity: 0.45 }],
    glow: [
      { dy: 0, blur: 8, opacity: 0.85, color: glowColor },
      { dy: 0, blur: 16, opacity: 0.45, color: glowColor },
    ],
  };
}

/** Emits the drop-shadow / glow filter def. */
function shadowFilter(defs: El, border: BorderConfig): void {
  const filter = defs.element("filter").attr({
    id: "cardShadowFilter",
    x: "-20%",
    y: "-20%",
    width: "140%",
    height: "140%",
  });

  const glowColor = border.glowColor || border.color || "#06b6d4";
  const layers = SHADOW_LAYERS(glowColor)[border.shadow] ?? [];

  for (const layer of layers) {
    filter.element("feDropShadow").attr({
      dx: "0",
      dy: layer.dy,
      stdDeviation: layer.blur,
      "flood-color": layer.color || "#000000",
      "flood-opacity": layer.opacity,
    });
  }
}

/** Draws the background fill + optional image + overlay into `bounds`. */
function paintBackground(
  draw: Svg,
  defs: El,
  bg: BackgroundConfig,
  bounds: Bounds,
  opts: { clipId?: string; gradientId: string; imageLabel: string },
): El {
  const { x, y, width, height, radius } = bounds;
  const clip = opts.clipId ? { "clip-path": `url(#${opts.clipId})` } : {};

  const rect = draw.rect(width, height).move(x, y);
  if (radius) rect.radius(radius);

  if (bg.type === "gradient") {
    rect.attr({ fill: gradientFill(defs, opts.gradientId, bg) });
  } else {
    rect.attr({ fill: bg.color || "#0f172a" });
  }
  if (bg.opacity !== undefined && bg.opacity < 1) {
    rect.attr({ "fill-opacity": bg.opacity });
  }

  if (bg.type !== "image" || !bg.imageUrl) return rect;

  const image = draw
    .image(bg.imageUrl)
    .size(width, height)
    .move(x, y)
    .attr({
      ...clip,
      preserveAspectRatio: "xMidYMid slice",
      role: "img",
      "aria-label": opts.imageLabel,
    });
  if (bg.imageOpacity !== undefined && bg.imageOpacity < 1) {
    image.attr({ opacity: bg.imageOpacity });
  }

  if (bg.overlayColor && (bg.overlayOpacity ?? 0) > 0) {
    const overlay = draw.rect(width, height).move(x, y);
    if (radius) overlay.radius(radius);
    overlay.attr({
      fill: bg.overlayColor,
      "fill-opacity": bg.overlayOpacity ?? 0.5,
      ...clip,
    });
  }

  return rect;
}

/**
 * Creates the SVG root with accessibility metadata, font imports, background,
 * border and shadow. Returns the builder plus the geometry the layouts need.
 */
export function createBaseSvg(
  width: number,
  height: number,
  options: CardOptions,
  typeLabel: string,
  includeDesc = true,
  customRadius?: number,
): { draw: Svg; margin: number; radius: number } {
  const margin = options.border.margin ?? 10;
  const radius = customRadius !== undefined ? customRadius : (options.border.radius ?? 14);

  const draw = new Svg()
    .size(width, height)
    .viewbox(0, 0, width, height)
    .attr({
      xmlns: "http://www.w3.org/2000/svg",
      role: "img",
      "aria-label": `${typeLabel}: ${options.title || "Untitled"}`,
    });

  // 1. Accessibility metadata
  draw.element("title").textContent(options.title ? `${typeLabel}: ${options.title}` : typeLabel);
  if (includeDesc && options.description) {
    draw.element("desc").textContent(options.description);
  }

  // 2. Web fonts: load into the page when a browser is present
  if (globalThis.window && options.titleFont?.fontFamily) {
    loadWebFont(options.titleFont.fontFamily);
  }
  if (options.descriptionFont?.fontFamily) {
    loadWebFont(options.descriptionFont.fontFamily);
  }

  // 3. Defs: font imports, gradient, shadow filter
  const defs = draw.defs();
  const fontStyles = getSvgFontImports(
    options.titleFont?.fontFamily,
    options.descriptionFont?.fontFamily,
  );
  if (fontStyles) defs.element("style").textContent(fontStyles);

  if (options.border.shadow && options.border.shadow !== "none") {
    shadowFilter(defs, options.border);
  }

  // 4. Background, clipped to the rounded border box
  const bgWidth = Math.max(0, width - 2 * margin);
  const bgHeight = Math.max(0, height - 2 * margin);
  const bgClipId = `cardBgClip_${width}_${height}_${margin}_${radius}`;
  defs.element("clipPath").attr("id", bgClipId).element("rect").attr({
    x: margin,
    y: margin,
    width: bgWidth,
    height: bgHeight,
    rx: radius,
    ry: radius,
  });

  const rect = paintBackground(
    draw,
    defs,
    options.background,
    { x: margin, y: margin, width: bgWidth, height: bgHeight, radius },
    {
      clipId: options.background.type === "image" ? bgClipId : undefined,
      gradientId: "cardBgGradient",
      imageLabel: "Card Background Image",
    },
  );

  // 5. Border + shadow
  if (options.border.style && options.border.style !== "none") {
    rect.attr({
      stroke: options.border.color || "#334155",
      "stroke-width": options.border.width ?? 2,
    });
    if (options.border.style === "dashed") rect.attr("stroke-dasharray", "8,6");
    if (options.border.style === "dotted") rect.attr("stroke-dasharray", "3,3");
  } else {
    rect.attr("stroke", "none");
  }

  if (options.border.shadow && options.border.shadow !== "none") {
    rect.attr("filter", "url(#cardShadowFilter)");
  }

  return { draw, margin, radius };
}

/** Renders a background (solid, gradient, glass or image) into a panel region. */
export function renderPanelBackground(
  draw: Svg,
  bg: BackgroundConfig | undefined,
  bounds: Bounds,
  clipId?: string,
  idPrefix = "panelBg",
): void {
  if (!bg) return;
  paintBackground(draw, draw.defs(), bg, bounds, {
    clipId,
    gradientId: `${idPrefix}_grad_${Math.floor(bounds.x)}_${Math.floor(bounds.y)}`,
    imageLabel: "Panel Background Image",
  });
}
