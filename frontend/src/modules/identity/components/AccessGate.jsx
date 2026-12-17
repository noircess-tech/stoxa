import useAccessControl from '../hooks/useAccessControl.js'

export default function AccessGate({ permission, anyOf, allOf, fallback = null, children }) {
  const { can, canAny, canAll } = useAccessControl()
  let allowed = true
  if (permission) allowed = can(permission)
  else if (Array.isArray(anyOf)) allowed = canAny(anyOf)
  else if (Array.isArray(allOf)) allowed = canAll(allOf)
  return allowed ? children : fallback
}
