import { Shirt } from "lucide-react";

/** A photo as a cover-fit background, or a placeholder when there's no photo (or its link failed). */
export function ProductImage({ src, className = "" }: { src?: string | null; className?: string }) {
  if (!src) {
    return (
      <div className={`product-image product-image-empty ${className}`} role="img" aria-label="No photo yet">
        <Shirt size={26} strokeWidth={1.5} />
      </div>
    );
  }
  return (
    <div
      className={`product-image ${className}`}
      role="img"
      aria-label="Clothing item photo"
      style={{ backgroundImage: `url("${src}")` }}
    />
  );
}
