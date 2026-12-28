export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80';

/**
 * Rewrite supported Unsplash image URLs for optimal width, quality, and WebP format.
 */
export function optimizeImageUrl(url, { width = 900, quality = 78 } = {}) {
  if (!url || typeof url !== 'string') return FALLBACK_IMAGE;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('images.unsplash.com')) {
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', String(quality));
      return parsed.toString();
    }
    return url;
  } catch {
    return url;
  }
}

/**
 * Build responsive srcSet string for Unsplash URLs to reduce mobile bandwidth.
 */
export function buildImageSrcSet(url) {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) {
    return undefined;
  }
  const widths = [480, 800, 1200];
  return widths
    .map((width) => `${optimizeImageUrl(url, { width, quality: width < 600 ? 72 : 80 })} ${width}w`)
    .join(', ');
}
