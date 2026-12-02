import mri from "mri";
import { getAllLayouts } from "../layouts/registry.ts";
import type { LayoutField } from "../layouts/types.ts";

/**
 * Converts kebab-case or snake_case string to camelCase
 */
export function kebabToCamel(str: string): string {
  return str.replace(/[-_]([a-z0-9])/g, (_, g) => g.toUpperCase());
}

/**
 * Converts camelCase to kebab-case
 */
export function camelToKebab(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/**
 * Helper to safely set nested object properties
 */
function setDeep(obj: Record<string, any>, path: string[], value: any) {
  let curr = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (!curr[key] || typeof curr[key] !== "object") {
      curr[key] = {};
    }
    curr = curr[key];
  }
  curr[path[path.length - 1]] = value;
}

// Option keys per config section, so bare flags (--gradient-start) can be routed.
const SECTION_KEYS: Record<string, Set<string>> = {
  background: new Set([
    "type",
    "color",
    "gradientStart",
    "gradientEnd",
    "gradientMiddle",
    "gradientDirection",
    "opacity",
    "imageUrl",
    "imageOpacity",
    "overlayColor",
    "overlayOpacity",
  ]),
  border: new Set(["color", "width", "style", "radius", "margin", "shadow", "glowColor"]),
  titleFont: new Set([
    "color",
    "fontFamily",
    "fontWeight",
    "fontSize",
    "letterSpacing",
    "uppercase",
  ]),
  descriptionFont: new Set([
    "color",
    "fontFamily",
    "fontWeight",
    "fontSize",
    "lineHeight",
    "opacity",
  ]),
  image: new Set([
    "url",
    "shape",
    "size",
    "show",
    "verticalAlign",
    "verticalOffset",
    "horizontalOffset",
  ]),
};

/** Short flag forms for the font config sections. */
const FONT_ALIASES: Record<string, string> = {
  size: "fontSize",
  weight: "fontWeight",
  family: "fontFamily",
};

// Prefix routes to match and map dynamically
const PREFIX_ROUTES: [RegExp, string][] = [
  [/^split[-_](?:bg|background)[-_]?/, "splitBackground"],
  [/^(?:bg|background)[-_]/, "background"],
  [/^border[-_]/, "border"],
  [/^(?:title[-_]font|title)[-_]/, "titleFont"],
  [/^(?:description[-_]font|desc[-_]font|description|desc)[-_]/, "descriptionFont"],
  [/^(?:image|logo)[-_]/, "image"],
];

/**
 * Dynamically routes any CLI flag into nested option paths without hardcoded tables.
 */
export function mapFlagToPath(rawKey: string): string[] {
  if (rawKey.includes(".")) {
    return rawKey.split(".").map(kebabToCamel);
  }

  const normalized = rawKey.toLowerCase();
  const camel = kebabToCamel(rawKey);

  // Common root shortcuts
  if (normalized === "format" || normalized === "f") return ["generateType"];
  if (normalized === "desc") return ["description"];
  if (normalized === "logo" || normalized === "image") return ["image", "url"];
  if (normalized === "align") return ["textAlign"];
  if (normalized === "valign" || normalized === "vertical-align") {
    return ["verticalAlign"];
  }

  // 1. Prefix-based routing (e.g. --bg-color, --split-bg-color, --border-width, --title-font-size)
  for (const [pattern, section] of PREFIX_ROUTES) {
    if (pattern.test(rawKey)) {
      const rest = kebabToCamel(rawKey.replace(pattern, ""));
      // Font sections accept the short form (--title-font-size -> titleFont.fontSize)
      const fontAlias = FONT_ALIASES[rest];
      if (fontAlias && (section === "titleFont" || section === "descriptionFont")) {
        return [section, fontAlias];
      }
      return [section, rest || "color"];
    }
  }

  // 2. Section key fallback (e.g. --gradient-start -> background.gradientStart)
  for (const [section, keys] of Object.entries(SECTION_KEYS)) {
    if (keys.has(camel)) {
      return [section, camel];
    }
  }

  // 3. Default to top-level property
  return [camel];
}

/**
 * Coerce string values to appropriate primitives (numbers, booleans)
 */
function coerceValue(val: unknown): unknown {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "true") return true;
    if (trimmed === "false") return false;
    if (
      !isNaN(Number(trimmed)) &&
      trimmed !== "" &&
      !trimmed.startsWith("#") &&
      !trimmed.startsWith("0x")
    ) {
      return Number(trimmed);
    }
  }
  return val;
}

