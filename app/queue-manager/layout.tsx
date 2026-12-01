import { StaffShell } from '@/components/staff/StaffShell'

export default function QueueManagerLayout({ children }: { children: React.ReactNode }) {
  return <StaffShell portal="queue-manager">{children}</StaffShell>
}
