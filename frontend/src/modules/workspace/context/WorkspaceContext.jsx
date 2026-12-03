import { createContext, useState } from 'react'

export const WorkspaceContext = createContext(null)

export function WorkspaceProvider({ workspace, account, memberRole, retry, demo, children }) {
  const [panel, setPanel] = useState(null)
  return (
    <WorkspaceContext.Provider value={{ workspace, account, memberRole, retry, demo, panel, setPanel }}>
      {children}
    </WorkspaceContext.Provider>
  )
}
