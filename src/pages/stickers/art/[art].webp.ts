// The stickers as small flat pictures for the find moment (StickerFinder.astro): the face, and "-back", its pale shape.
// The SVGs carry blur filters, too slow for a phone to work out again on every frame of the animation.
import { readFile } from 'node:fs/promises';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import sharp from 'sharp';
import { published } from '../../../lib/music';

const SIZE = 368; // drawn at 184 px, twice that for sharp screens

export const getStaticPaths: GetStaticPaths = async () =>
  (await getCollection('stickers', published)).flatMap((s) => ['', '-back'].map((side) => ({ params: { art: s.id + side }, props: { svg: s.data.svg, back: side !== '' } })));

export const GET: APIRoute = async ({ props }) => {
  let art = sharp(await readFile(`public${props.svg}`), { density: 144 }).resize(SIZE, SIZE);
  if (props.back) {
    const alpha = await art.ensureAlpha().extractChannel('alpha').toBuffer();
    art = sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#e6e6e6' } }).joinChannel(alpha);
  }
  return new Response(new Uint8Array(await art.webp({ quality: 82 }).toBuffer()), { headers: { 'Content-Type': 'image/webp' } });
};
