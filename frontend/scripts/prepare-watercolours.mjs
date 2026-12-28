// Source-space pen paths on the approved 640px transparent watercolours.
// Re-run with node scripts/prepare-watercolours.mjs if exporting the layers again.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const masks = {
  podologia: [
    'M0 0H272V310L243 343Q251 378 232 375L224 371L230 383L228 389L249 426L244 428L225 405Q222 424 204 429Q191 459 165 441L122 482H0Z',
  ],
  manicure: [
    'M458 0H640V150L512 150L500 163Q497 159 491 170Q487 177 482 177Q473 174 472 165Q484 156 493 148L498 140L491 136Z',
  ],
  spa: [
    'M153 250Q165 234 180 222Q205 223 234 244L253 252Q243 273 227 276Q200 267 188 272Q151 280 153 250Z',
    'M350 199Q365 201 381 185Q405 163 431 181Q445 204 455 200Q444 231 421 235Q365 230 350 199Z',
    'M287 335Q280 300 304 294Q327 286 340 277Q353 272 375 287Q378 303 359 325Q342 336 330 332Z',
  ],
};
const size = 640,
  dir = 'public/servicos/camadas';
await mkdir(dir, { recursive: true });
const raw = { width: size, height: size, channels: 4 };
for (const [name, paths] of Object.entries(masks)) {
  const src = await sharp('public/servicos/' + name + '.webp')
    .ensureAlpha()
    .raw()
    .toBuffer();
  const base = Buffer.from(src);
  for (const [i, path] of paths.entries()) {
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><path d="${path}" fill="black"/></svg>`,
    );
    const mask = await sharp(svg)
      .ensureAlpha()
      .extractChannel(3)
      .raw()
      .toBuffer();
    const part = Buffer.alloc(src.length);
    const queue = [];
    const seen = new Uint8Array(mask.length);
    for (let k = 0; k < mask.length; k++) {
      if (mask[k] > 127) {
        src.copy(part, k * 4, k * 4, k * 4 + 4);
        base.fill(0, k * 4, k * 4 + 4);
      } else {
        seen[k] = 1;
        if ([k - 1, k + 1, k - size, k + size].some((n) => mask[n] > 127))
          queue.push(k);
      }
    }
    // Extend adjacent water, towel or nail pigment into the narrow exposed strip.
    // Transparent neighbours stay transparent, including around the tool cable.
    for (let j = 0; j < queue.length; j++) {
      const k = queue[j];
      for (const n of [k - 1, k + 1, k - size, k + size]) {
        if (
          n < 0 ||
          n >= mask.length ||
          seen[n] ||
          Math.abs((n % size) - (k % size)) > 1
        )
          continue;
        seen[n] = 1;
        queue.push(n);
        base.copy(base, n * 4, k * 4, k * 4 + 4);
      }
    }
    // Diffuse edge colour locally, without extending paint beyond the original alpha.
    // Under floating petals use nearby clear water as the source, without shifting the bowl.
    if (name === 'spa') {
      for (let k = 0; k < mask.length; k++)
        if (mask[k] > 127) {
          const x = k % size,
            y = Math.floor(k / size);
          const sx =
            [254, 245, 275][i] + Math.round((x - [153, 350, 287][i]) * 0.79);
          const sy =
            [194, 211, 218][i] + Math.round((y - [222, 163, 272][i]) * 0.71);
          const sample = (sy * size + sx) * 4;
          src.copy(base, k * 4, sample, sample + 4);
        }
    }
    const inside = [];
    for (let k = 0; k < mask.length; k++)
      if (mask[k] > 127) {
        const x = k % size,
          y = Math.floor(k / size);
        const p = k * 4;
        if (name === 'spa') continue;
        if (
          !src[p + 3] ||
          (name === 'podologia' && x < 250 && y < 460 - x * 0.47) ||
          (name === 'manicure' && y < 156)
        ) {
          base.fill(0, p, p + 4);
        } else {
          base[p + 3] = Math.min(base[p + 3], src[p + 3]);
          inside.push(p);
        }
      }
    for (let pass = 0; pass < 26; pass++)
      for (const p of inside) {
        for (let c = 0; c < 3; c++) {
          const j = p + c;
          base[j] = Math.round(
            (base[j - 4] +
              base[j + 4] +
              base[j - size * 4] +
              base[j + size * 4]) /
              4,
          );
        }
      }
    // Restore the hidden nail from the adjacent polished fingertip in this painting.
    // Align its distal edge and preserve transparency above the hand.
    if (name === 'manicure') {
      for (let k = 0; k < mask.length; k++) {
        const x = k % size,
          y = Math.floor(k / size);
        if (mask[k] <= 127 && !(x >= 450 && x <= 500 && y >= 151 && y <= 185))
          continue;
        const target = k * 4;
        if (x > 501 || y < 151 || (x >= 497 && y < 161)) {
          base.fill(0, target, target + 4);
          continue;
        }
        const sample = ((y - 18) * size + x - 69) * 4;
        const blend =
          mask[k] > 127
            ? 1
            : Math.max(
                0,
                Math.min(
                  1,
                  (x - 450) / 7,
                  (500 - x) / 4,
                  (185 - y) / 5,
                  (y - 151) / 4,
                ),
              );
        for (let c = 0; c < 4; c++)
          base[target + c] = Math.round(
            src[sample + c] * blend + base[target + c] * (1 - blend),
          );
      }
    }
    await sharp(part, { raw })
      .webp({ lossless: true })
      .toFile(`${dir}/${name}-${i}.webp`);
  }
  await sharp(base, { raw })
    .webp({ lossless: true })
    .toFile(`${dir}/${name}-base.webp`);
}
