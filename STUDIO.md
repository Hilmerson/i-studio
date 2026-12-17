# Moje štúdio

Run `npm run dev` and open `/studio`. The two illustrative kitchen scenes are separate from the real portfolio. The built-in image generation tool produced the originals. Sharp encoded the 1536 × 1024 WebPs at quality 94.

- `public/kuchyna-ostrov.webp` — island
- `public/kuchyna-linka.webp` — straight run

The masks in `src/lib/kitchen.ts` are specific to these pixels. Recheck both views and all three material regions after changing either image. Change the asset names for new versions because Websupport caches WebPs for a year.

## Board links

Only explicit saves write to localStorage (`i-studio:inspiracie:1`). No customer contact details are stored. A shared `/studio?vyber=…` link shows a snapshot without replacing the recipient's own board. Up to 24 dot-separated codes:

- `k1100` — layout, doors, wood and stone, in that order. Keep option indices stable and validation in `src/lib/board.ts` and `public/api/contact.php` in sync.
- `p` plus 12 hexadecimal characters — hash of the source photo path. Reordering works. Renaming or unpublishing a photo can make it unavailable in older links. Avoid reusing old filenames for unrelated pictures.

The build produces `/inspiracie.json` from published gallery and project photos. A contact inquiry includes the canonical link only when the checkbox is checked. Test with the production domain after merging. Before merging, use the same path and query on localhost.

## Generation prompts

Island:

Create a full bleed, landscape 3:2, breathtaking ultra photorealistic architectural interiors photograph of a premium modern custom-made kitchen in a new contemporary Central European home. Perfectly frontal straight-on one point perspective, verticals parallel, professional tilt shift lens, eye level 1.50m, no tilt. The whole rear wall of cabinetry fills about 84% of the photo width, floor and thin strip of ceiling visible. Floor-to-ceiling handleless MATTE MID GREIGE smooth flat tall kitchen cabinet doors to left and right, one integrated black glass oven flush on the right, matching matte greige lower drawers. Inset rectangular central niche spans 55% of room width: rich natural straight grained warm oak veneer upper cabinet doors with clear grain, undercabinet warm task lighting, heavily veined warm ivory marble backsplash and matching worktop, elegant black tap over sink. Minimal low ceramic accessories at one end. In the center foreground a single exquisite broad RECTANGULAR KITCHEN ISLAND with a continuous flat vertical grain natural oak veneer front and a luxurious thick warm ivory veined stone slab on top; absolutely no stools or objects in front, only a shallow dark ceramic fruit bowl resting on it. Golden soft daylight washes in from a floor to ceiling window with sheer linen curtains along left side, realistic pools of light, rich shadows, pale oak parquet floor. Warm minimal styling, very tactile and detailed surface textures, convincing reflections. No hanging lights, no people, no text, no watermark, no frame, no collage. An actual photograph for a luxury kitchen catalogue, not a 3D illustration.

Edit of the island image:

Edit this exact kitchen photo. Remove only the entire foreground island along with its countertop and fruit bowl, revealing the rest of the lower matte greige handleless drawers and continuous warm oak flooring and the pool of sunlight underneath. The wood upper cabinets, countertop, sink area, oven, curtains, walls and all other objects, materials, lighting, white balance, framing, crop, lens, resolution and perspective MUST stay exactly in their original positions. Still 3:2 landscape, impeccably photographic, same camera, no people, no text, no stools, empty foreground.
