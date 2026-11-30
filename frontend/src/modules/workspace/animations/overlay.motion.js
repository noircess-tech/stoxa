export function overlayEntrance(reducedMotion) {
  return {
    initial: reducedMotion ? false : { opacity: 0, scale: 0.98 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' },
  }
}
