import { ImageResponse } from "next/og";
import { AppIconArt } from "./icon-art";

// Served at /icon/192 and /icon/512; also the browser-tab icon. Full-bleed artwork with the shirt
// inside the central safe zone, so the same images work as "maskable" icons on Android.
export function generateImageMetadata() {
  return [192, 512].map((pixels) => ({
    id: String(pixels),
    size: { width: pixels, height: pixels },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const pixels = Number(await id);
  return new ImageResponse(<AppIconArt size={pixels} />, { width: pixels, height: pixels });
}
