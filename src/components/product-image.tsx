import { cn } from "@/lib/utils";

/**
 * Product image with a neutral fallback. Uses a plain <img> because admins may
 * point products at any HTTPS image host; next/image would require each host
 * to be allow-listed in next.config.
 */
export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center overflow-hidden rounded-md bg-surface-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-contain p-3" loading="lazy" />
      ) : (
        <span className="text-xs text-muted">No image</span>
      )}
    </div>
  );
}
