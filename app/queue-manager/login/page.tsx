'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { queueManagerAPI } from '@/lib/api'
import { StaffLogin } from '@/components/staff/StaffLogin'

export default function QueueManagerLoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('queueManagerAccessToken')
    if (!token) return
    queueManagerAPI
      .getStats()
      .then(() => router.replace('/queue-manager'))
      .catch(() => {
        ;['queueManagerAccessToken', 'queueManagerRefreshToken', 'queueManagerRole', 'queueManagerName'].forEach((k) =>
          localStorage.removeItem(k)
        )
      })
  }, [router])

  const submit = async ({ email, password }: { email: string; password: string }) => {
    setLoading(true)
    setError(null)
    try {
      const response = await queueManagerAPI.login({ email, password })
      const { admin, token, accessToken } = response.data
      localStorage.setItem('queueManagerAccessToken', token || accessToken)
      localStorage.setItem('queueManagerRole', admin.role)
      localStorage.setItem('queueManagerName', admin.name)
      if (response.data.refreshToken) localStorage.setItem('queueManagerRefreshToken', response.data.refreshToken)
      toast.success(`Welcome back, ${admin.name}`)
      setTimeout(() => router.push('/queue-manager'), 100)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return <StaffLogin portal="queue-manager" onSubmit={submit} loading={loading} error={error} />
}
