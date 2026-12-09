export const layouts = [
  { value: 'grid', label: 'Grid' },
  { value: 'list', label: 'List' },
]

export const iconSizes = [
  { value: 'small', label: 'Small' },
  { value: 'regular', label: 'Regular' },
  { value: 'large', label: 'Large' },
]

export const themes = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]

export const defaultPersonalisation = {
  layout: 'grid',
  iconSize: 'regular',
  theme: 'dark',
  reduceMotion: false,
  raisedGlass: true,
  desktopSidebarExpanded: true,
  transparency: true,
  displayDensity: 'comfortable',
  language: 'en',
  timeZone: 'auto',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h',
  defaultLanding: 'home',
  emailNotifications: true,
  notificationSounds: true,
  highContrast: false,
  favourites: [],
}
