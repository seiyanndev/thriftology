// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { findBrand, findSize, parseTagText } from "../src/lib/tag-parse.ts";

test("reads a typical neck label", () => {
  assert.deepEqual(parseTagText("THE NORTH FACE\nSIZE M\n100% POLYESTER\nMADE IN VIETNAM"), { brand: "The North Face", size: "M" });
});

test("matches brands across OCR's broken spacing and punctuation", () => {
  assert.equal(findBrand("THENORTH FACE"), "The North Face");
  assert.equal(findBrand("LEVI S\nSTRAUSS & CO"), "Levi's");
  assert.equal(findBrand("Tommy\nHilfiger"), "Tommy Hilfiger");
});

test("tolerates one misread letter in a long brand name", () => {
  assert.equal(findBrand("PATAG0NIA"), "Patagonia");
  assert.equal(findBrand("CARHARIT"), "Carhartt");
});

test("prefers the longer brand name when both match", () => {
  assert.equal(findBrand("POLO RALPH LAUREN"), "Polo Ralph Lauren");
});

test("short brands must stand alone, so words that contain them don't count", () => {
  assert.equal(findBrand("LONG SLEEVE TEE\nWASH COLD"), null);
  assert.equal(findBrand("GAPPED HEM"), null);
  assert.equal(findBrand("GAP\nKIDS"), "Gap");
  assert.equal(findBrand("H&M\nDIVIDED"), "H&M");
});

test("guesses no brand when none from the list appears", () => {
  assert.equal(findBrand("HANDMADE WITH LOVE\n100% COTTON"), null);
});

test("reads labelled sizes in several languages", () => {
  assert.equal(findSize("Size: xl"), "XL");
  assert.equal(findSize("TALLA M"), "M");
  assert.equal(findSize("SIZE 10"), "10");
  assert.equal(findSize("SZ 2XL"), "2XL");
});

test("reads jeans waist and length", () => {
  assert.equal(findSize("W32 L30"), "W32 L30");
  assert.equal(findSize("W 34 L 32"), "W34 L32");
  assert.equal(findSize("32W 30L"), "W32 L30");
  assert.equal(findSize("STYLE 501\n33 X 32"), "W33 L32");
});

test("reads regional sizes", () => {
  assert.equal(findSize("US 9.5\nEU 43"), "US 9.5");
});

test("reads a line that is only a size", () => {
  assert.equal(findSize("MEDIUM WEIGHT\nL/G\nRN 12345"), "L");
  assert.equal(findSize("M (40)"), "M");
});

test("doesn't mistake ordinary words for sizes", () => {
  assert.equal(findSize("MADE IN USA\nMACHINE WASH\nSMALL BATCH"), null);
});

test("picks the most confident logo and uses the list's spelling", async () => {
  const { pickLogoBrand } = await import("../src/lib/tag-parse.ts");
  assert.deepEqual(pickLogoBrand([{ name: "Nike", score: 0.62 }, { name: "The North Face, Inc.", score: 0.91 }]), { name: "The North Face", score: 0.91 });
  assert.deepEqual(pickLogoBrand([{ name: "levi's", score: 0.8 }]), { name: "Levi's", score: 0.8 });
});

test("keeps Vision's name for brands that aren't on the list", async () => {
  const { pickLogoBrand } = await import("../src/lib/tag-parse.ts");
  assert.deepEqual(pickLogoBrand([{ name: "Kith ", score: 0.88 }]), { name: "Kith", score: 0.88 });
});

test("ignores weak logo guesses", async () => {
  const { pickLogoBrand } = await import("../src/lib/tag-parse.ts");
  assert.equal(pickLogoBrand([{ name: "Adidas", score: 0.4 }]), null);
  assert.equal(pickLogoBrand([]), null);
});

test("a confident logo beats the tag text; otherwise the tag text wins", async () => {
  const { chooseBrand } = await import("../src/lib/tag-parse.ts");
  assert.equal(chooseBrand({ name: "Nike", score: 0.9 }, "Adidas"), "Nike");
  assert.equal(chooseBrand({ name: "Nike", score: 0.65 }, "Adidas"), "Adidas");
  assert.equal(chooseBrand({ name: "Nike", score: 0.65 }, null), "Nike");
  assert.equal(chooseBrand(null, "Uniqlo"), "Uniqlo");
  assert.equal(chooseBrand(null, null), null);
});
