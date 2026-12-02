import { ok, deepStrictEqual } from "node:assert";
import { render } from "preact";
import { test } from "vite-plus/test";
import { DynamicFieldRenderer } from "../src/components/fields/DynamicFieldRenderer.tsx";
import { ensureTestDom } from "./dom.ts";
import type { LayoutField } from "../src/layouts/types.ts";

ensureTestDom();

const fields: LayoutField[] = [
  {
    key: "title",
    label: "Title",
    type: "text",
    suggestions: [{ label: "Aurora", value: "Aurora" }],
    allowClear: true,
  },
  { key: "description", label: "Description", type: "textarea", rows: 2 },
  {
    key: "textAlign",
    label: "Align",
    type: "segmented",
    options: [
      { label: "Left", value: "left" },
      { label: "Right", value: "right" },
    ],
  },
  {
    key: "generateType",
    label: "Format",
    type: "select",
    options: [{ label: "Card", value: "card" }],
  },
  { key: "border.width", label: "Width", type: "slider", min: 0, max: 10, quickValues: [2] },
  { key: "image.show", label: "Show logo", type: "boolean" },
  { key: "background.color", label: "Color", type: "color", swatches: ["#ff0000"] },
  {
    key: "border.style",
    label: "Style",
    type: "select",
    group: "Border",
    options: [{ label: "Solid", value: "solid" }],
  },
];

const options: any = {
  title: "Aurora",
  description: "line",
  textAlign: "left",
  generateType: "card",
  border: { width: 2, style: "solid" },
  image: { show: true },
  background: { color: "#0f172a" },
};

test("Field - renders every field type from the declarative descriptors", () => {
  const host = document.createElement("div");
  const changes: [string, any][] = [];
  render(
    <DynamicFieldRenderer
      fields={fields}
      options={options}
      setOptions={(fn) => {
        const next = fn(options);
        for (const key of Object.keys(next)) {
          if (JSON.stringify(next[key]) !== JSON.stringify(options[key])) {
            changes.push([key, next[key]]);
          }
        }
        return next;
      }}
    />,
    host,
  );

  const html = host.innerHTML;
  for (const expected of [
    'type="text"',
    "<textarea",
    "<select",
    'type="range"',
    'type="number"',
    'type="checkbox"',
    'type="color"',
    "toggle toggle-primary",
    "background-color:#ff0000",
    ">Aurora</button>",
    ">Clear</button>",
    "<details",
    "Border",
  ]) {
    ok(html.includes(expected), `missing ${expected} in rendered fields`);
  }
});

test("Field - segmented option click writes the value at its nested path", () => {
  const host = document.createElement("div");
  let next: any = null;
  render(
    <DynamicFieldRenderer
      fields={fields}
      options={options}
      setOptions={(fn) => {
        next = fn(options);
        return next;
      }}
    />,
    host,
  );

  const right = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Right");
  ok(right, "expected the segmented 'Right' button");
  right.dispatchEvent(new (globalThis as any).window.Event("click", { bubbles: true }));
  deepStrictEqual(next?.textAlign, "right");
});
