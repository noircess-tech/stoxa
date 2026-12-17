import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

export function useLandingNavigation() {
  const { hash, key } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (hash === '#product' || hash === '#modules') {
      const section = document.getElementById(hash.slice(1))
      section?.scrollIntoView({ block: 'start' })
      section?.focus({ preventScroll: true })
    } else if (!hash && navigationType !== 'POP') {
      window.scrollTo(0, 0)
      document.getElementById('public-content')?.focus({ preventScroll: true })
    }
  }, [hash, key, navigationType])
}
