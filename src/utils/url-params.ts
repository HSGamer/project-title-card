import { CardOptions } from "../types.ts";
import { parseCliArgs } from "./cli-parser.ts";
import { normalizeCardOptions } from "./normalizer.ts";

/**
 * Builds card options from a URL query string, using the same flag names as the
 * CLI (`?format=badge&title=Hello&bg-color=%23ff0000`).
 *
 * Returns null when the query is empty, so callers can fall back to defaults.
 * Boolean flags need an explicit value: `?uppercase=true`.
 */
export function optionsFromQuery(search: string): CardOptions | null {
  const params = [...new URLSearchParams(search)];
  if (params.length === 0) return null;

  const { cardOverrides } = parseCliArgs(params.map(([key, value]) => `--${key}=${value}`));

  return Object.keys(cardOverrides).length > 0 ? normalizeCardOptions(cardOverrides) : null;
}
