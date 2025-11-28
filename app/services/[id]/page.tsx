'use client'
export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Clock, Users, MapPin, Shield, CheckCircle, Mail,
  ArrowRight, ArrowLeft, Loader2, AlertCircle
} from 'lucide-react'
import { servicesAPI, authAPI, tokensAPI } from '@/lib/api'
import { toast } from 'sonner'

interface Service {
  id: string
  name: string
  description: string
  address: string
  geofenceRadius: number
  presenceGraceTime: number
  counterReachTime: number
  averageWaitTime: number
  _count: { tokens: number }
}

enum Step {
  SERVICE_DETAILS,
  EMAIL_VERIFICATION,
  CREATING_TOKEN,
}

export default function ServiceDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const serviceId = params.id as string

  const [service, setService] = useState<Service | null>(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(Step.SERVICE_DETAILS)

  // Email verification state
  const [email, setEmail] = useState('')
  const [emailOtp, setEmailOtp] = useState('')
  const [emailOtpSent, setEmailOtpSent] = useState(false)

  // Existing token check
  const [existingToken, setExistingToken] = useState<any>(null)
  const [checkingExisting, setCheckingExisting] = useState(false)

  // Loading states
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [creatingToken, setCreatingToken] = useState(false)

  useEffect(() => {
    fetchService()
  }, [serviceId])

  const fetchService = async () => {
    try {
      setLoading(true)
      const response = await servicesAPI.getById(serviceId)
      setService(response.data)
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        toast.error('Request timed out. Please check your connection.')
      } else if (error.response?.status === 404) {
        toast.error('Service not found')
      } else if (!error.response) {
        toast.error('Cannot connect to server. Is the backend running?')
      } else {
        toast.error('Failed to load service. Please try again.')
      }
      router.push('/services')
    } finally {
      setLoading(false)
    }
  }

  // Step 1: Email Verification
  const handleSendEmailOtp = async () => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error('Please enter a valid email')
      return
    }

    try {
      setSendingOtp(true)
      setCheckingExisting(true)

      // Check if email already has a token for this service
      const checkResponse = await tokensAPI.checkExisting(email, serviceId)

      if (checkResponse.data.hasToken) {
        // Email already has an active token
        setExistingToken(checkResponse.data.token)
        setSendingOtp(false)
        setCheckingExisting(false)
        return
      }

      // No existing token, proceed with OTP
      await authAPI.sendEmailOTP(email)
      setEmailOtpSent(true)
      toast.success('Verification code sent to your email')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send OTP')
    } finally {
      setSendingOtp(false)
      setCheckingExisting(false)
    }
  }

  const handleVerifyEmail = async () => {
    if (!emailOtp || emailOtp.length !== 6) {
      toast.error('Please enter the 6-digit code')
      return
    }

    try {
      setVerifying(true)
      const response = await authAPI.verifyEmailOTP(email, emailOtp)

      // Store tokens
      if (response.data.tokens) {
        localStorage.setItem('accessToken', response.data.tokens.accessToken)
        localStorage.setItem('refreshToken', response.data.tokens.refreshToken)
      }

      toast.success('Email verified successfully!')
      setStep(Step.CREATING_TOKEN)
      await createToken()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Invalid code')
      setVerifying(false)
    }
  }

  // Step 2: Create Token
  const createToken = async () => {
    try {
      setCreatingToken(true)
      const response = await tokensAPI.create(serviceId)
      toast.success('Token created successfully!')

      // Redirect to token dashboard
      setTimeout(() => {
        router.push(`/token/${response.data.token.id}`)
      }, 1000)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create token')
      setCreatingToken(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-aurora">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    )
  }

  if (!service) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => router.push('/services')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Services
        </motion.button>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Left: Service Info (Sticky) */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:sticky lg:top-8 h-fit"
          >
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
              <div className="gradient-ocean h-40 relative">
                <div className="absolute inset-0 bg-black/10"></div>
              </div>

              <div className="p-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                  {service.name}
                </h1>
                <p className="text-gray-600 mb-6">
                  {service.description}
                </p>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-2xl p-4">
                    <Users className="w-6 h-6 text-blue-600 mb-2" />
                    <p className="text-2xl font-bold text-blue-600">
                      {service._count.tokens}
                    </p>
                    <p className="text-sm text-gray-600">In Queue</p>
                  </div>

                  <div className="bg-purple-50 rounded-2xl p-4">
                    <Clock className="w-6 h-6 text-purple-600 mb-2" />
                    <p className="text-2xl font-bold text-purple-600">
                      {Math.round((service.averageWaitTime || 0) / 60)}m
                    </p>
                    <p className="text-sm text-gray-600">Avg. Wait</p>
                  </div>
                </div>

                {/* Location */}
                {service.address && (
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl">
                    <MapPin className="w-5 h-5 text-gray-600 mt-0.5" />
                    <div>
                      <p className="font-semibold text-gray-900">Location</p>
                      <p className="text-sm text-gray-600">{service.address}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Right: Token Issuance Flow */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="bg-white rounded-3xl shadow-2xl p-8">
              {/* Progress Steps */}
              <div className="flex items-center justify-between mb-8">
                {[
                  { icon: Shield, label: 'Verify', active: step === Step.EMAIL_VERIFICATION },
                  { icon: CheckCircle, label: 'Create', active: step === Step.CREATING_TOKEN },
                ].map((item, index) => (
                  <div key={index} className="flex items-center flex-1">
                    <div className={`flex flex-col items-center ${index > 0 ? 'ml-auto' : ''}`}>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        item.active
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-400'
                      }`}>
                        <item.icon className="w-6 h-6" />
                      </div>
                      <span className="text-xs mt-2 text-gray-600">{item.label}</span>
                    </div>
                    {index < 1 && (
                      <div className={`flex-1 h-1 mx-4 ${
                        step === Step.CREATING_TOKEN ? 'bg-blue-600' : 'bg-gray-200'
                      }`}></div>
                    )}
                  </div>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {/* EMAIL VERIFICATION */}
                {step === Step.EMAIL_VERIFICATION && (
                  <motion.div
                    key="email"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div className="text-center mb-8">
                      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Mail className="w-8 h-8 text-blue-600" />
                      </div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        Verify Your Email
                      </h2>
                      <p className="text-gray-600">
                        We'll send a verification code to your email
                      </p>
                    </div>

                    {!emailOtpSent ? (
                      <div>
                        <input
                          type="email"
                          placeholder="Enter your email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value)
                            setExistingToken(null) // Clear error when user changes email
                          }}
                          className="w-full px-4 py-4 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none mb-4"
                        />

                        {/* Existing Token Warning */}
                        {existingToken && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-4 p-5 bg-red-50 border-2 border-red-200 rounded-2xl"
                          >
                            <div className="flex items-start gap-3 mb-3">
                              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <h4 className="font-bold text-red-900 text-lg mb-1">
                                  Token Already Issued
                                </h4>
                                <p className="text-red-700 text-sm mb-3">
                                  This email has already been issued a token for{' '}
                                  <span className="font-semibold">{existingToken.serviceName}</span>{' '}
                                  today. You can only have one active token per service.
                                </p>

                                {/* Token Details */}
                                <div className="bg-white rounded-xl p-3 mb-3 border border-red-200">
                                  <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                      <span className="text-gray-600">Token Number:</span>
                                      <p className="font-bold text-gray-900">{existingToken.tokenNumber}</p>
                                    </div>
                                    <div>
                                      <span className="text-gray-600">Queue Position:</span>
                                      <p className="font-bold text-gray-900">#{existingToken.queuePosition}</p>
                                    </div>
                                  </div>
                                  <div className="mt-2">
                                    <span className="text-gray-600 text-sm">Status:</span>
                                    <span className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${
                                      existingToken.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                                      existingToken.status === 'CALLED' ? 'bg-blue-100 text-blue-700' :
                                      'bg-purple-100 text-purple-700'
                                    }`}>
                                      {existingToken.status}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={() => router.push(`/token/${existingToken.id}`)}
                                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                                >
                                  View Existing Token
                                  <ArrowRight className="w-5 h-5" />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}

                        <button
                          onClick={handleSendEmailOtp}
                          disabled={sendingOtp || !!existingToken}
                          className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          {sendingOtp ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              Checking...
                            </>
                          ) : (
                            <>
                              Send Code
                              <ArrowRight className="w-5 h-5" />
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-600 mb-4">
                          Enter the 6-digit code sent to <strong>{email}</strong>
                        </p>
                        <input
                          type="text"
                          maxLength={6}
                          placeholder="000000"
                          value={emailOtp}
                          onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-4 py-4 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none mb-4 text-center text-2xl tracking-widest font-bold"
                        />
                        <button
                          onClick={handleVerifyEmail}
                          disabled={verifying}
                          className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {verifying ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              Verifying...
                            </>
                          ) : (
                            'Verify Email'
                          )}
                        </button>
                        <button
                          onClick={() => setEmailOtpSent(false)}
                          className="w-full mt-2 py-2 text-blue-600 hover:underline"
                        >
                          Change Email
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* CREATING TOKEN */}
                {step === Step.CREATING_TOKEN && (
                  <motion.div
                    key="creating"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-12"
                  >
                    <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">
                      Creating Your Token...
                    </h2>
                    <p className="text-gray-600">
                      Please wait while we generate your queue token
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Start Flow Button */}
              {step === Step.SERVICE_DETAILS && (
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setStep(Step.EMAIL_VERIFICATION)}
                  className="w-full py-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-2xl flex items-center justify-center gap-3"
                >
                  Get Token Now
                  <ArrowRight className="w-6 h-6" />
                </motion.button>
              )}
            </div>

            {/* Info Cards */}
            <div className="mt-8 space-y-4">
              <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-4 flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-blue-900">Requirements</p>
                  <p className="text-sm text-blue-700">
                    You must stay within {service.geofenceRadius}m of the service location
                  </p>
                </div>
              </div>

              <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4 flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-900">Real-Time Updates</p>
                  <p className="text-sm text-green-700">
                    Get live notifications when it's your turn
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
