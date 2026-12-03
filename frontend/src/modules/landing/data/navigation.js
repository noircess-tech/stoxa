import { publicPaths, registrationPaths } from '../../../constants/routePaths.js'

export const publicNavigationLinks = [
  { label: 'Home', to: publicPaths.home },
  { label: 'Product', to: publicPaths.product },
  { label: 'Industries', to: publicPaths.industries },
  { label: 'Pricing', to: publicPaths.pricing },
  { label: 'Contact', to: publicPaths.contact },
]

export const signInLink = { label: 'Sign In', to: publicPaths.signIn }
export const getStartedLink = { label: 'Get Started', to: registrationPaths.account }
