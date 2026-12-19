import { Outlet } from 'react-router-dom'

export default function AccessLayout() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <Outlet />
    </div>
  )
}
