'use client'

import { adminAPI } from '@/lib/api'
import { QueueConsole } from '@/components/staff/QueueConsole'

export default function AdminQueuePage() {
  return <QueueConsole api={adminAPI} scope="admin" />
}
