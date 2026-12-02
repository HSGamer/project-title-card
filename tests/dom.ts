import { parseHTML } from "linkedom";

/** Installs a minimal DOM so Preact can render in node-env tests. */
export function ensureTestDom(): void {
  if (globalThis.document) return;
  const dom = parseHTML("<!DOCTYPE html><html><body></body></html>");
  globalThis.document = dom.document as unknown as Document;
  globalThis.window = dom.window as unknown as Window & typeof globalThis;
  (globalThis as unknown as Record<string, unknown>).HTMLElement = dom.HTMLElement;
  (globalThis as unknown as Record<string, unknown>).SVGElement = dom.SVGElement;
}

/** Parses generated SVG markup so tests can query it like a DOM node. */
export function svgNode(markup: string): SVGSVGElement {
  const { document } = parseHTML(`<!DOCTYPE html><html><body>${markup}</body></html>`);
  return document.querySelector("svg") as unknown as SVGSVGElement;
}
