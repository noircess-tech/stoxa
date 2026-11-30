import { useId } from 'react'
import CommandResults from './CommandResults.jsx'
import CommandSearch from './CommandSearch.jsx'
import { useCommand } from './useCommand.js'

export default function CommandPalette({ inputRef }) {
  const id = useId()
  const command = useCommand()
  return (
    <>
      <CommandSearch resultsId={id} inputRef={inputRef} {...command} />
      <CommandResults id={id} {...command} />
      <p className="mt-3 hidden text-xs sm:block">Use ↑ and ↓ to highlight a result, then Enter to open it.</p>
    </>
  )
}
