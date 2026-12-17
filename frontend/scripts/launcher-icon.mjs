// One SVG source of truth for the launcher icon. The existing STOXA mark
// is preserved verbatim, with only its safe-area scale adjusted for masks.
export function launcherVariant(source, variant = 'full') {
  const background = source.match(/<g id="stoxa-background">[\s\S]*?<\/g>/)?.[0]
  const mark = source.match(/<g id="stoxa-mark"[^>]*>[\s\S]*?<\/g>/)?.[0]
  if (!background || !mark) throw new Error('Invalid STOXA launcher icon source')
  const safeMark = '<g transform="translate(256 256) scale(.82) translate(-256 -256)">' + mark + '</g>'
  switch (variant) {
    case 'full': return source
    case 'background': return source.replace(mark, '')
    case 'foreground': return source.replace(background, '').replace(mark, safeMark)
    case 'maskable': return source.replace(mark, safeMark)
    default: throw new Error('Unknown launcher icon variant: ' + variant)
  }
}
