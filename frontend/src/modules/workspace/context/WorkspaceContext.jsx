import { createContext, useState } from 'react'

export const WorkspaceContext = createContext(null)

export function WorkspaceProvider({ workspace, retry, children }) {
  const [panel, setPanel] = useState(null)
  return (
    <WorkspaceContext.Provider value={{ workspace, retry, panel, setPanel }}>
      {children}
    </WorkspaceContext.Provider>
  )
}
