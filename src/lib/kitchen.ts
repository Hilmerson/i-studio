// Option order is part of the shared link format. Append new finishes, never reorder.
export const finishes = [
  { title: 'Dvierka', options: [
    ['Kašmír', '#b9a593'], ['Antracit', '#414342'], ['Slonová kosť', '#eee7db'],
    ['Šalvia', '#8e9882'], ['Terakota', '#ad6c52'], ['Nočná modrá', '#344451'],
  ] },
  { title: 'Drevený dekor', options: [
    ['Prírodný dub', '#bd8b5a'], ['Svetlý dub', '#d9bc97'],
    ['Orech', '#86543c'], ['Dymový dub', '#564539'],
  ] },
  { title: 'Doska a zástena', options: [
    ['Svetlý mramor', '#efe4d5'], ['Pieskový mramor', '#d1b18b'],
    ['Sivý mramor', '#a8a6a4'], ['Grafitový mramor', '#54514d'],
  ] },
] as const;

export const layouts = ['Bez ostrovčeka', 'S ostrovčekom'];
export const initialKitchen = 'k1100';
export const scenes = ['/kuchyna-linka.webp', '/kuchyna-ostrov.webp'];

export function describe(id: string) {
  return [layouts[+id[1]], ...finishes.map((row, i) => row.options[+id[i + 2]][0])].join(' · ');
}

// 1536 × 1024 source coordinates. Keep the oven, sink, ceramics and fruit outside
// the material masks. Each channel stores coverage of one finish (antialiased edges).
function mask(island: boolean) {
  const layer = document.createElement('canvas');
  layer.width = 1536;
  layer.height = 1024;
  const ctx = layer.getContext('2d')!;
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, layer.width, layer.height);
  ctx.fillStyle = 'red';
  ctx.fill(new Path2D(
    'M132 55 H1500 V721 L132 725 Z M381 176 H1215 V369 H1188 V498 L1229 510 V516 H369 V510 L402 498 V369 H381 Z ' +
    'M1233 351 H1386 V517 H1233 Z'
  ), 'evenodd');
  ctx.fillStyle = 'lime';
  ctx.fillRect(381, 176, 834, 193);
  ctx.fillStyle = 'blue';
  ctx.fill(new Path2D(
    'M402 370 H1188 V498 L1229 510 V514 L369 515 V510 L402 498 Z ' +
    'M447 504 V456 Q447 445 466 446 Q484 445 484 464 V503 Z ' +
    'M491 474 H553 Q553 507 521 505 Q491 505 491 474 Z ' +
    'M1103 480 H1148 Q1149 507 1125 502 Q1102 502 1103 480 Z ' +
    'M742 501 H890 V508 H742 Z'
  ), 'evenodd');
  if (island) {
    ctx.fillStyle = 'black';
    ctx.fill(new Path2D('M843 550 L885 542 L890 533 L900 530 L906 543 L915 543 L919 530 L926 531 L936 542 L943 542 L948 534 L955 534 L961 544 L990 548 V566 H843 Z'));
    ctx.fillStyle = 'blue';
    ctx.fill(new Path2D('M168 606 L276 559 L844 558 Q854 594 919 591 Q978 591 991 557 L1238 556 L1349 603 V629 L168 633 Z'));
    ctx.fillStyle = 'lime';
    ctx.fill(new Path2D('M168 633 L1348 629 V911 L169 917 Z'));
  }
  return ctx.getImageData(0, 0, layer.width, layer.height).data;
}

// Channel gains keep local texture and warm reflected light. Compress highlights
// on pale finishes so the patches of sunlight don't clip to a flat white.
const gains = [
  [[.99,1.02,1.07], [.36,.43,.51], [1.32,1.48,1.68], [.75,.98,.91], [1.02,.7,.57], [.31,.45,.65]],
  [[1,1.06,1.18], [1.14,1.42,1.95], [.71,.64,.65], [.47,.54,.73]],
  [[1,1.05,1.14], [.94,.9,.81], [.73,.8,.93], [.36,.38,.43]],
];
const curves = gains.map(group => group.map(option => option.map(gain =>
  Uint8ClampedArray.from({ length: 256 }, (_, x) => {
    const y = x * gain;
    return y < 213 ? y : 213 + 42 * (1 - Math.exp((213 - y) / 42));
  })
)));

interface Scene { pixels: Uint8ClampedArray; coverage: Uint8ClampedArray }
const cache = new Map<number, Promise<Scene>>();
async function load(layout: number) {
  const photo = new Image();
  photo.src = scenes[layout];
  await photo.decode();
  const source = document.createElement('canvas');
  source.width = photo.naturalWidth;
  source.height = photo.naturalHeight;
  const ctx = source.getContext('2d')!;
  ctx.drawImage(photo, 0, 0);
  return { pixels: ctx.getImageData(0, 0, 1536, 1024).data, coverage: mask(!!layout) };
}

export async function render(canvas: HTMLCanvasElement, id: string) {
  const layout = +id[1];
  canvas.dataset.design = id;
  if (!cache.has(layout)) cache.set(layout, load(layout).catch(error => {
    cache.delete(layout);
    throw error;
  }));
  const { pixels, coverage } = await cache.get(layout)!;
  if (canvas.dataset.design !== id) return;
  const colors = curves.map((group, i) => group[+id[i + 2]]);
  const ctx = canvas.getContext('2d')!;
  const frame = ctx.createImageData(canvas.width, canvas.height);
  const data = frame.data;
  const step = 1536 / canvas.width; // previews use every fourth pixel
  for (let y = 0, dest = 0; y < 1024; y += step) {
    for (let x = 0; x < 1536; x += step, dest += 4) {
      const p = (y * 1536 + x) * 4;
      const region = coverage[p] ? 0 : coverage[p+1] ? 1 : 2;
      let weight = coverage[p + region] / 255;
      // Protect dark fittings, flower stems and deep shadows in the stone zone.
      if (region === 2) {
        weight *= Math.min(1, Math.max(0, (pixels[p] - 82) / 70));
        // Let reflected sunlight and the LED strip shine through darker stones.
        weight *= 1 - .78 * Math.max(0, (pixels[p+1] - 220) / 35);
      }
      const lut = colors[region];
      for (let c = 0; c < 3; c++) {
        const v = pixels[p+c];
        data[dest+c] = v + weight * (lut[c][v] - v);
      }
      data[dest+3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
  canvas.setAttribute('aria-label', describe(id));
}
