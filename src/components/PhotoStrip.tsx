"use client";

import { ChevronLeft, ChevronRight, ImageOff, Plus, X } from "lucide-react";
import Image from "next/image";
import type { ChangeEvent } from "react";
import { MAX_PHOTOS } from "@/lib/photos";
import type { DraftPhoto } from "@/lib/types";

/** A photo in the strip: already saved (src is its viewing link, maybe null) or new (src is its data URL). */
export type PhotoEntry = { key: string; src: string | null; photo: DraftPhoto };

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
};

/** An item's photos in display order, with remove, move left and right, and add. The first is the cover. */
export function PhotoStrip({
  entries,
  onChange,
  onAddFiles,
  disabled,
}: {
  entries: PhotoEntry[];
  onChange: (entries: PhotoEntry[]) => void;
  onAddFiles: (files: File[]) => void;
  disabled?: boolean;
}) {
  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (files.length) onAddFiles(files);
  };

  return (
    <div className="photo-strip-field">
      <span className="photo-strip-label">
        Photos <small>{entries.length} of {MAX_PHOTOS} · the first is the cover</small>
      </span>
      <ul className="photo-strip" aria-label="Item photos">
        {entries.map((entry, index) => (
          <li key={entry.key} className="photo-tile">
            {entry.src ? (
              <Image src={entry.src} alt={`Photo ${index + 1}`} width={78} height={98} unoptimized />
            ) : (
              <div className="photo-tile-missing" role="img" aria-label={`Photo ${index + 1} (preview unavailable)`}>
                <ImageOff size={18} />
              </div>
            )}
            {index === 0 && <span className="photo-tile-cover">Cover</span>}
            <button
              type="button"
              className="photo-tile-remove"
              onClick={() => onChange(entries.filter((other) => other.key !== entry.key))}
              disabled={disabled}
              aria-label={`Remove photo ${index + 1}`}
            >
              <X size={12} />
            </button>
            <div className="photo-tile-moves">
              <button
                type="button"
                onClick={() => onChange(move(entries, index, index - 1))}
                disabled={disabled || index === 0}
                aria-label={`Move photo ${index + 1} earlier`}
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => onChange(move(entries, index, index + 1))}
                disabled={disabled || index === entries.length - 1}
                aria-label={`Move photo ${index + 1} later`}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </li>
        ))}
        {entries.length < MAX_PHOTOS && (
          <li>
            <label className={`photo-tile-add ${disabled ? "photo-tile-add-disabled" : ""}`}>
              <input type="file" accept="image/*" multiple onChange={addFiles} disabled={disabled} />
              <Plus size={18} />
              <span>Add</span>
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}
