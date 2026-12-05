import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { resendEmailVerification, verifyEmail } from '../../features/auth/authApi'
import { AuthPageShell } from './LoginPage'

type VerificationState = 'checking' | 'verified' | 'invalid' | 'idle' | 'sending' | 'sent'

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const next = params.get('next')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [state, setState] = useState<VerificationState>(token ? 'checking' : 'idle')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) {
      setState('idle')
      return
    }

    let active = true
    setState('checking')
    verifyEmail(token).then(() => {
      if (active) setState('verified')
    }).catch(() => {
      if (active) setState('invalid')
    })

    return () => { active = false }
  }, [token])

  const resend = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setState('sending')
    try {
      await resendEmailVerification(email.trim())
      setState('sent')
    } catch {
      setError('We could not send the verification email. Please try again.')
      setState('invalid')
    }
  }

  const heading = state === 'verified'
    ? 'Email verified'
    : state === 'checking'
      ? 'Verifying your email'
      : state === 'invalid'
        ? 'Verification link unavailable'
        : 'Check your email'
  const description = state === 'verified'
    ? 'Your account is ready. Sign in to continue.'
    : state === 'checking'
      ? 'Please wait while we confirm your email address.'
      : state === 'invalid'
        ? 'This link may have expired or already been used. Request a fresh link below.'
        : state === 'sent'
          ? 'If an unverified account exists for that email, a verification link has been sent.'
          : 'We sent a link to verify your email address. Open it to activate your account.'

  const loginUrl = next && next.startsWith('/') ? `/login?next=${encodeURIComponent(next)}` : '/login'

  return <AuthPageShell eyebrow="EMAIL VERIFICATION" title="One last step." description="Verify your email address to activate your boutique account.">
    <div className="auth-heading">
      <h2>{heading}</h2>
      <p>{description}</p>
    </div>
    {(state === 'idle' || state === 'invalid' || state === 'sent') && <form className="auth-form" onSubmit={resend}>
      <label>Email address<input required type="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit">{state === 'sent' ? 'Send another link' : 'Resend verification email'}<ArrowRight size={17} /></button>
    </form>}
    {state === 'sending' && <p role="status">Sending verification email...</p>}
    {state === 'verified' && <p className="auth-switch"><Link to={loginUrl}>Continue to sign in</Link></p>}
    {state !== 'verified' && <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>}
  </AuthPageShell>
}
