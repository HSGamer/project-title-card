#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { CardOptions } from "./types.ts";
import { THEMES } from "./data/themes.ts";
import { normalizeCardOptions } from "./utils/normalizer.ts";
import { generatePNGBuffer, generateSVGString, writeCardToFile } from "./utils/headless-export.ts";
import { generateHelpMessage, parseCliArgs } from "./utils/cli-parser.ts";
import { getAllLayouts, getDefaultLayout, getLayout } from "./layouts/registry.ts";

function listFormats() {
  console.log("\nAvailable Card Layout Formats:\n");
  console.log("ID".padEnd(16) + "Name".padEnd(22) + "Description");
  console.log("-".repeat(78));
  for (const l of getAllLayouts()) {
    console.log(l.id.padEnd(16) + l.name.padEnd(22) + l.description);
  }
  console.log("");
}

function listThemes() {
  console.log("\nAvailable Themes (Style & Typography):\n");
  console.log(
    "ID".padEnd(22) +
      "Name".padEnd(26) +
      "Category".padEnd(14) +
      "Background".padEnd(16) +
      "Border",
  );
  console.log("-".repeat(88));
  for (const t of THEMES) {
    console.log(
      t.id.padEnd(22) +
        t.name.padEnd(26) +
        t.category.padEnd(14) +
        t.background.type.padEnd(16) +
        (t.border.shadow || "none"),
    );
  }
  console.log("");
}

function readStdin(): string {
  return readFileSync(0, "utf8");
}

function deepMerge<T extends Record<string, any>>(target: T, source: Record<string, any>): T {
  const result: any = { ...target };
  for (const key of Object.keys(source)) {
    const val = source[key];
    if (val !== undefined && val !== null) {
      if (
        typeof val === "object" &&
        !Array.isArray(val) &&
        typeof result[key] === "object" &&
        !Array.isArray(result[key]) &&
        result[key] !== null
      ) {
        result[key] = deepMerge(result[key], val);
      } else {
        result[key] = val;
      }
    }
  }
  return result;
}

export async function main(args: string[] = process.argv.slice(2)): Promise<void> {
  const { controlFlags, cardOverrides } = parseCliArgs(args);

  if (controlFlags.help) {
    console.log(generateHelpMessage());
    return;
  }

  if (controlFlags.listFormats) {
    listFormats();
    return;
  }

  if (controlFlags.listThemes) {
    listThemes();
    return;
  }

  // 1. Initial base options from registry
  const requestedFormat = (cardOverrides.generateType as string) || "card";
  const initialLayout = getLayout(requestedFormat);
  let options: CardOptions = { ...initialLayout.defaultOptions };

  // Load from file or stdin if specified
  if (controlFlags.stdin) {
    const stdinContent = await readStdin();
    if (stdinContent.trim()) {
      try {
        const parsed = JSON.parse(stdinContent);
        options = normalizeCardOptions(parsed);
      } catch (err) {
        console.error(
          "Error parsing JSON from stdin:",
          err instanceof Error ? err.message : String(err),
        );
        process.exit(1);
      }
    }
  } else if (controlFlags.input) {
    try {
      const content = await readFile(controlFlags.input, "utf8");
      const parsed = JSON.parse(content);
      options = normalizeCardOptions(parsed);
    } catch (err) {
      console.error(
        `Error reading input JSON file "${controlFlags.input}":`,
        err instanceof Error ? err.message : String(err),
      );
      process.exit(1);
    }
  } else if (controlFlags.theme) {
    const themeId = controlFlags.theme;
    const theme = THEMES.find((t) => t.id === themeId);
    if (theme) {
      options = deepMerge(options, {
        background: theme.background,
        ...(theme.splitBackground ? { splitBackground: theme.splitBackground } : {}),
        border: theme.border,
        titleFont: theme.titleFont,
        ...("descriptionFont" in options ? { descriptionFont: theme.descriptionFont } : {}),
        ...(theme.image ? { image: theme.image } : {}),
      });
    } else {
      console.warn(
        `Warning: Theme "${themeId}" not found. Run --list-themes to view available options.`,
      );
    }
  }

  // 2. Format override if base wasn't already initialized for it
  if (cardOverrides.generateType && cardOverrides.generateType !== options.generateType) {
    const targetLayout = getLayout(cardOverrides.generateType as string);
    options = deepMerge(
      { ...targetLayout.defaultOptions },
      {
        title: options.title,
        background: options.background,
        border: options.border,
        titleFont: options.titleFont,
        image: options.image,
      },
    );
  }

  // 3. Deep merge all schema-mapped CLI flags
  const merged = deepMerge(options, cardOverrides);
  options = normalizeCardOptions(merged);

  // 4. Output handling
  if (controlFlags.stdout) {
    const svg = generateSVGString(options);
    console.log(svg);
    return;
  }

  const isPng = Boolean(controlFlags.png || controlFlags.output?.toLowerCase().endsWith(".png"));
  const defaultOutput = isPng ? "title-card.png" : "title-card.svg";
  const outputPath = controlFlags.output || defaultOutput;
  const scale = controlFlags.scale || 1;

  try {
    if (isPng) {
      const pngBuffer = generatePNGBuffer(options, scale);
      await writeFile(outputPath, pngBuffer);
      console.log(`Successfully generated PNG title card -> ${outputPath} (scale: ${scale}x)`);
    } else {
      await writeCardToFile(options, outputPath, scale);
      console.log(`Successfully generated SVG title card -> ${outputPath}`);
    }
  } catch (err) {
    console.error(
      "Failed to generate title card:",
      err instanceof Error ? err.message : String(err),
    );
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
