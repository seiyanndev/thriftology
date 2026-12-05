"use client";

import { ArrowRight, Bookmark, Camera, Check, Loader2, ScanLine, ScanText, Sparkles, Upload, X } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from "react";
import { detectLogos, type LogoCheck } from "@/lib/api";
import { MAX_PHOTOS, preparePhotos, shrinkDataUrl } from "@/lib/photos";
import { itemCategories } from "@/lib/sample-data";
import { chooseBrand, type LogoMatch, pickLogoBrand } from "@/lib/tag-parse";
import { readTags } from "@/lib/tag-reader";
import type { InventoryItem, ItemDraft } from "@/lib/types";
import { type PhotoEntry, PhotoStrip } from "./PhotoStrip";

/** What the photos told us: from the logo check (Google Cloud Vision) and the tag text (on-device OCR). */
type Findings = {
  brand: string | null;
  size: string | null;
  /** Readable lines of tag text, offered as "use as brand" chips. */
  lines: string[];
  logo: LogoMatch | null;
  logoStatus: LogoCheck["status"];
};

type TagReadState =
  | { status: "idle" }
  | { status: "reading"; done: number; total: number }
  | { status: "done"; found: Findings }
  | { status: "failed" };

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

const newEntry = (dataUrl: string): PhotoEntry => ({ key: crypto.randomUUID(), src: dataUrl, photo: { dataUrl } });

const entriesFromItem = (item: InventoryItem): PhotoEntry[] =>
  item.photos.map((photo) => ({ key: photo.id, src: photo.url, photo: { id: photo.id } }));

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
  const [photos, setPhotos] = useState<PhotoEntry[]>(() => (editing ? entriesFromItem(editing) : []));
  const [step, setStep] = useState<"capture" | "details">(editing ? "details" : "capture");
  const [demoResult, setDemoResult] = useState(false);
  const [form, setForm] = useState(editing ? formFromItem(editing) : emptyForm);
  const categoryOptions = editing && !itemCategories.includes(editing.category) ? [...itemCategories, editing.category] : itemCategories;
  const [error, setError] = useState("");
  const [tagRead, setTagRead] = useState<TagReadState>({ status: "idle" });
  // Each read gets a number; a newer read, or closing the dialog, makes older ones stop and stay quiet.
  const readRun = useRef(0);
  const hasNewPhotos = photos.some((entry) => "dataUrl" in entry.photo);

  useEffect(() => () => {
    readRun.current = -1;
  }, []);

  /**
   * In the background: checks the first two new photos for logos (Google Cloud Vision) while reading
   * the tag text on the device, then fills brand and size if they're still empty.
   */
  const startTagRead = () => {
    const dataUrls = photos.flatMap((entry) => ("dataUrl" in entry.photo ? [entry.photo.dataUrl] : []));
    if (!dataUrls.length) return;
    const run = ++readRun.current;
    const stale = () => readRun.current !== run;
    setTagRead({ status: "reading", done: 0, total: dataUrls.length });

    const logoCheck: Promise<LogoCheck> = Promise.all(dataUrls.slice(0, 2).map((dataUrl) => shrinkDataUrl(dataUrl)))
      .then(detectLogos)
      .catch(() => ({ status: "error", logos: [] }));
    const tagText = readTags(dataUrls, (done, total) => !stale() && setTagRead({ status: "reading", done, total }), stale).catch(() => null);

    Promise.all([tagText, logoCheck]).then(([tags, logos]) => {
      if (stale()) return;
      if (!tags && logos.status !== "ok") {
        setTagRead({ status: "failed" });
        return;
      }
      const logo = pickLogoBrand(logos.logos);
      const found: Findings = {
        brand: chooseBrand(logo, tags?.brand ?? null),
        size: tags?.size ?? null,
        lines: tags?.lines ?? [],
        logo,
        logoStatus: logos.status,
      };
      setTagRead({ status: "done", found });
      setForm((current) => ({
        ...current,
        brand: current.brand.trim() || !found.brand ? current.brand : found.brand,
        size: current.size.trim() || !found.size ? current.size : found.size,
      }));
    });
  };

  const updateField = (field: keyof typeof emptyForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: event.target.value });

  /** Capture step: the chosen files replace any picked so far ("tap to change"). */
  const replacePhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    setError("");
    preparePhotos(files, MAX_PHOTOS)
      .then((dataUrls) => setPhotos(dataUrls.map(newEntry)))
      .catch((caught: Error) => setError(caught.message));
  };

  /** Details step: added files go after the existing photos. */
  const addPhotos = (files: File[]) => {
    setError("");
    preparePhotos(files, MAX_PHOTOS - photos.length)
      .then((dataUrls) => setPhotos((current) => [...current, ...dataUrls.map(newEntry)].slice(0, MAX_PHOTOS)))
      .catch((caught: Error) => setError(caught.message));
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
    startTagRead();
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
        photos: photos.map((entry) => entry.photo),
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
              <input type="file" accept="image/*" capture="environment" multiple onChange={replacePhotos} />
              {photos.length > 0 ? (
                <div className="photo-previews">
                  {photos.map((entry, index) => entry.src && <Image src={entry.src} alt={`Selected item photo ${index + 1}`} width={70} height={87} unoptimized key={entry.key} />)}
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
            <div className="modal-footnote"><ScanText size={14} /> Brand and size are read from your tag photos on this device. Photos are resized, then stored privately in your account.</div>
          </>
        ) : (
          <form onSubmit={submit}>
            {!editing && (
              <RecognitionNote
                demoResult={demoResult}
                tagRead={tagRead}
                onUseAsBrand={(text) => setForm((current) => ({ ...current, brand: text }))}
              />
            )}
            <PhotoStrip entries={photos} onChange={setPhotos} onAddFiles={addPhotos} disabled={saving} />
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
                <Check size={16} /> {saving ? (hasNewPhotos ? "Saving and uploading…" : "Saving…") : editing ? "Save changes" : "Save to inventory"}
              </button>
            </div>
            <div className="modal-footnote"><Bookmark size={14} /> Saved to your Thriftology account.</div>
          </form>
        )}
      </section>
    </div>
  );
}

