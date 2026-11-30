import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { RedirectIfAuth, RequireAdmin, RequireAuth } from '@/routes/guards'
import { LoginPage } from '@/features/auth/LoginPage'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { MembersPage } from '@/features/members/MembersPage'
import { MeetingsPage } from '@/features/meetings/MeetingsPage'
import { MeetingDetailPage } from '@/features/meetings/MeetingDetailPage'
import { EventsPage } from '@/features/events/EventsPage'
import { DuesPage } from '@/features/dues/DuesPage'
import { SavingsPage } from '@/features/savings/SavingsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RedirectIfAuth />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/pertemuan" element={<MeetingsPage />} />
            <Route path="/pertemuan/:id" element={<MeetingDetailPage />} />
            <Route path="/acara" element={<EventsPage />} />
            <Route path="/iuran" element={<DuesPage />} />
            <Route path="/tabungan" element={<SavingsPage />} />
            <Route path="/ganti-password" element={<ChangePasswordPage />} />

            <Route element={<RequireAdmin />}>
              <Route path="/anggota" element={<MembersPage />} />
              <Route path="/pengaturan" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

