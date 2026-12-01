'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { authAPI } from '@/lib/api'
import { apiErrorMessage } from '@/lib/queue'
import { useCompleteSignIn } from '@/hooks/useQueueData'
import { Button } from '@/components/ui/button'
import { Callout, Input, Label, OtpInput } from '@/components/ui/primitives'

const RESEND_SECONDS = 30
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type OtpStep = 'email' | 'code'

/**
 * Email → 6-digit code verification.
 * `beforeSend` can short-circuit (e.g. an existing token was found) by returning false.
 */
export function EmailOtpFlow({
  onVerified,
  beforeSend,
  onStepChange,
  submitLabel = 'Send code',
  verifyLabel = 'Verify & continue',
  disabled,
}: {
  onVerified: (email: string) => void | Promise<void>
  beforeSend?: (email: string) => Promise<boolean>
  onStepChange?: (step: OtpStep) => void
  submitLabel?: string
  verifyLabel?: string
  disabled?: boolean
}) {
  const completeSignIn = useCompleteSignIn()
  const [step, setStep] = useState<OtpStep>('email')
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => onStepChange?.(step), [step, onStepChange])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const normalized = email.trim().toLowerCase()
    if (!EMAIL_RE.test(normalized)) {
      setEmailError('Enter a valid email address, like name@example.com')
      return
    }
    setEmailError(null)
    setSending(true)
    try {
      if (beforeSend && !(await beforeSend(normalized))) return
      await authAPI.sendEmailOTP(normalized)
      setEmail(normalized)
      setCode('')
      setCodeError(null)
      setStep('code')
      setCooldown(RESEND_SECONDS)
      toast.success('Code sent', { description: `Check ${normalized} — it expires in 5 minutes.` })
    } catch (err) {
      setEmailError(apiErrorMessage(err, 'We couldn’t send the code. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  const resend = async () => {
    if (cooldown > 0) return
    setSending(true)
    try {
      await authAPI.sendEmailOTP(email)
      setCooldown(RESEND_SECONDS)
      setCode('')
      setCodeError(null)
      toast.success('A new code is on its way')
    } catch (err) {
      setCodeError(apiErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const verify = async (value = code) => {
    if (value.length !== 6) {
      setCodeError('Enter all 6 digits')
      return
    }
    setCodeError(null)
    setVerifying(true)
    try {
      const res = await authAPI.verifyEmailOTP(email, value)
      if (!res.data?.tokens) throw new Error('Verification failed')
      await completeSignIn(res.data.tokens, email)
      await onVerified(email)
    } catch (err) {
      setCodeError(apiErrorMessage(err, 'That code didn’t work. Check it and try again.'))
      setCode('')
    } finally {
      setVerifying(false)
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === 'email' ? (
        <motion.form
          key="email"
          onSubmit={send}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.18 }}
          noValidate
        >
          <Label htmlFor="otp-email">Email address</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              id="otp-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              invalid={!!emailError}
              disabled={disabled || sending}
              aria-describedby={emailError ? 'otp-email-error' : 'otp-email-hint'}
              onChange={(e) => {
                setEmail(e.target.value)
                if (emailError) setEmailError(null)
              }}
              className="pl-10"
            />
          </div>
          {emailError ? (
            <p id="otp-email-error" className="mt-2 text-sm text-danger-600">
              {emailError}
            </p>
          ) : (
            <p id="otp-email-hint" className="mt-2 text-xs text-ink-500">
              We’ll email you a 6-digit code. No password needed.
            </p>
          )}
          <Button type="submit" size="lg" block className="mt-5" loading={sending} disabled={disabled}>
            {sending ? 'Sending code…' : submitLabel}
            {!sending && <ArrowRight className="h-4 w-4" />}
          </Button>
        </motion.form>
      ) : (
        <motion.div
          key="code"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 12 }}
          transition={{ duration: 0.18 }}
        >
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-ink-50 px-3 py-2.5 text-sm">
            <span className="min-w-0 truncate text-ink-600">
              Code sent to <span className="font-semibold text-ink-900">{email}</span>
            </span>
            <button
              type="button"
              onClick={() => setStep('email')}
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Change
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              verify()
            }}
          >
            <Label>Verification code</Label>
            <OtpInput
              value={code}
              onChange={(v) => {
                setCode(v)
                if (codeError) setCodeError(null)
              }}
              onComplete={(v) => verify(v)}
              disabled={verifying}
              invalid={!!codeError}
              autoFocus
            />
            {codeError && (
              <Callout tone="danger" className="mt-3 py-2.5">
                {codeError}
              </Callout>
            )}
            <Button type="submit" size="lg" block className="mt-5" loading={verifying} disabled={code.length !== 6}>
              {verifying ? 'Verifying…' : verifyLabel}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-ink-500">
            Didn’t get it?{' '}
            {cooldown > 0 ? (
              <span className="tabular text-ink-400">Resend in {cooldown}s</span>
            ) : (
              <button
                type="button"
                onClick={resend}
                disabled={sending}
                className="font-medium text-brand-700 hover:text-brand-800 disabled:opacity-50"
              >
                Resend code
              </button>
            )}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
