import WorkspaceIcon from '../../components/WorkspaceIcon.jsx'

export default function CommandSearch({ inputRef, resultsId, active, query, updateQuery, onSearchKey }) {
  return (
    <label className="relative block">
      <WorkspaceIcon name="search" className="pointer-events-none absolute top-3 left-3 size-5 text-accent" />
      <span className="sr-only">Search workspace</span>
      <input ref={inputRef} type="text" role="combobox" aria-autocomplete="list" aria-expanded="true"
        aria-controls={resultsId} aria-activedescendant={active < 0 ? undefined : resultsId + '-' + active}
        className="stoxa-input workspace-search-input" value={query} placeholder="Find a page or application" autoComplete="off"
        onChange={event => updateQuery(event.target.value)} onKeyDown={onSearchKey} />
    </label>
  )
}
