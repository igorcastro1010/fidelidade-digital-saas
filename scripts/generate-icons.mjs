#!/usr/bin/env node
/**
 * Gera ícones PNG válidos (sem dependências externas) em public/icons/
 * usando zlib nativo do Node.js.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function generateIcon(size, maskable = false) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = maskable ? size * 0.34 : size * 0.38;
  const innerR = maskable ? size * 0.28 : size * 0.31;
  const pad = maskable ? 0 : size * 0.14;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Fundo grafite arredondado (#111214)
      let insideBg = true;
      if (!maskable) {
        const rx = Math.max(0, Math.abs(x - cx) - (size / 2 - pad));
        const ry = Math.max(0, Math.abs(y - cy) - (size / 2 - pad));
        insideBg = rx * rx + ry * ry <= pad * pad;
      }

      if (!insideBg) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      const dist = Math.hypot(x - cx, y - cy);
      // Anel verde-esmeralda (#14B8A6)
      if (dist <= outerR && dist >= innerR) {
        raw[idx] = 0x14;
        raw[idx + 1] = 0xb8;
        raw[idx + 2] = 0xa6;
        raw[idx + 3] = 255;
      } else {
        raw[idx] = 0x11;
        raw[idx + 1] = 0x12;
        raw[idx + 2] = 0x14;
        raw[idx + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

const outDir = path.resolve(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "icon-192.png"), generateIcon(192, false));
fs.writeFileSync(path.join(outDir, "icon-512.png"), generateIcon(512, false));
fs.writeFileSync(path.join(outDir, "icon-512-maskable.png"), generateIcon(512, true));
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), generateIcon(180, true));
console.log("Ícones PWA gerados em public/icons/");
