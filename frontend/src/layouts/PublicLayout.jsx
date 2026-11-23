import { Outlet } from 'react-router-dom'
import Footer from '../modules/landing/components/Footer.jsx'
import Navbar from '../modules/landing/components/Navbar.jsx'

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fbfaff] px-[clamp(0.875rem,4vw,3rem)] text-[#211331]
      bg-[radial-gradient(ellipse_at_13%_17%,#eddbfc,transparent_57%),radial-gradient(ellipse_at_83%_26%,#eee9ff,transparent_50%)]">
      <Navbar />
      <main id="public-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 pb-[clamp(2rem,7vw,6rem)] pt-[clamp(0.75rem,2.5vw,2rem)]">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
