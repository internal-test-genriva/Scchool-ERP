import Image from "next/image";
import logo from "@/assets/logo.png";

/**
 * Single source of truth for the ERP brand mark.
 *
 * Imported statically so Next.js can:
 *   - hash the file path (long-cache it forever)
 *   - serve a width-appropriate optimised version (AVIF / WebP)
 *   - inline width/height to prevent layout shift
 *
 * Used in: Sidebar, MobileNav, login page, public landing.
 * Update `src/assets/logo.png` to change the brand mark everywhere.
 */
export function BrandLogo({
  size,
  width,
  height,
  className,
  priority = false,
}: {
  /** Shorthand for a square logo. Use `width` + `height` separately for wordmarks. */
  size?: number;
  /** Pixel width. Falls back to `size` if not set. */
  width?: number;
  /** Pixel height. Falls back to `size` if not set. */
  height?: number;
  className?: string;
  /** Set true above the fold (sidebar, login left panel) to preload it. */
  priority?: boolean;
}) {
  const w = width ?? size ?? 36;
  const h = height ?? size ?? 36;
  return (
    <Image
      src={logo}
      alt="School ERP logo"
      width={w}
      height={h}
      priority={priority}
      className={className}
      // object-contain preserves the source aspect ratio inside the box —
      // a wide wordmark with `width=200 height=56` renders at full width
      // without distortion.
      style={{ width: w, height: h, objectFit: "contain" }}
    />
  );
}
