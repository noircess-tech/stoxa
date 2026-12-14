import { Navigate, Route, Routes } from 'react-router-dom'
import SecurityLayout from './components/layout/SecurityLayout.jsx'
import SecurityOverview from './pages/SecurityOverview.jsx'
import SessionsPage from './pages/sessions/SessionsPage.jsx'
import SessionDetailsPage from './pages/sessions/SessionDetailsPage.jsx'
import MFAOverviewPage from './pages/mfa/MFAOverviewPage.jsx'
import MFAEnrollmentPage from './pages/mfa/MFAEnrollmentPage.jsx'
import MFARecoveryPage from './pages/mfa/MFARecoveryPage.jsx'
import MFAPolicyPage from './pages/mfa/MFAPolicyPage.jsx'

export default function SecurityRoutes({ basePath = '' }) {
  return (
    <Routes>
      <Route element={<SecurityLayout basePath={basePath} />}>
        <Route index element={<SecurityOverview basePath={basePath} />} />
        <Route path="sessions" element={<SessionsPage />} />
        <Route path="sessions/:sessionId" element={<SessionDetailsPage backTo={`${basePath}/sessions`} />} />
        <Route path="mfa" element={<MFAOverviewPage />} />
        <Route path="mfa/enroll" element={<MFAEnrollmentPage />} />
        <Route path="mfa/recovery" element={<MFARecoveryPage />} />
        <Route path="mfa/policy" element={<MFAPolicyPage />} />
        <Route path="*" element={<Navigate to={basePath || '.'} replace />} />
      </Route>
    </Routes>
  )
}
