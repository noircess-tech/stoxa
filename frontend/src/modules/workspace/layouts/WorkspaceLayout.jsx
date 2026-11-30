import { domMax, LazyMotion, MotionConfig } from 'framer-motion'
import FloatingDock from '../components/dock/FloatingDock.jsx'
import WorkspaceHeader from '../components/header/WorkspaceHeader.jsx'
import WorkspaceCanvas from '../components/WorkspaceCanvas.jsx'
import WorkspaceDialog from '../components/WorkspaceDialog.jsx'
import AdaptiveCanvas from '../features/personalisation/AdaptiveCanvas.jsx'
import './workspace.css'

export default function WorkspaceLayout() {
  return (
    <AdaptiveCanvas>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domMax}>
          <WorkspaceHeader />
          <WorkspaceCanvas />
          <FloatingDock />
          <WorkspaceDialog />
        </LazyMotion>
      </MotionConfig>
    </AdaptiveCanvas>
  )
}
