import { useId } from 'react'
import Input from '../../../components/ui/Input.jsx'

export default function OrganisationOptionInput({ options, ...props }) {
  const listId = useId()
  return (
    <>
      <Input {...props} list={listId} />
      <datalist id={listId}>
        {options.map(({ value, label }) => <option key={value} value={value} label={label} />)}
      </datalist>
    </>
  )
}
