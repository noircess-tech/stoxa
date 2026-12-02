import { domMax, LazyMotion } from 'framer-motion'
import FloatingDock from '../components/dock/FloatingDock.jsx'
import WorkspaceHeader from '../components/header/WorkspaceHeader.jsx'
import WorkspaceCanvas from '../components/WorkspaceCanvas.jsx'
import WorkspaceDialog from '../components/WorkspaceDialog.jsx'
import AdaptiveCanvas from '../features/personalisation/AdaptiveCanvas.jsx'

export default function WorkspaceLayout({ toolbar }) {
  return (
    <AdaptiveCanvas>
      <LazyMotion features={domMax}>
        <WorkspaceHeader />
        {toolbar}
        <WorkspaceCanvas />
        <FloatingDock />
        <WorkspaceDialog />
      </LazyMotion>
    </AdaptiveCanvas>
  )
}
