'use client'

import { queueManagerAPI } from '@/lib/api'
import { QueueConsole } from '@/components/staff/QueueConsole'

export default function QueueManagerQueuePage() {
  // Queue managers can call, serve, complete and message — cancellation stays an admin action.
  return <QueueConsole api={queueManagerAPI} scope="queue-manager" />
}
