import FormActions from '../forms/FormActions.jsx'
import BackButton from './BackButton.jsx'

export default function StepNavigation({ backTo, children }) {
  return (
    <FormActions className={backTo ? '' : 'justify-end'}>
      {backTo && <BackButton to={backTo} />}
      {children}
    </FormActions>
  )
}