export interface ParsedCliResult {
  controlFlags: {
    help?: boolean;
    listThemes?: boolean;
    listFormats?: boolean;
    theme?: string;
    input?: string;
    stdin?: boolean;
    output?: string;
    png?: boolean;
    scale?: number;
    stdout?: boolean;
  };
  cardOverrides: Record<string, any>;
  rawFlags: Record<string, any>;
}

export function parseCliArgs(args: string[] = process.argv.slice(2)): ParsedCliResult {
  // mri reads "-20" as a flag of its own, so fold values like that into the
  // previous flag (e.g. --image-vertical-offset -20).
  const normalizedArgs: string[] = [];
  for (const arg of args) {
    const prev = normalizedArgs[normalizedArgs.length - 1];
    if (/^-\d/.test(arg) && prev?.startsWith("-") && !prev.includes("=")) {
      normalizedArgs[normalizedArgs.length - 1] = `${prev}=${arg}`;
    } else {
      normalizedArgs.push(arg);
    }
  }

  const rawFlags = mri(normalizedArgs, {
    alias: {
      f: "format",
      t: "theme",
      theme: "theme",
      o: "output",
      out: "output",
      i: "input",
      h: "help",
      desc: "description",
    },
    boolean: [
      "help",
      "h",
      "list-themes",
      "list-formats",
      "stdin",
      "png",
      "stdout",
      "uppercase",
      "auto-size",
      "badge-auto-size",
    ],
  });

  const controlFlags: ParsedCliResult["controlFlags"] = {
    help: Boolean(rawFlags.help || rawFlags.h),
    listThemes: Boolean(rawFlags["list-themes"]),
    listFormats: Boolean(rawFlags["list-formats"]),
    theme: (rawFlags.theme || rawFlags.t) as string | undefined,
    input: (rawFlags.input || rawFlags.i) as string | undefined,
    stdin: Boolean(rawFlags.stdin),
    output: (rawFlags.output || rawFlags.out || rawFlags.o) as string | undefined,
    png: Boolean(rawFlags.png),
    scale: rawFlags.scale ? Number(rawFlags.scale) : undefined,
    stdout: Boolean(rawFlags.stdout),
  };

  const controlKeys = new Set([
    "_",
    "help",
    "h",
    "list-themes",
    "list-formats",
    "theme",
    "t",
    "input",
    "i",
    "stdin",
    "output",
    "out",
    "o",
    "png",
    "scale",
    "stdout",
  ]);

  const cardOverrides: Record<string, any> = {};

  for (const [key, rawValue] of Object.entries(rawFlags)) {
    if (controlKeys.has(key)) continue;
    if (rawValue === undefined || rawValue === null) continue;

    const coerced = coerceValue(rawValue);
    const path = mapFlagToPath(key);

    // Auto-enable image if image url is provided
    if (path.length === 2 && path[0] === "image" && path[1] === "url") {
      setDeep(cardOverrides, ["image", "show"], true);
    }

    setDeep(cardOverrides, path, coerced);
  }

  return { controlFlags, cardOverrides, rawFlags };
}

/** Section prefix used when printing a field's flag (--bg-color, --title-font-size). */
const FLAG_SECTIONS: Record<string, string> = {
  background: "bg",
  splitBackground: "split-bg",
  border: "border",
  titleFont: "title-font",
  descriptionFont: "desc-font",
  image: "logo",
};

const FLAG_ALIASES: Record<string, string> = {
  "image.url": "--logo, --image",
  textAlign: "--align",
  verticalAlign: "--valign",
  generateType: "--format, -f",
  description: "--desc, --description",
};

/** Maps a field's dot key to the flag that sets it. */
function flagForField(key: string): string {
  if (FLAG_ALIASES[key]) return FLAG_ALIASES[key];
  const [section, prop] = key.includes(".")
    ? [key.split(".")[0], key.split(".").slice(1).join(".")]
    : [null, key];
  const prefix = section ? (FLAG_SECTIONS[section] ?? section) : "";
  // titleFont.fontFamily -> --title-font-family (not --title-font-font-family)
  const name = prefix.endsWith("font")
    ? camelToKebab(prop).replace(/^font-/, "")
    : camelToKebab(prop);
  return `--${prefix ? `${prefix}-` : ""}${name}`;
}

