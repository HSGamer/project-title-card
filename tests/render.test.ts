import { ok } from "node:assert";
import { test } from "vite-plus/test";
import { generatePNGBuffer, generateSVGString } from "../src/utils/headless-export.ts";
import { getAllLayouts } from "../src/layouts/registry.ts";
import { getCardDimensions } from "../src/utils/dimensions.ts";
import { normalizeCardOptions } from "../src/utils/normalizer.ts";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];

/** Every variant of every registered layout, as normalizer-ready overrides. */
const VARIANTS: Record<string, Record<string, string[]>> = {
  card: { cardVariant: ["standard", "hero", "compact", "minimal", "split"] },
  widecard: { wideVariant: ["standard", "split", "centered", "minimal", "badge"] },
  widescreen: { layoutStyle: ["split", "banner", "centered", "hero", "minimal"] },
  badge: { badgeVariant: ["standard", "pill", "split", "status", "outline"] },
};

test("Generators - every layout variant renders to valid SVG and PNG", () => {
  for (const layout of getAllLayouts()) {
    const variants = VARIANTS[layout.id];
    ok(variants, `no variant sweep defined for layout ${layout.id}`);

    for (const [key, values] of Object.entries(variants)) {
      for (const value of values) {
        const options = normalizeCardOptions({
          generateType: layout.id,
          [key]: value,
          title: "Render Check",
          description: "line one\nline two",
        });

        const svg = generateSVGString(options);
        const dims = getCardDimensions(options);
        ok(
          svg.startsWith(`<svg`) && svg.includes(`width="${dims.width}"`),
          `${layout.id}/${value}: unexpected SVG root`,
        );
        ok(svg.includes("<title>"), `${layout.id}/${value}: missing <title>`);

        const png = generatePNGBuffer(options);
        ok(
          PNG_MAGIC.every((byte, i) => png[i] === byte),
          `${layout.id}/${value}: PNG magic bytes missing`,
        );
      }
    }
  }
});

test("Generators - user text is XML-escaped", () => {
  const options = normalizeCardOptions({
    generateType: "card",
    title: '<script>&"danger"</script>',
    description: "a & b",
  });
  const svg = generateSVGString(options);

  ok(!svg.includes("<script"), "raw markup from the title must not reach the SVG");
  ok(svg.includes("&lt;script&gt;"), "title should be escaped");
  ok(svg.includes("a &amp; b"), "description should be escaped");
});
