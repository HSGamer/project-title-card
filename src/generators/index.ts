import { CardOptions } from "../types.ts";
import { getLayout } from "../layouts/registry.ts";

export * from "./defaults.ts";
export * from "./svg-base.ts";
export * from "./svg-builder.ts";
export * from "./elements.ts";
export * from "./vertical-stack.ts";
export * from "../layouts/index.ts";

/**
 * Strategy Dispatcher: Renders the layout to an SVG string.
 */
export function generateSVG(options: CardOptions): string {
  const layout = getLayout(options.generateType);
  return layout.generate(options);
}
