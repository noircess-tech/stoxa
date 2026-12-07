import { domMax, LazyMotion } from 'framer-motion'
import FloatingDock from '../components/dock/FloatingDock.jsx'
import WorkspaceHeader from '../components/header/WorkspaceHeader.jsx'
import WorkspaceCanvas from '../components/WorkspaceCanvas.jsx'
import WorkspaceDialog from '../components/WorkspaceDialog.jsx'
import AdaptiveCanvas from '../features/personalisation/AdaptiveCanvas.jsx'

export default function WorkspaceLayout({
  toolbar,
  Canvas = AdaptiveCanvas,
  Header = WorkspaceHeader,
  Dock = FloatingDock,
  Dialog = WorkspaceDialog,
}) {
  return (
    <Canvas>
      <LazyMotion features={domMax}>
        <Header />
        {toolbar}
        <WorkspaceCanvas />
        <Dock />
        {Dialog && <Dialog />}
      </LazyMotion>
    </Canvas>
  )
}
