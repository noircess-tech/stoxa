import { createContext, useState } from 'react'

export const WorkspaceContext = createContext(null)

export function WorkspaceProvider({ workspace, account, memberRole, adminPreview = null, retry, demo, children }) {
  const [panel, setPanel] = useState(null)
  return (
    <WorkspaceContext.Provider value={{ workspace, account, memberRole, adminPreview, retry, demo, panel, setPanel }}>
      {children}
    </WorkspaceContext.Provider>
  )
}
