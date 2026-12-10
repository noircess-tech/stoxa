export const mobileBrandIcon = '/images/branding/stoxa-app-icon.svg'

export default function MobileBrand({ compact = false }) {
  return <div className={'stoxa-mobile-brand' + (compact ? ' is-compact' : '')} aria-label="STOXA">
    <img src={mobileBrandIcon} alt="" width="48" height="48" />
    <span>STOXA</span>
  </div>
}
