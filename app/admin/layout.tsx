import { StaffShell } from '@/components/staff/StaffShell'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <StaffShell portal="admin">{children}</StaffShell>
}
