import AdaptiveRecordList from './AdaptiveRecordList.jsx'
export default function AdaptiveTable({ columns, records, getKey, renderRecord, empty = 'No records found.', label = 'Records' }) {
  const cell = (column, record) => column.render ? column.render(record) : record[column.key]
  if (!records.length) return <p role="status">{empty}</p>
  return <>
    <div className="hidden overflow-x-auto rounded-control border border-(--workspace-line) md:block" role="region" aria-label={label + ' table'} tabIndex={0}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="bg-surface"><tr>{columns.map(c => <th key={c.key} scope="col" className="px-4 py-3 font-semibold text-heading">{c.label}</th>)}</tr></thead>
        <tbody>{records.map(record => <tr key={getKey(record)} className="border-t border-(--workspace-divider)">{columns.map(c => <td key={c.key} className="px-4 py-3 wrap-anywhere">{cell(c, record)}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <div className="md:hidden" aria-label={label + ' cards'}>
      <AdaptiveRecordList records={records} getKey={getKey} renderRecord={renderRecord ?? (record => <dl className="space-y-2">
        {columns.map(c => <div key={c.key} className="flex flex-wrap justify-between gap-2"><dt className="text-sm">{c.label}</dt><dd className="min-w-0 text-sm wrap-anywhere">{cell(c, record)}</dd></div>)}
      </dl>)} />
    </div>
  </>
}
