import { domMax, LazyMotion } from 'framer-motion'
import FloatingDock from '../components/dock/FloatingDock.jsx'
import WorkspaceHeader from '../components/header/WorkspaceHeader.jsx'
import WorkspaceCanvas from '../components/WorkspaceCanvas.jsx'
import WorkspaceDialog from '../components/WorkspaceDialog.jsx'
import OrganisationDesktopSidebar from '../components/desktop/DesktopSidebar.jsx'
import AdaptiveCanvas from '../features/personalisation/AdaptiveCanvas.jsx'
import { usePersonalisation } from '../features/personalisation/usePersonalisation.js'
import { useDesktopWorkspace } from './useDesktopWorkspace.js'
import './workspace-desktop.css'

function WorkspaceContainer({ toolbar, Header, Dock, Sidebar, Dialog }) {
  const desktop = useDesktopWorkspace()
  const { preferences } = usePersonalisation()
  const content = <>
    <Header />
    {toolbar}
    <WorkspaceCanvas />
  </>

  return <LazyMotion features={domMax}>
    <div className={desktop ? 'desktop-workspace' : 'workspace-layout-mobile'}
      data-sidebar={desktop ? preferences.desktopSidebarExpanded ? 'expanded' : 'collapsed' : undefined}>
      {desktop && <Sidebar />}
      <div className={desktop ? 'desktop-workspace-content' : 'workspace-layout-mobile'}>{content}</div>
      {!desktop && <Dock />}
    </div>
    {Dialog && <Dialog />}
  </LazyMotion>
}

export default function WorkspaceLayout({
  toolbar,
  Canvas = AdaptiveCanvas,
  Header = WorkspaceHeader,
  Dock = FloatingDock,
  Sidebar = OrganisationDesktopSidebar,
  Dialog = WorkspaceDialog,
}) {
  return (
    <Canvas>
      <WorkspaceContainer toolbar={toolbar} Header={Header} Dock={Dock} Sidebar={Sidebar} Dialog={Dialog} />
    </Canvas>
  )
}
