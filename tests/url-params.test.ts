import { deepStrictEqual, ok } from "node:assert";
import { test } from "vite-plus/test";
import { optionsFromQuery } from "../src/utils/url-params.ts";
import { getCardDimensions } from "../src/utils/dimensions.ts";

test("optionsFromQuery - empty query falls back to defaults", () => {
  deepStrictEqual(optionsFromQuery(""), null);
  deepStrictEqual(optionsFromQuery("?"), null);
});

test("optionsFromQuery - format selects the layout", () => {
  const opts = optionsFromQuery("?format=badge&title=Build");
  ok(opts);
  deepStrictEqual(opts.generateType, "badge");
  deepStrictEqual(opts.title, "Build");
  deepStrictEqual(getCardDimensions(opts), { width: 400, height: 120 });
});

test("optionsFromQuery - same flag names as the CLI map to nested options", () => {
  const opts = optionsFromQuery(
    "?title=Hello&desc=one%0Atwo&bg-color=%23ff0000&gradient-end=%2300ff00" +
      "&border-width=4&title-font-size=40&valign=top&uppercase=true",
  );
  ok(opts);
  deepStrictEqual(opts.title, "Hello");
  deepStrictEqual(opts.description, "one\ntwo");
  deepStrictEqual(opts.background.color, "#ff0000");
  deepStrictEqual(opts.background.gradientEnd, "#00ff00");
  deepStrictEqual(opts.border.width, 4);
  deepStrictEqual(opts.titleFont.fontSize, 40);
  deepStrictEqual(opts.verticalAlign, "top");
  deepStrictEqual(opts.titleFont.uppercase, true);
});

test("optionsFromQuery - unknown params are ignored, not fatal", () => {
  const opts = optionsFromQuery("?title=Hi&not-a-field=1");
  ok(opts);
  deepStrictEqual(opts.title, "Hi");
  deepStrictEqual("notAField" in opts, false);
});
