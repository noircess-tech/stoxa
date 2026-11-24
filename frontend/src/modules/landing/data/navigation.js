import { publicPaths, registrationPaths } from '../../../constants/routePaths.js'

export const publicNavigationLinks = [
  { label: 'Product', to: '/#product' },
  { label: 'Features', to: publicPaths.features },
  { label: 'Pricing', to: publicPaths.pricing },
  { label: 'About', to: publicPaths.about },
  { label: 'Contact', to: publicPaths.contact },
]

export const signInLink = { label: 'Sign In', to: publicPaths.signIn }
export const getStartedLink = { label: 'Get Started', to: registrationPaths.account }
