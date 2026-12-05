import { parseTagText, type TagReading } from "./tag-parse";

/** What the tags said: the brand and size picked out, plus the readable lines, for the user to see and use. */
export type TagResult = TagReading & { lines: string[] };

/** Short, readable lines worth showing: no noise, no duplicates, at most 10. */
function usefulLines(texts: string[]): string[] {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const line of texts.join("\n").split(/\r?\n/)) {
    const clean = line.replace(/\s+/g, " ").trim();
    const letters = clean.replace(/[^A-Za-z0-9]/g, "");
    if (letters.length < 2 || clean.length > 40 || seen.has(clean.toUpperCase())) continue;
    // Mostly symbols is OCR noise from fabric texture.
    if (letters.length / clean.length < 0.6) continue;
    seen.add(clean.toUpperCase());
    lines.push(clean);
    if (lines.length === 10) break;
  }
  return lines;
}

/**
 * Prepares a photo for OCR: greyscale, contrast stretched, and flipped to dark text on a light
 * background when the label is light-on-dark (common for woven neck labels).
 */
function prepareForOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return resolve(dataUrl);
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const data = pixels.data;

      const grey = new Uint8ClampedArray(data.length / 4);
      const histogram = new Array<number>(256).fill(0);
      let total = 0;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const value = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        grey[p] = value;
        histogram[value]++;
        total += value;
      }

      // Stretch between the 2nd and 98th percentiles, so washed-out photos get real contrast.
      const percentile = (share: number) => {
        let count = 0;
        for (let value = 0; value < 256; value++) {
          count += histogram[value];
          if (count >= grey.length * share) return value;
        }
        return 255;
      };
      const low = percentile(0.02);
      const high = Math.max(percentile(0.98), low + 1);
      const invert = total / grey.length < 110;

      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        let value = ((grey[p] - low) * 255) / (high - low);
        if (invert) value = 255 - value;
        data[i] = data[i + 1] = data[i + 2] = value;
      }
      context.putImageData(pixels, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => reject(new Error("Could not read the photo."));
    image.src = dataUrl;
  });
}

/**
 * Reads the text on the photos with Tesseract.js, entirely in the browser, and picks out a brand
 * and a size. First pass: prepared photos in "sparse text" mode, which looks for scattered text
 * anywhere in a picture (tags in photos, not pages). If that finds neither, a second pass reads
 * the original photos in the default mode. Tesseract and its English data (a few MB, cached after
 * the first use) load only when this runs.
 */
export async function readTags(
  photos: string[],
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<TagResult> {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng");
  const texts: string[] = [];
  let total = photos.length;
  let done = 0;
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    for (const photo of photos) {
      if (isCancelled()) break;
      const { data } = await worker.recognize(await prepareForOcr(photo));
      texts.push(data.text);
      onProgress(++done, total);
    }

    const firstPass = parseTagText(texts.join("\n"));
    if (!firstPass.brand && !firstPass.size && !isCancelled()) {
      total += photos.length;
      await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
      for (const photo of photos) {
        if (isCancelled()) break;
        const { data } = await worker.recognize(photo);
        texts.push(data.text);
        onProgress(++done, total);
      }
    }
  } finally {
    await worker.terminate();
  }

  return { ...parseTagText(texts.join("\n")), lines: usefulLines(texts) };
}
