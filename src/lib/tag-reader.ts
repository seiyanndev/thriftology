import { parseTagText, type TagReading } from "./tag-parse";

export type { TagReading };

/**
 * Reads the text on the photos with Tesseract.js, entirely in the browser, and picks out a brand
 * and a size. Tesseract (and its English data, a few MB, cached after the first use) is loaded only
 * when this runs, so it never slows down the rest of the app.
 */
export async function readTags(
  photos: string[],
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<TagReading> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");
  const texts: string[] = [];
  try {
    for (const [index, photo] of photos.entries()) {
      if (isCancelled()) break;
      const { data } = await worker.recognize(photo);
      texts.push(data.text);
      onProgress(index + 1, photos.length);
    }
  } finally {
    await worker.terminate();
  }
  return parseTagText(texts.join("\n"));
}
