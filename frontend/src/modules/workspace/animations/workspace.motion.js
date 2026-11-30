export function workspaceEntrance(reducedMotion) {
  return {
    initial: reducedMotion ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reducedMotion ? 0 : 0.24, ease: 'easeOut' },
  }
}
