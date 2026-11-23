import { useContext } from 'react'
import { RegistrationContext } from '../../../context/RegistrationContext.jsx'

export function useRegistration() {
  return useContext(RegistrationContext)
}
