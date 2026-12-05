// Turns OCR text from clothing labels into a brand and a size. Pure and dependency-free, so it can
// be tested directly with `node --test` (Node runs this .ts file with its built-in type stripping).

export type TagReading = { brand: string | null; size: string | null };

/** Brands common in thrift and resale, spelled as they should appear in the form. */
export const KNOWN_BRANDS = [
  "Abercrombie & Fitch", "Adidas", "American Eagle", "Arc'teryx", "Armani Exchange", "Asics", "Banana Republic",
  "Bench", "Billabong", "Burberry", "Calvin Klein", "Carhartt", "Champion", "Columbia", "Converse", "Cotton On",
  "Dickies", "Diesel", "Eddie Bauer", "Ellesse", "Fila", "Fjallraven", "Forever 21", "Gant", "Gap", "Giordano",
  "Guess", "H&M", "Helly Hansen", "Hollister", "Hugo Boss", "J.Crew", "Kappa", "L.L.Bean", "Lacoste", "Lee",
  "Levi's", "Mammut", "Mango", "Marks & Spencer", "Mizuno", "Muji", "New Balance", "Nike", "Oakley", "Old Navy",
  "Patagonia", "Penshoppe", "Polo Ralph Lauren", "Puma", "Quiksilver", "Ralph Lauren", "Reebok", "Stussy",
  "Supreme", "The North Face", "Timberland", "Tommy Hilfiger", "Umbro", "Under Armour", "Uniqlo", "Vans",
  "Wrangler", "Zara",
];

/** Letters and digits only, upper-case: "Levi's" → "LEVIS", "The North Face" → "THENORTHFACE". */
const squash = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Edit distance, capped: returns limit + 1 as soon as it's exceeded. */
function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > limit) return limit + 1;
    previous = current;
  }
  return previous[b.length];
}

/**
 * The brand named on the labels. Long brand names may match across OCR's broken spacing or with
 * one misread letter; short ones (Gap, Lee, H&M…) must stand alone as a word, so "SLEEVE" isn't "Lee".
 */
export function findBrand(text: string, brands: string[] = KNOWN_BRANDS): string | null {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const words = new Set(text.toUpperCase().split(/[^A-Z0-9&']+/).map(squash).filter(Boolean));
  const lineKeys = lines.map(squash);
  const allText = lineKeys.join("");

  // Longest names first, so "Polo Ralph Lauren" wins over "Ralph Lauren".
  const ordered = [...brands].sort((a, b) => squash(b).length - squash(a).length);

  for (const brand of ordered) {
    const key = squash(brand);
    if (key.length <= 4 ? words.has(key) || lineKeys.includes(key) : allText.includes(key)) return brand;
  }
  for (const brand of ordered) {
    const key = squash(brand);
    if (key.length >= 6 && lineKeys.some((line) => distance(line, key, 1) <= 1)) return brand;
  }
  return null;
}

const LETTER_SIZE = "(?:XXXS|XXS|XS|S|M|L|XL|XXL|XXXL|[2-6]XL|XXXXL)";
const SIZE_WORD = "(?:SIZE|SZ|TALLA|TAILLE|GR(?:O|Ö|OE)SSE|TAGLIA)";

/** The size printed on the labels, normalised ("size: m" → "M", "w 32 l 30" → "W32 L30"). */
export function findSize(text: string): string | null {
  const upper = text.toUpperCase().replace(/[|]/g, "I");

  // "SIZE M", "TALLA: XL", "SIZE 10", "SIZE 2XL"
  const labelled = upper.match(new RegExp(`\\b${SIZE_WORD}\\s*[:.\\-]?\\s*(${LETTER_SIZE}|\\d{1,2}(?:\\.5)?)\\b`));
  if (labelled) return labelled[1];

  // Jeans: "W32 L30", "W 32 L 30", "32W 30L", "32 X 30"
  const waistLength =
    upper.match(/\bW\s?(\d{2})\s*[\/X]?\s*L\s?(\d{2})\b/) ??
    upper.match(/\b(\d{2})\s?W\s*[\/X]?\s*(\d{2})\s?L\b/) ??
    upper.match(/\b(2[4-9]|3\d|4[0-4])\s?X\s?(2[6-9]|3[0-6])\b/);
  if (waistLength) return `W${waistLength[1]} L${waistLength[2]}`;

  // "US 10", "EU 42", "UK 8"
  const regional = upper.match(/\b(US|EU|UK)\s?(\d{1,2}(?:\.5)?)\b/);
  if (regional) return `${regional[1]} ${regional[2]}`;

  // A label line that is only a size: "M", "XL", "L/G", "M (40)"
  for (const line of upper.split(/\r?\n/).map((value) => value.trim())) {
    const alone = line.match(new RegExp(`^(${LETTER_SIZE})(?:\\s*[\\/(][A-Z0-9 )]{1,6})?$`));
    if (alone) return alone[1];
  }
  return null;
}

export function parseTagText(text: string, brands: string[] = KNOWN_BRANDS): TagReading {
  return { brand: findBrand(text, brands), size: findSize(text) };
}

/** A logo Google Cloud Vision found in a photo, with its confidence (0–1). */
export type LogoMatch = { name: string; score: number };

/** Logos below this confidence are ignored: Vision's weak guesses are often wrong. */
export const MIN_LOGO_SCORE = 0.6;

/**
 * The most confident logo across all photos, named with the list's spelling when it's a known brand
 * ("The North Face, Inc." → "The North Face"), or Vision's own name otherwise.
 */
export function pickLogoBrand(logos: LogoMatch[], brands: string[] = KNOWN_BRANDS): LogoMatch | null {
  const best = logos
    .filter((logo) => logo.score >= MIN_LOGO_SCORE && logo.name.trim())
    .sort((a, b) => b.score - a.score)[0];
  if (!best) return null;
  const key = squash(best.name);
  const known = [...brands]
    .sort((a, b) => squash(b).length - squash(a).length)
    .find((brand) => key === squash(brand) || (squash(brand).length >= 4 && key.startsWith(squash(brand))));
  return { name: known ?? best.name.trim(), score: best.score };
}

/**
 * Chooses between the logo and the tag text. A confident logo wins; otherwise a brand read from the
 * tag text (which matched the list) is preferred over a less certain logo.
 */
export function chooseBrand(logo: LogoMatch | null, tagBrand: string | null): string | null {
  if (logo && logo.score >= 0.75) return logo.name;
  return tagBrand ?? logo?.name ?? null;
}
