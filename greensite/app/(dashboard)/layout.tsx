import AppShell from '@/components/layout/AppShell'

// Shared by every dashboard page, so the sidebar and header stay mounted while
// switching tabs instead of being rebuilt (and flashing) on every navigation.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
