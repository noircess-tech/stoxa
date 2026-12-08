import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'

export default function AdaptiveGlobalHeader({ className, children }) {
  const t = useWorkspaceText()
  return (
    <header className="workspace-global-header sticky top-0 z-30 border-b border-(--workspace-divider) bg-canvas">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-40 focus:rounded-control focus:bg-canvas focus:px-3 focus:py-2">
        {t('skipContent')}
      </a>
      <div className={'workspace-global-header-content ' + className}>{children}</div>
    </header>
  )
}
