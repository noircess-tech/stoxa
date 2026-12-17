import sharp from 'sharp'

export const launchBackground = '#0B0717'

// System splash artwork is deliberately separate from the unchanged launcher icon.
export function launchBrandSvg(width, height) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 200 80"><g fill="#fff" text-anchor="middle" font-family="sans-serif"><text x="100" y="33" font-weight="700" letter-spacing="4" font-size="26">STOXA</text><text x="100" y="57" font-size="10" letter-spacing="0.8" fill="#e3d2f6">Powered by NOIRCESS</text></g></svg>`)
}

export async function createLaunchArtwork(icon, width, height) {
  const unit = Math.min(width,height)
  const size = Math.max(1,Math.round(unit * .20))
  const brandWidth = Math.round(unit * .40)
  const brandHeight = Math.round(brandWidth * .4)
  const logo = await sharp(icon).resize(size,size,{fit:'contain',background:launchBackground}).png().toBuffer()
  const cx = width/2, cy = height/2
  // Keep the complete identity close to the centre so aspect-fill launch storyboards do not crop it.
  const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><radialGradient id="halo"><stop stop-color="#63249b" stop-opacity=".55"/><stop offset="1" stop-color="#0b0717" stop-opacity="0"/></radialGradient><linearGradient id="arc"><stop stop-color="#8a33d7" stop-opacity="0"/><stop offset=".5" stop-color="#c16aff" stop-opacity=".85"/><stop offset="1" stop-color="#8a33d7" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="#0b0717"/><ellipse cx="${cx}" cy="${cy}" rx="${unit*.38}" ry="${unit*.36}" fill="url(#halo)"/><g fill="none" stroke="url(#arc)" stroke-width="${Math.max(1,unit*.002)}"><ellipse cx="${cx}" cy="${cy-unit*.26}" rx="${unit*.46}" ry="${unit*.12}" transform="rotate(-16 ${cx} ${cy-unit*.26})"/><ellipse cx="${cx}" cy="${cy+unit*.24}" rx="${unit*.48}" ry="${unit*.14}" transform="rotate(16 ${cx} ${cy+unit*.24})"/></g></svg>`)
  return sharp(backdrop).composite([
    {input:logo,left:Math.round(cx-size/2),top:Math.round(cy-size*.90)},
    {input:launchBrandSvg(brandWidth,brandHeight),left:Math.round(cx-brandWidth/2),top:Math.round(cy+size*.22)},
  ]).flatten({background:launchBackground}).png()
}
