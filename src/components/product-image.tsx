import { cn } from "@/lib/utils";

/**
 * Product image with a neutral fallback. Photos fill the frame; vector
 * illustrations (.svg placeholders) are shown whole with padding.
 *
 * Uses a plain <img> because admins may point products at any HTTPS image
 * host; next/image would require each host to be allow-listed in next.config.
 */
export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const illustration = src?.toLowerCase().split("?")[0].endsWith(".svg");
  return (
    <div className={cn("flex items-center justify-center overflow-hidden rounded-md bg-surface-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={cn("h-full w-full", illustration ? "object-contain p-3" : "object-cover")}
        />
      ) : (
        <span className="text-xs text-muted">No image</span>
      )}
    </div>
  );
}
