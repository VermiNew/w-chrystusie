import sharp from 'sharp'
import { mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const input = resolve(__dirname, '..', 'public', 'logo.png')
const outDir = resolve(__dirname, '..', 'public')

mkdirSync(outDir, { recursive: true })

// logo.png is the whole tile: the white dove on the app's navy (#2c4a75), edge to edge, no text.
// Large icons use it as it is. At 16 and 32 px its thin outline would fade, so the small ones
// zoom in on the dove and thicken the line first.
const sizes = [
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
]

for (const { name, size } of sizes) {
  await sharp(input).resize(size, size).png().toFile(resolve(outDir, name))
  console.log(`✓ ${name} (${size}×${size})`)
}

const NAVY = { r: 44, g: 74, b: 117 }
// At 16 px even a thick outline blurs into a smudge, so that size gets the dove filled in.
const smallSizes = [
  { name: 'favicon-32x32.png', size: 32, sigma: 7, filled: false },
  { name: 'favicon-16x16.png', size: 16, sigma: 4, filled: true },
]

// Everything the navy around the dove cannot reach from the edges is inside the dove.
function fillShape(mask, side) {
  const outside = new Uint8Array(side * side)
  const stack = []
  for (let i = 0; i < side; i++) stack.push(i, (side - 1) * side + i, i * side, i * side + side - 1)
  while (stack.length > 0) {
    const index = stack.pop()
    if (outside[index] || mask[index] >= 128) continue
    outside[index] = 1
    const x = index % side
    if (x > 0) stack.push(index - 1)
    if (x < side - 1) stack.push(index + 1)
    if (index >= side) stack.push(index - side)
    if (index < side * (side - 1)) stack.push(index + side)
  }
  return Buffer.from(mask.map((value, index) => (outside[index] ? value : 255)))
}

for (const { name, size, sigma, filled } of smallSizes) {
  // The dove as a mask: blurring spreads its line, a steep curve turns the spread back into a
  // clean, thicker line. The navy (grey level about 70) maps to 0, the dove to 255.
  const side = 752
  const zoomed = await sharp(input).extract({ left: 136, top: 136, width: side, height: side }).png().toBuffer()
  const blurred = await sharp(zoomed).greyscale().blur(sigma).raw().toBuffer()
  const peak = blurred.reduce((max, value) => Math.max(max, value), 0)
  const low = 70 + (peak - 70) * 0.18
  const high = 70 + (peak - 70) * 0.42
  const line = Buffer.from(blurred.map((value) => Math.max(0, Math.min(255, ((value - low) / (high - low)) * 255))))
  const mask = filled ? fillShape(line, side) : line
  const dove = await sharp({ create: { width: side, height: side, channels: 3, background: '#ffffff' } })
    .joinChannel(mask, { raw: { width: side, height: side, channels: 1 } })
    .png()
    .toBuffer()
  // sharp resizes before it composites, so the tile is finished first and scaled down after
  const tile = await sharp({ create: { width: side, height: side, channels: 3, background: NAVY } })
    .composite([{ input: dove }])
    .png()
    .toBuffer()
  await sharp(tile).resize(size, size).png().toFile(resolve(outDir, name))
  console.log(`✓ ${name} (${size}×${size})`)
}

// Maskable icon: the tile already fills the square and the dove stays inside the central circle
// that launchers keep (80% of the width), so it needs no extra padding.
await sharp(input).resize(512, 512).png().toFile(resolve(outDir, 'icon-512-maskable.png'))
console.log('✓ icon-512-maskable.png (512×512, maskable)')
