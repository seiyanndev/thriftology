/** The scan dialog's photo limit, matching the database's. */
export const MAX_PHOTOS = 4;

const MAX_SOURCE_BYTES = 8 * 1024 * 1024;

/** Enough detail for tags and logos (and later, identification) while keeping uploads well under 1 MB. */
const MAX_PHOTO_EDGE = 1600;

/** Decodes a photo and re-encodes it as a JPEG data URL no larger than MAX_PHOTO_EDGE. */
function toCompressedDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext("2d");
      if (!context) return reject(new Error("Could not process the selected photo."));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read the selected photo."));
    };
    image.src = url;
  });
}

/**
 * Checks and resizes chosen files. Throws an Error whose message is ready to show the user.
 * `slots` is how many more photos the item can take.
 */
export async function preparePhotos(files: File[], slots: number): Promise<string[]> {
  if (files.length > slots) {
    throw new Error(slots === 1 ? "There's room for 1 more photo." : `There's room for ${slots} more photos (${MAX_PHOTOS} per item).`);
  }
  if (files.some((file) => file.size > MAX_SOURCE_BYTES)) throw new Error("Each photo must be 8 MB or smaller.");
  try {
    return await Promise.all(files.map(toCompressedDataUrl));
  } catch {
    throw new Error("One of those photos could not be opened. Please try another image.");
  }
}

/** A smaller JPEG copy of a photo, for sending to logo detection (1024 px is plenty for logos). */
export function shrinkDataUrl(dataUrl: string, maxEdge = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext("2d");
      if (!context) return resolve(dataUrl);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => reject(new Error("Could not read the photo."));
    image.src = dataUrl;
  });
}
