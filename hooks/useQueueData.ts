'use client'

import { useEffect, useState, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { authAPI, servicesAPI, tokensAPI } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { useSocket } from '@/lib/socket'
import { isLiveStatus } from '@/lib/queue'

/* ------------------------------------------------------------------ */
/* Types (shape of what the user-facing endpoints actually return)     */
/* ------------------------------------------------------------------ */

export interface ServiceSummary {
  id: string
  name: string
  description: string | null
  isActive: boolean
  geofenceRadius: number
  latitude: number
  longitude: number
  address: string | null
  presenceGraceTime: number
  counterReachTime: number
  estimatedServiceTime: number // seconds
  estimatedServiceTimeMinutes?: number
  maxDailyTokens: number
  maxConcurrentTokens: number
  currentQueueLength?: number
  estimatedWaitTime?: number // minutes
  _count: { tokens: number }
}

export interface QueueEntry {
  id: string
  tokenNumber: string
  status: string
  queuePosition: number
  estimatedWaitTime: number | null
  createdAt: string
}

export interface ServiceDetail extends ServiceSummary {
  tokens: QueueEntry[]
}

export interface MyToken {
  id: string
  tokenNumber: string
  status: string
  queuePosition: number
  estimatedWaitTime: number | null // seconds
  createdAt: string
  calledAt: string | null
  serviceStartedAt: string | null
  completedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  serviceId: string
  service?: ServiceSummary
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

/** Hydration-safe auth accessor — avoids SSR/CSR mismatches with persisted state. */
export function useAuth() {
  const store = useAuthStore()
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  const hasToken = hydrated && typeof window !== 'undefined' && !!localStorage.getItem('accessToken')

  return {
    hydrated,
    user: hydrated ? store.user : null,
    isAuthenticated: hydrated && store.isAuthenticated && hasToken,
    logout: store.logout,
  }
}

/** Completes sign-in after OTP verification: persists tokens and loads the user profile. */
export function useCompleteSignIn() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()

  return useCallback(
    async (tokens: { accessToken: string; refreshToken: string }, email: string) => {
      setTokens(tokens.accessToken, tokens.refreshToken)
      try {
        const me = await authAPI.getMe()
        const u = me.data?.user ?? me.data
        setUser({ ...u, email: u?.email ?? email })
      } catch {
        // Profile lookup is non-critical — keep the session with what we know.
        setUser({ id: '', email, phone: '', emailVerified: true, phoneVerified: false, isBlocked: false, createdAt: '', updatedAt: '' })
      }
      queryClient.invalidateQueries({ queryKey: ['my-tokens'] })
    },
    [setTokens, setUser, queryClient]
  )
}

/* ------------------------------------------------------------------ */
/* Services                                                            */
/* ------------------------------------------------------------------ */

export function useServices() {
  return useQuery<ServiceSummary[]>({
    queryKey: ['services'],
    queryFn: async () => (await servicesAPI.getAll()).data,
    refetchInterval: 30_000,
  })
}

/** Live service detail — subscribes to the service room and refetches on queue events. */
export function useServiceDetail(id: string) {
  const { socket, isConnected, joinService } = useSocket()
  const queryClient = useQueryClient()

  const query = useQuery<ServiceDetail>({
    queryKey: ['service', id],
    queryFn: async () => (await servicesAPI.getById(id)).data,
    enabled: !!id,
    // Poll more aggressively when the socket is down
    refetchInterval: isConnected ? 30_000 : 12_000,
  })

  useEffect(() => {
    if (!socket || !isConnected || !id) return
    joinService(id)
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['service', id] })
    socket.on('queue:update', refresh)
    socket.on('token:called', refresh)
    return () => {
      socket.off('queue:update', refresh)
      socket.off('token:called', refresh)
    }
  }, [socket, isConnected, id, joinService, queryClient])

  return { ...query, isLive: isConnected }
}

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

export function useMyTokens() {
  const { isAuthenticated } = useAuth()
  return useQuery<MyToken[]>({
    queryKey: ['my-tokens'],
    queryFn: async () => (await tokensAPI.getMyTokens()).data,
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  })
}

export function useActiveTokens() {
  const q = useMyTokens()
  const active = (q.data ?? []).filter((t) => isLiveStatus(t.status))
  return { ...q, active }
}
