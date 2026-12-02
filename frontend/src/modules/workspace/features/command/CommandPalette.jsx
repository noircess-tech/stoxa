import { useId } from 'react'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import CommandResults from './CommandResults.jsx'
import CommandSearch from './CommandSearch.jsx'
import { useCommand } from './useCommand.js'

export default function CommandPalette({ inputRef }) {
  const id = useId()
  const { demo } = useWorkspace()
  const command = useCommand()
  return (
    <>
      <CommandSearch resultsId={id} inputRef={inputRef}
        placeholder={demo ? 'Search apps and sample records…' : 'Search apps and destinations…'} {...command} />
      <CommandResults id={id} {...command} />
      <p className="mt-3 text-xs">{demo ? 'Search apps and sample records in your current perspective.' :
        'Search currently covers the apps and destinations you can open.'}</p>
    </>
  )
}
