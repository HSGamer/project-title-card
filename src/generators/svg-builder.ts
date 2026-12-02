/**
 * Minimal SVG string builder.
 *
 * Replaces a full SVG DOM library: elements collect attributes and children,
 * `toString()` serializes the tree to XML. The browser preview and the headless
 * CLI/PNG exporters all consume the same string, so there is no DOM emulation.
 */

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

/** Escapes text and attribute values. Every user-supplied string goes through here. */
export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

const VOID_ELEMENTS = new Set(["rect", "circle", "line", "image", "path"]);

/** A single SVG element. */
export class El {
  attrs: Record<string, string> = {};
  children: (El | { raw: string })[] = [];

  constructor(readonly name: string) {}

  /** Sets one or many attributes. Numbers are stringified, undefined/null skipped. */
  attr(name: string | Record<string, unknown>, value?: unknown): this {
    const entries: [string, unknown][] =
      typeof name === "string" ? [[name, value]] : Object.entries(name);
    for (const [key, val] of entries) {
      if (val === undefined || val === null) continue;
      this.attrs[key] = String(val);
    }
    return this;
  }

  move(x: number, y: number): this {
    return this.attr({ x, y });
  }

  center(cx: number, cy: number): this {
    return this.attr({ cx, cy });
  }

  size(width: number, height: number): this {
    return this.attr({ width, height });
  }

  radius(r: number): this {
    return this.attr({ rx: r, ry: r });
  }

  fill(color: string): this {
    return this.attr({ fill: color });
  }

  stroke(stroke: string | { color: string; width?: number; opacity?: number }): this {
    if (typeof stroke === "string") return this.attr({ stroke });
    return this.attr({
      stroke: stroke.color,
      "stroke-width": stroke.width,
      "stroke-opacity": stroke.opacity,
    });
  }

  opacity(value: number): this {
    return this.attr({ opacity: value });
  }

  /** Appends a child element. */
  add(child: El): this {
    this.children.push(child);
    return this;
  }

  /** Appends a nested element by tag name (used for defs, gradients, filters). */
  element(name: string): El {
    const child = new El(name);
    this.children.push(child);
    return child;
  }

  /** Sets typography attributes. */
  font(font: { size?: number | string; family?: string; weight?: string | number }): this {
    return this.attr({
      "font-size": font.size,
      "font-family": font.family,
      "font-weight": font.weight,
    });
  }

  /** Appends escaped text content. */
  textContent(value: string): this {
    this.children.push({ raw: escapeXml(value) });
    return this;
  }

  toString(): string {
    const attrs = Object.entries(this.attrs)
      .map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
      .join("");
    const body = this.children
      .map((child) => (child instanceof El ? child.toString() : child.raw))
      .join("");
    if (body === "" && VOID_ELEMENTS.has(this.name)) return `<${this.name}${attrs}/>`;
    return `<${this.name}${attrs}>${body}</${this.name}>`;
  }
}

/** Root `<svg>` element with shape helpers. */
export class Svg extends El {
  #defs?: El;

  constructor() {
    super("svg");
  }

  viewbox(x: number, y: number, width: number, height: number): this {
    return this.attr({ viewBox: `${x} ${y} ${width} ${height}` });
  }

  defs(): El {
    if (!this.#defs) {
      this.#defs = new El("defs");
      this.children.push(this.#defs);
    }
    return this.#defs;
  }

  rect(width: number, height: number): El {
    return this.element("rect").size(width, height);
  }

  circle(diameter: number): El {
    return this.element("circle").attr({ r: diameter / 2 });
  }

  line(x1: number, y1: number, x2: number, y2: number): El {
    return this.element("line").attr({ x1, y1, x2, y2 });
  }

  image(href: string): El {
    return this.element("image").attr({ href });
  }

  /** Creates a `<text>` element; the callback form builds `<tspan>` rows. */
  text(value: string | ((add: { tspan: (line: string) => El }) => void)): El {
    const text = this.element("text");
    if (typeof value === "function") {
      value({ tspan: (line) => text.element("tspan").textContent(line) });
      return text;
    }
    return text.textContent(value);
  }
}
