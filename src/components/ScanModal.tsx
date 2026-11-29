"use client";

import { ArrowRight, Bookmark, Camera, Check, ScanLine, Sparkles, Upload, X } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { itemCategories } from "@/lib/sample-data";
import type { InventoryItem, ItemDraft } from "@/lib/types";

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

const emptyForm = {
  brand: "",
  name: "",
  category: "Outerwear",
  color: "",
  size: "",
  boughtPrice: "",
  askingPrice: "",
};

const sampleResult: typeof emptyForm = {
  brand: "The North Face",
  name: "Retro Nuptse 700 Puffer",
  category: "Outerwear",
  color: "Forest green",
  size: "L",
  boughtPrice: "950",
  askingPrice: "4850",
};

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

function formFromItem(item: InventoryItem): typeof emptyForm {
  return {
    brand: item.brand,
    name: item.name,
    category: item.category,
    color: item.color ?? "",
    size: item.size ?? "",
    boughtPrice: String(item.boughtPrice),
    askingPrice: String(item.askingPrice),
  };
}

export function ScanModal({
  onClose,
  onSave,
  editing,
}: {
  onClose: () => void;
  /** Saves to the API; a rejected promise's message is shown in the dialog. */
  onSave: (draft: ItemDraft) => Promise<void>;
  /** When set, the dialog opens straight on the details form to edit this item. */
  editing?: InventoryItem;
}) {
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [step, setStep] = useState<"capture" | "details">(editing ? "details" : "capture");
  const [demoResult, setDemoResult] = useState(false);
  const [form, setForm] = useState(editing ? formFromItem(editing) : emptyForm);
  const categoryOptions = editing && !itemCategories.includes(editing.category) ? [...itemCategories, editing.category] : itemCategories;
  const [error, setError] = useState("");

  const updateField = (field: keyof typeof emptyForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: event.target.value });

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (files.length > MAX_PHOTOS) {
      setError(`Choose up to ${MAX_PHOTOS} photos at a time.`);
      return;
    }
    if (files.some((file) => file.size > MAX_PHOTO_BYTES)) {
      setError("Each photo must be 8 MB or smaller.");
      return;
    }
    setError("");
    Promise.all(files.map(toCompressedDataUrl))
      .then(setPhotos)
      .catch(() => setError("One of those photos could not be opened. Please try another image."));
  };

  const showSampleResult = () => {
    setDemoResult(true);
    setForm(sampleResult);
    setStep("details");
  };

  const reviewPhotos = () => {
    setDemoResult(false);
    setError("");
    setStep("details");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const boughtPrice = Number(form.boughtPrice);
    const askingPrice = Number(form.askingPrice);
    if (!form.brand.trim() || !form.name.trim() || !Number.isFinite(boughtPrice) || boughtPrice < 0 || !Number.isFinite(askingPrice) || askingPrice < 0) {
      setError("Add a brand, item name, and valid purchase and asking prices.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave({
        brand: form.brand.trim(),
        name: form.name.trim(),
        category: form.category,
        color: form.color.trim() || null,
        size: form.size.trim() || null,
        boughtPrice,
        askingPrice,
        photos: editing ? [] : photos,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="scan-modal" role="dialog" aria-modal="true" aria-labelledby="scan-title">
        <div className="modal-header">
          <div className="modal-title-mark"><ScanLine size={19} /></div>
          <div><span className="section-kicker">{editing ? "UPDATE A FIND" : "A NEW FIND"}</span><h2 id="scan-title">{editing ? "Edit item" : step === "capture" ? "Scan an item" : "Add item details"}</h2></div>
          <button className="icon-button modal-close" onClick={onClose} disabled={saving} aria-label="Close scan dialog"><X size={19} /></button>
        </div>
        {step === "capture" ? (
          <>
            <p className="modal-intro">Capture a few details now. You can add more photos and identification tools as they become available.</p>
            <label className="upload-zone">
              <input type="file" accept="image/*" capture="environment" multiple onChange={handleFiles} />
              {photos.length > 0 ? (
                <div className="photo-previews">
                  {photos.map((photo, index) => <Image src={photo} alt={`Selected item photo ${index + 1}`} width={70} height={87} unoptimized key={`${index}-${photo.slice(0, 20)}`} />)}
                  <span><Check size={14} /> {photos.length} {photos.length === 1 ? "photo" : "photos"} added · tap to change</span>
                </div>
              ) : (
                <>
                  <div className="upload-icon"><Camera size={21} /></div>
                  <strong>Take a photo or upload images</strong>
                  <span>Front, logo, and tags work best · up to {MAX_PHOTOS} photos</span>
                  <span className="upload-choose"><Upload size={14} /> Choose photos</span>
                </>
              )}
            </label>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions capture-actions">
              <button className="text-button demo-link" onClick={showSampleResult}><Sparkles size={15} /> Try a sample result</button>
              <button className="primary-button" onClick={reviewPhotos} disabled={photos.length === 0}>Add details <ArrowRight size={15} /></button>
            </div>
            <div className="modal-footnote"><Sparkles size={14} /> AI identification isn&apos;t connected yet. Photos are resized, then stored privately in your account.</div>
          </>
        ) : (
          <form onSubmit={submit}>
            {!editing && (
              <div className="recognition-note">
                {demoResult ? <Sparkles size={16} /> : <Camera size={16} />}
                <span>{demoResult ? "Sample result · edit any field before saving." : "Photos added · AI identification isn’t connected yet. Enter what you know."}</span>
              </div>
            )}
            <div className="form-grid">
              <label>Brand<input required value={form.brand} onChange={updateField("brand")} placeholder="e.g. Patagonia" /></label>
              <label>Item name<input required value={form.name} onChange={updateField("name")} placeholder="e.g. Retro fleece jacket" /></label>
              <label>Category<select value={form.category} onChange={updateField("category")}>{categoryOptions.map((name) => <option key={name}>{name}</option>)}</select></label>
              <label>Color<input value={form.color} onChange={updateField("color")} placeholder="e.g. Navy blue" /></label>
              <label>Size<input value={form.size} onChange={updateField("size")} placeholder="e.g. M" /></label>
              <label>Purchase price <span>(₱)</span><input required type="number" min="0" step="1" value={form.boughtPrice} onChange={updateField("boughtPrice")} placeholder="0" /></label>
              <label className="full-field">Suggested asking price <span>(₱)</span><input required type="number" min="0" step="1" value={form.askingPrice} onChange={updateField("askingPrice")} placeholder="0" /></label>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              {editing ? (
                <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
              ) : (
                <button type="button" className="secondary-button" onClick={() => setStep("capture")} disabled={saving}>Back</button>
              )}
              <button type="submit" className="primary-button" disabled={saving}>
                <Check size={16} /> {saving ? (photos.length && !editing ? "Saving and uploading…" : "Saving…") : editing ? "Save changes" : "Save to inventory"}
              </button>
            </div>
            <div className="modal-footnote"><Bookmark size={14} /> Saved to your Thriftology account.</div>
          </form>
        )}
      </section>
    </div>
  );
}
