export function ProductImage({ src, className = "" }: { src: string; className?: string }) {
  return (
    <div
      className={`product-image ${className}`}
      role="img"
      aria-label="Clothing item photo"
      style={{ backgroundImage: `url("${src}")` }}
    />
  );
}
