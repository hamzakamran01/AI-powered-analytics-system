'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { adminAPI } from '@/lib/api'
import { StaffLogin } from '@/components/staff/StaffLogin'

export default function AdminLoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Already signed in with a valid token → straight to the console
  useEffect(() => {
    const token = localStorage.getItem('adminAccessToken')
    if (!token) return
    adminAPI
      .getStats()
      .then(() => router.replace('/admin'))
      .catch(() => {
        ;['adminAccessToken', 'adminRefreshToken', 'adminRole', 'adminName'].forEach((k) => localStorage.removeItem(k))
      })
  }, [router])

  const submit = async ({ email, password, remember }: { email: string; password: string; remember: boolean }) => {
    setLoading(true)
    setError(null)
    try {
      const response = await adminAPI.login({ email, password })
      const { admin, token } = response.data

      if (admin.role === 'MODERATOR') {
        toast.info('Queue manager account detected', { description: 'Redirecting to the queue manager sign-in.' })
        setTimeout(() => router.push('/queue-manager/login'), 500)
        return
      }

      localStorage.setItem('adminAccessToken', token || response.data.accessToken)
      localStorage.setItem('adminRole', admin.role)
      localStorage.setItem('adminName', admin.name)
      if (remember && response.data.refreshToken) localStorage.setItem('adminRefreshToken', response.data.refreshToken)

      toast.success(`Welcome back, ${admin.name}`)
      setTimeout(() => router.push('/admin'), 100)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return <StaffLogin portal="admin" onSubmit={submit} loading={loading} error={error} showRemember />
}
