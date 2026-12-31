import { AppShell } from '@/components/layout/app-shell'
import { requireUser } from '@/lib/auth/dal'
import { notificationService } from '@/services/notifications'

// The badge is supplementary: if the count cannot be loaded it stays hidden
// instead of breaking the shell for every protected page.
async function loadUnreadCount(): Promise<number> {
  try {
    return await notificationService.getUnreadCount()
  } catch {
    return 0
  }
}

export default async function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser()
  const notificationUnreadCount = await loadUnreadCount()

  return (
    <AppShell user={user} notificationUnreadCount={notificationUnreadCount}>
      {children}
    </AppShell>
  )
}