/** What the dialog knows about the item so far: a sample, tags being read, or what the tags said. */
function RecognitionNote({
  demoResult,
  tagRead,
  onUseAsBrand,
}: {
  demoResult: boolean;
  tagRead: TagReadState;
  onUseAsBrand: (text: string) => void;
}) {
  if (demoResult) {
    return <div className="recognition-note"><Sparkles size={16} /><span>Sample result · edit any field before saving.</span></div>;
  }
  if (tagRead.status === "reading") {
    const current = Math.min(tagRead.done + 1, tagRead.total);
    return (
      <div className="recognition-note" role="status">
        <Loader2 size={16} className="spin" />
        <span>Checking logos and reading your tags… photo {current} of {tagRead.total}. You can start typing meanwhile.</span>
      </div>
    );
  }
  if (tagRead.status === "done") {
    const { brand, size, lines, logo, logoStatus } = tagRead.found;
    const brandFromLogo = Boolean(brand && logo && brand === logo.name);
    const found = [
      brand && <>brand <strong>{brand}</strong>{brandFromLogo && logo ? ` (logo, ${Math.round(logo.score * 100)}% sure)` : " (tag)"}</>,
      size && <>size <strong>{size}</strong></>,
    ].filter(Boolean);
    return (
      <div className="recognition-note recognition-note-stacked" role="status">
        <div className="recognition-note-line">
          <ScanText size={16} />
          <span>
            {found.length
              ? <>Found: {found.map((part, index) => <span key={index}>{index > 0 && " · "}{part}</span>)}. Check before saving.</>
              : lines.length
                ? "No logo recognised, and the tag text has no brand or size it knows."
                : "No logo or tag text found. Fill the frame with the logo or tag, in good light."}
          </span>
        </div>
        {logoStatus === "limited" && (
          <small className="recognition-note-aside">Logo check paused: this month&apos;s or today&apos;s free limit is used up. Tag reading still works.</small>
        )}
        {lines.length > 0 && (
          <div className="tag-text">
            <small>Text on your tags · tap to use as the brand</small>
            <div className="tag-text-chips">
              {lines.map((line) => (
                <button type="button" key={line} className="tag-chip" onClick={() => onUseAsBrand(line)}>{line}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
  if (tagRead.status === "failed") {
    return <div className="recognition-note"><Camera size={16} /><span>Couldn&apos;t read the tags this time. Enter what you know.</span></div>;
  }
  return <div className="recognition-note"><Camera size={16} /><span>Photos added · enter what you know.</span></div>;
}
