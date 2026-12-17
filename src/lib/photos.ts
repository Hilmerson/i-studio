import type { ImageMetadata } from 'astro';
import { createHash } from 'node:crypto';

/* všetky fotky zo src/photos — cesty v JSON manifestoch (/src/photos/kuchyne/img1.jpg) sa prekladajú cez túto mapu */
const all = import.meta.glob<{ default: ImageMetadata }>(
  '/src/photos/**/*.{jpg,jpeg,png,webp,avif,gif,tif,tiff,JPG,JPEG,PNG,WEBP,AVIF,GIF,TIF,TIFF}',
  { eager: true }
);

// Stable across gallery reordering and Astro asset hash changes.
export const photoIds = new Map(Object.entries(all).map(([path, mod]) =>
  [mod.default, 'p' + createHash('sha256').update(path).digest('hex').slice(0, 12)]
));

const manifests = import.meta.glob<{ photos?: { image: string }[] }>('/src/data/galerie/*.json', {
  eager: true,
});

export function galleryPhotos(category: string) {
  const manifest = manifests[`/src/data/galerie/${category}.json`];
  if (manifest) return (manifest.photos ?? []).map(entry => photo(entry.image))
    .filter((img): img is ImageMetadata => !!img);
  return Object.entries(all)
    .filter(([path]) => path.includes(`/photos/${category}/`))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([, mod]) => mod.default);
}

export function photo(path: string | undefined): ImageMetadata | undefined {
  if (!path) return undefined;
  const img = all[path]?.default;
  if (!img) console.warn(`[fotky] súbor sa nenašiel alebo má nepodporovaný formát: ${path}`);
  return img;
}