/** Type hint for a field, derived from the control that edits it. */
function fieldTypeHint(field: LayoutField): string {
  switch (field.type) {
    case "segmented":
    case "select": {
      const values = field.options.map((o) => String(o.value));
      // Long option lists (font stacks) only show the first few.
      const shown =
        values.length > 4 ? [...values.slice(0, 3), `+${values.length - 3} more`] : values;
      return `<${shown.join("|")}>`;
    }
    case "slider":
      return `<number${field.unit ? ` ${field.unit}` : ""} (${field.min}-${field.max})>`;
    case "boolean":
      return "(flag)";
    case "color":
      return "<color>";
    case "textarea":
      return "<string (multi-line)>";
    case "text":
      return field.allowUpload ? "<url|file>" : "<string>";
  }
}

function formatOptionLine(flag: string, typeHint: string, description: string): string {
  return `  ${`${flag} ${typeHint}`.padEnd(38)} ${description}`;
}

/** Formats field descriptors as help lines. */
function formatFields(fields: LayoutField[]): string[] {
  return fields.map((f) =>
    formatOptionLine(flagForField(f.key), fieldTypeHint(f), f.description || f.label),
  );
}

/** Fields shared by every layout, so per-format sections only list the extras. */
const COMMON_KEYS = new Set([
  "title",
  "description",
  "textAlign",
  "verticalAlign",
  "verticalOffset",
  "horizontalOffset",
]);

const isSectionField = (key: string) =>
  Object.keys(FLAG_SECTIONS).some((section) => key.startsWith(`${section}.`));

const isCommonField = (key: string) => isSectionField(key) || COMMON_KEYS.has(key);

/**
 * Generates the CLI help message from the same declarative field descriptors
 * that drive the UI, so flags and form controls can never drift apart.
 */
export function generateHelpMessage(): string {
  const layouts = getAllLayouts();
  const formats = layouts.map((l) => l.id).join("|");
  const fields = layouts[0]?.fields ?? [];
  const section = (name: string) =>
    formatFields(fields.filter((f) => f.key.startsWith(`${name}.`)));

  const layoutSections: string[] = [];
  for (const layout of layouts) {
    const extras = (layout.fields ?? []).filter((f) => !isCommonField(f.key));
    if (extras.length === 0) continue;
    layoutSections.push(`  ${layout.name} (--format ${layout.id}):`);
    layoutSections.push(...formatFields(extras));
  }

  return [
    "project-title-card CLI - Generate SVG & PNG title cards from the terminal\n",
    "USAGE:",
    "  npm run cli -- [OPTIONS]\n",
    "AVAILABLE LAYOUT FORMATS:",
    ...layouts.map((l) => `  ${l.id.padEnd(16)} ${l.name.padEnd(20)} ${l.description}`),
    "\nBASIC OPTIONS:",
    formatOptionLine("--title", "<string>", "Card main title text"),
    formatOptionLine("--desc, --description", "<string (multi-line)>", "Card description lines"),
    formatOptionLine("--format, -f", `<${formats}>`, "Card layout format (default: card)"),
    formatOptionLine(
      "--theme, -t",
      "<id>",
      "Apply style & typography theme (--list-themes to view)",
    ),
    formatOptionLine("--output, -o", "<path>", "Output path (default: title-card.svg|png)"),
    formatOptionLine("--png", "(flag)", "Render as PNG image instead of SVG"),
    formatOptionLine("--scale", "<number>", "PNG resolution scale multiplier (default: 1)"),
    formatOptionLine("--stdout", "(flag)", "Print SVG string to stdout"),
    formatOptionLine("--input, -i", "<file.json>", "Load options from JSON file"),
    formatOptionLine("--stdin", "(flag)", "Read JSON options from stdin"),
    formatOptionLine("--list-formats", "(flag)", "List all available card layout formats"),
    formatOptionLine("--list-themes", "(flag)", "List all available style & typography themes"),
    formatOptionLine("--help, -h", "(flag)", "Show this help message"),
    "\nBACKGROUND OPTIONS:",
    ...section("background"),
    "\nSPLIT BACKGROUND OPTIONS (for split variants):",
    ...section("splitBackground"),
    "\nBORDER OPTIONS:",
    ...section("border"),
    "\nTITLE TYPOGRAPHY OPTIONS:",
    ...section("titleFont"),
    "\nDESCRIPTION TYPOGRAPHY OPTIONS:",
    ...section("descriptionFont"),
    "\nLOGO / IMAGE OPTIONS:",
    ...section("image"),
    "\nLAYOUT & ALIGNMENT OPTIONS:",
    ...formatFields(fields.filter((f) => COMMON_KEYS.has(f.key) && f.key !== "description")),
    "\nFORMAT-SPECIFIC OPTIONS (Extensible):",
    ...layoutSections,
    "\nNOTE: All options also support dot-notation (e.g. --background.color #fff, --border.radius 20).",
  ].join("\n");
}
