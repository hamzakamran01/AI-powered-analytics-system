'use client'
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useSocket } from '@/lib/socket'
import { tokensAPI, presenceAPI } from '@/lib/api'
import { motion } from 'framer-motion'
import { Clock, Users, MapPin, CheckCircle, XCircle, AlertCircle, Printer, Download, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

interface Token {
  id: string
  tokenNumber: string
  status: string
  queuePosition: number
  estimatedWaitTime: number
  service: {
    name: string
    geofenceRadius: number
    latitude: number
    longitude: number
  }
}

interface QueueInfo {
  position: number
  ahead: number
  behind: number
  total: number
}

export default function TokenDashboard() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { socket, isConnected, joinToken, leaveToken } = useSocket()
  const tokenId = params.id as string
  const isPrintMode = searchParams.get('print') === 'true'

  const [token, setToken] = useState<Token | null>(null)
  const [queueInfo, setQueueInfo] = useState<QueueInfo | null>(null)
  const [isWithinGeofence, setIsWithinGeofence] = useState(false)
  const [distance, setDistance] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Geolocation tracking - define before use in useEffect
  const checkPresence = useCallback(async () => {
    if (!navigator.geolocation || !tokenId) {
      if (!navigator.geolocation) {
        toast.error('Geolocation is not supported by your browser')
      }
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords

        try {
          const response = await presenceAPI.checkPresence(
            tokenId,
            latitude,
            longitude,
            accuracy
          )

          setIsWithinGeofence(response.data.isWithinGeofence)
          setDistance(response.data.distance)

          if (!response.data.isWithinGeofence) {
            toast.warning(`You are ${Math.round(response.data.distance)}m away from the service location`)
          }
        } catch (error) {
          // Silently fail
        }
      },
      (error) => {
        toast.error('Unable to access location. Please enable location services.')
      },
      { enableHighAccuracy: true }
    )
  }, [tokenId])

  // Fetch initial token data
  useEffect(() => {
    if (!tokenId) return

    const fetchToken = async () => {
      setLoading(true)
      setError(null)
      try {
        const [tokenRes, positionRes] = await Promise.all([
          tokensAPI.getById(tokenId),
          tokensAPI.getPosition(tokenId),
        ])
        setToken(tokenRes.data)
        setQueueInfo(positionRes.data)
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to load token data'
        setError(errorMessage)
        console.error('Failed to fetch token:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchToken()
  }, [tokenId])

  // Join WebSocket room
  useEffect(() => {
    if (tokenId && socket && isConnected) {
      joinToken(tokenId)

      return () => {
        leaveToken(tokenId)
      }
    }
  }, [tokenId, socket, isConnected, joinToken, leaveToken])

  // Listen to WebSocket events
  useEffect(() => {
    if (!socket || !tokenId) return

    const handleTokenUpdate = (data: any) => {
      setToken(data.token)
      setQueueInfo(data.queueInfo)
    }

    const handleQueueUpdate = () => {
      // Refresh queue position - use current tokenId from closure
      const currentTokenId = tokenId
      if (currentTokenId) {
        tokensAPI.getPosition(currentTokenId).then((res) => {
          setQueueInfo(res.data)
        }).catch(() => {
          // Silently fail if position fetch fails
        })
      }
    }

    const handleYourTurn = () => {
      toast.success('It\'s your turn! Please proceed to the counter.', {
        duration: 10000,
      })

      // Trigger notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Your Turn!', {
          body: 'Please proceed to the counter.',
          icon: '/logo.png',
        })
      }
    }

    const handlePresenceCheck = () => {
      toast.info('Please enable location to confirm your presence')
      checkPresence()
    }

    const handleTokenCancelled = (data: any) => {
      toast.error(`Token cancelled: ${data.reason}`)
      router.push('/')
    }

    socket.on('token:update', handleTokenUpdate)
    socket.on('queue:update', handleQueueUpdate)
    socket.on('token:your_turn', handleYourTurn)
    socket.on('presence:check_required', handlePresenceCheck)
    socket.on('token:cancelled', handleTokenCancelled)

    return () => {
      socket.off('token:update', handleTokenUpdate)
      socket.off('queue:update', handleQueueUpdate)
      socket.off('token:your_turn', handleYourTurn)
      socket.off('presence:check_required', handlePresenceCheck)
      socket.off('token:cancelled', handleTokenCancelled)
    }
  }, [socket, tokenId, router, checkPresence])


  // Auto-check presence every 30 seconds
  useEffect(() => {
    if (!token || token.status !== 'ACTIVE') return

    const interval = setInterval(() => {
      checkPresence()
    }, 30000)

    // Initial check
    checkPresence()

    return () => clearInterval(interval)
  }, [token, checkPresence])

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  const handleCancelToken = async () => {
    if (!confirm('Are you sure you want to cancel this token?')) return

    try {
      await tokensAPI.cancel(tokenId, 'User cancelled')
      toast.success('Token cancelled successfully')
      router.push('/')
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to cancel token'
      toast.error(errorMessage)
    }
  }

  const handlePrint = () => {
    // Open print dialog
    window.print()
  }

  const handleDownloadPDF = async () => {
    try {
      toast.info('Generating PDF...')

      // Get the token card element
      const tokenCard = document.querySelector('.token-card') as HTMLElement
      if (!tokenCard) {
        toast.error('Failed to find token card')
        return
      }

      // Create a clone of the token card to render
      const clone = tokenCard.cloneNode(true) as HTMLElement

      // Create a temporary container
      const tempContainer = document.createElement('div')
      tempContainer.style.position = 'absolute'
      tempContainer.style.left = '-9999px'
      tempContainer.style.top = '0'
      tempContainer.style.width = '800px'
      tempContainer.style.background = 'white'
      tempContainer.style.padding = '40px'
      tempContainer.appendChild(clone)
      document.body.appendChild(tempContainer)

      // Generate canvas from the cloned element
      const canvas = await html2canvas(clone, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
      })

      // Remove temporary container
      document.body.removeChild(tempContainer)

      // Calculate PDF dimensions
      const imgWidth = 210 // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      // Create PDF
      const pdf = new jsPDF('p', 'mm', 'a4')
      const imgData = canvas.toDataURL('image/png')

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)

      // Download the PDF
      const fileName = `Token-${token?.tokenNumber || 'Unknown'}.pdf`
      pdf.save(fileName)

      toast.success('PDF downloaded successfully!')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.error('Failed to generate PDF. Please try using Print instead.')
    }
  }

  const handleShare = async () => {
    const shareUrl = window.location.href

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Token ${token?.tokenNumber}`,
          text: `My queue token for ${token?.service.name}`,
          url: shareUrl,
        })
      } catch (error) {
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(shareUrl)
        toast.success('Link copied to clipboard!')
      } catch (error) {
        toast.error('Failed to copy link')
      }
    }
  }

  // Auto-print if in print mode
  useEffect(() => {
    if (isPrintMode && token) {
      setTimeout(() => {
        window.print()
      }, 1000)
    }
  }, [isPrintMode, token])

  // Early returns AFTER all hooks
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary"></div>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800">Token not found</h2>
          <button
            onClick={() => router.push('/')}
            className="mt-4 px-6 py-2 bg-primary text-white rounded-lg hover:bg-blue-600"
          >
            Go Home
          </button>
        </div>
      </div>
    )
  }

  const progressPercentage = queueInfo?.total
    ? ((queueInfo.total - queueInfo.ahead) / queueInfo.total) * 100
    : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-8 px-4">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          body {
            background: white !important;
            margin: 0;
            padding: 0;
          }
          .no-print {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          .token-card {
            box-shadow: none !important;
            border: 3px solid #000 !important;
            page-break-inside: avoid;
            break-inside: avoid;
            margin: 0;
            padding: 30px !important;
          }
          .max-w-2xl {
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
        .print-only {
          display: none;
        }
      `}</style>

      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            {token.service.name}
          </h1>
          <div className="flex items-center justify-center gap-2 no-print">
            <div
              className={`h-3 w-3 rounded-full ${isConnected ? 'bg-success animate-pulse' : 'bg-gray-400'
                }`}
            />
            <span className="text-sm text-gray-600">
              {isConnected ? 'Live Updates' : 'Connecting...'}
            </span>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex gap-3 mb-6 no-print"
        >
          <button
            onClick={handlePrint}
            className="flex-1 px-4 py-3 bg-white border-2 border-blue-200 hover:border-blue-400 text-blue-600 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
          >
            <Printer className="w-5 h-5" />
            Print Token
          </button>

          <button
            onClick={handleDownloadPDF}
            className="flex-1 px-4 py-3 bg-white border-2 border-purple-200 hover:border-purple-400 text-purple-600 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
          >
            <Download className="w-5 h-5" />
            Save PDF
          </button>

          <button
            onClick={handleShare}
            className="px-4 py-3 bg-white border-2 border-gray-200 hover:border-gray-400 text-gray-600 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </motion.div>

        {/* Token Number Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="token-card bg-white rounded-3xl shadow-2xl p-8 mb-6"
        >
          {/* Print-only header */}
          <div className="print-only text-center mb-4 pb-4 border-b-2 border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800">Digital Queue Management System</h2>
            <p className="text-gray-600">Queue Token</p>
          </div>
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full mb-3">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
              <p className="text-blue-700 text-sm font-semibold">Digital Queue Token</p>
            </div>
            <p className="text-gray-600 text-sm mb-2">Your Token Number</p>
            <motion.h2
              key={token.tokenNumber}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              className="text-6xl md:text-7xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2"
            >
              {token.tokenNumber}
            </motion.h2>
            <p className="text-gray-500 text-sm">
              Issued: {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
            </p>
          </div>

          {/* Status Badge */}
          <div className="flex justify-center mb-6">
            <div className="relative">
              <span
                className={`relative z-10 px-8 py-3 rounded-2xl text-base font-bold shadow-lg ${token.status === 'ACTIVE'
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                  : token.status === 'CALLED'
                    ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white animate-pulse'
                    : token.status === 'IN_SERVICE'
                      ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                      : 'bg-gray-400 text-white'
                  }`}
              >
                {token.status === 'ACTIVE' && '✓ In Queue'}
                {token.status === 'CALLED' && '🔔 Your Turn - Please Proceed!'}
                {token.status === 'IN_SERVICE' && '⚡ Being Served'}
                {!['ACTIVE', 'CALLED', 'IN_SERVICE'].includes(token.status) && token.status}
              </span>
              {token.status === 'CALLED' && (
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl animate-ping opacity-75"></div>
              )}
            </div>
          </div>

          {/* Queue Position */}
          {queueInfo && (
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Position in Queue</span>
                <span className="text-3xl font-bold text-primary">
                  {queueInfo.ahead + 1}/{queueInfo.total}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercentage}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                />
              </div>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-blue-50 rounded-xl p-4 text-center">
              <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-blue-600">{queueInfo?.ahead || 0}</p>
              <p className="text-xs text-gray-600">Ahead of You</p>
            </div>

            <div className="bg-purple-50 rounded-xl p-4 text-center">
              <Clock className="w-6 h-6 text-purple-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-purple-600">
                {Math.round((token.estimatedWaitTime || 0) / 60)}
              </p>
              <p className="text-xs text-gray-600">Minutes (Est.)</p>
            </div>
          </div>

          {/* Presence Indicator */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6 no-print">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MapPin className={`w-5 h-5 ${isWithinGeofence ? 'text-success' : 'text-warning'}`} />
                <div>
                  <p className="font-semibold text-gray-800">
                    {isWithinGeofence ? 'Within Range' : 'Out of Range'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {Math.round(distance)}m away
                  </p>
                </div>
              </div>
              {isWithinGeofence ? (
                <CheckCircle className="w-8 h-8 text-success" />
              ) : (
                <AlertCircle className="w-8 h-8 text-warning" />
              )}
            </div>
          </div>

          {/* QR Code & Token URL (Print-only) */}
          <div className="print-only mt-6 pt-6 border-t-2 border-gray-200">
            <div className="text-center mb-4">
              <h3 className="font-bold text-gray-800 mb-2">Scan to View Live Status</h3>
              <div className="flex justify-center mb-3">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                  alt="QR Code"
                  className="border-2 border-gray-300 rounded-lg"
                />
              </div>
              <p className="text-xs text-gray-600 break-all px-4">
                {typeof window !== 'undefined' ? window.location.href : ''}
              </p>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 mb-4 text-sm">
              <h4 className="font-semibold text-gray-800 mb-2">Service Location</h4>
              <div className="flex items-start gap-2 text-gray-600">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p>{token.service.name}</p>
              </div>
            </div>

            <div className="text-center text-sm text-gray-600">
              <p className="mb-2 font-semibold">Keep this token safe. You will be called when it's your turn.</p>
              <p className="text-xs">Generated on: {new Date().toLocaleString()}</p>
              <p className="text-xs mt-2">Powered by DQMS - Digital Queue Management System</p>
            </div>
          </div>

          {/* Cancel Button */}
          <button
            onClick={handleCancelToken}
            className="w-full py-4 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-semibold hover:from-red-600 hover:to-red-700 transition-all shadow-lg hover:shadow-xl no-print"
          >
            Cancel Token
          </button>
        </motion.div>

        {/* Important Notes */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <h3 className="font-semibold text-gray-800 mb-3">Important:</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
              <span>Stay within {token.service.geofenceRadius}m of the service location</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
              <span>You'll receive a notification when it's your turn</span>
            </li>
            <li className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
              <span>Please reach the counter within 2 minutes when called</span>
            </li>
          </ul>
        </motion.div>
      </div>
    </div>
  )
}
