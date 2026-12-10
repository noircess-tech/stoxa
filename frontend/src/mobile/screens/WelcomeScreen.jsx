import { Link } from 'react-router-dom'
export default function WelcomeScreen() {
  return <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#190735] px-6 text-white">
    <img src="/stoxa-app-icon.png" alt="STOXA" className="h-24 w-24 rounded-3xl"/>
    <h1 className="text-3xl font-semibold">Welcome to STOXA</h1>
    <Link className="w-full max-w-sm rounded-xl bg-violet-700 p-4 text-center" to="/auth/login">Sign in</Link>
    <Link className="w-full max-w-sm rounded-xl border border-violet-400 p-4 text-center" to="/create-account">Create account</Link>
  </main>
}
