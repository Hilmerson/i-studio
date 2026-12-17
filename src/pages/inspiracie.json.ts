import { getImage } from 'astro:assets';
import { categories } from '../data/site';
import { galleryPhotos, photoIds } from '../lib/photos';
import { projekty } from '../lib/projekty';

// Only reference published photos. Reuse the exact gallery WebP sizes.
export async function GET() {
  const groups = [
    ...categories.map(c => ({ title: c.title, photos: galleryPhotos(c.slug) })),
    ...projekty.map(p => ({ title: p.nazov, photos: p.fotky })),
  ];
  const entries = await Promise.all(groups.flatMap(({ title, photos }) => photos.map(async src => {
    const id = photoIds.get(src);
    if (!id) throw new Error('Fotografia nemá ID: ' + src.src);
    const thumb = await getImage({ src, width: 420, format: 'webp', quality: 78 });
    const full = await getImage({ src, width: 1600, format: 'webp', quality: 80 });
    return [id, { title, thumb: thumb.src, full: full.src }];
  })));
  return Response.json(Object.fromEntries(entries));
}
