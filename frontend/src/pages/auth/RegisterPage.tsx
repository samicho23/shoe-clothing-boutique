import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { ArrowRight, Check, Chrome, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { AuthPageShell } from './LoginPage'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phoneNumber: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [error, setError] = useState('')
  const [canResendVerification, setCanResendVerification] = useState(false)
  const [loading, setLoading] = useState(false)
  const passwordsMatch = form.password === form.confirmPassword && form.confirmPassword.length > 0

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!termsAccepted) {
      setError('Please agree to the Terms of Service and Privacy Policy to continue.')
      return
    }
    if (!passwordsMatch) {
      setError('Your passwords do not match.')
      return
    }
    setError('')
    setCanResendVerification(false)
    setLoading(true)
    try {
      await register({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phoneNumber: form.phoneNumber.trim(), password: form.password })
      const verificationParams = new URLSearchParams({ email: form.email.trim() })
      if (next && next.startsWith('/')) verificationParams.set('next', next)
      navigate(`/verify-email?${verificationParams.toString()}`, { replace: true })
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        setError('This email or phone number may already be registered. Try signing in instead.')
      } else {
        setError('We could not complete registration. If your account was created, request a verification email.')
        setCanResendVerification(true)
      }
    } finally {
      setLoading(false)
    }
  }

  return <AuthPageShell variant="register" eyebrow="JOIN THE BOUTIQUE" title="Your wardrobe, in one place." description="Create an account to save your details, check out faster and follow every order.">
    <div className="register-heading"><h2>Create your account</h2><p>A few details and you&apos;re ready to shop.</p></div>
    <form className="auth-form" onSubmit={submit}>
      <button className="register-google" type="button"><Chrome size={17} />Continue with Google</button>
      <div className="register-divider"><span>OR USE YOUR EMAIL</span></div>
      <div className="register-form-grid">
        <label>First name<input required minLength={1} maxLength={40} placeholder="Elena" value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></label>
        <label>Last name<input required minLength={1} maxLength={40} placeholder="Morgan" value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></label>
        <label className="register-full">Email address<input required type="email" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label className="register-full">Phone number<input required type="tel" inputMode="tel" minLength={7} maxLength={30} placeholder="+251 911 234 567" value={form.phoneNumber} onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })} /></label>
        <label>Password<div className="password-field"><input required minLength={8} maxLength={128} type={showPassword ? 'text' : 'password'} placeholder="8+ characters" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
        <label>Confirm password<div className="password-field"><input required type={showPassword ? 'text' : 'password'} placeholder="Repeat password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} /></div></label>
      </div>
      <label className={`register-terms${error.startsWith('Please agree') ? ' register-terms-error' : ''}`}><input type="checkbox" checked={termsAccepted} aria-invalid={error.startsWith('Please agree')} onChange={(event) => { setTermsAccepted(event.target.checked); if (event.target.checked && error.startsWith('Please agree')) setError('') }} /><span aria-hidden="true">{termsAccepted && <Check size={11} />}</span>I agree to boutique’s <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {canResendVerification && <p className="auth-switch"><Link to={`/verify-email?email=${encodeURIComponent(form.email.trim())}`}>Request a verification email</Link></p>}
      <button className="auth-submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}<ArrowRight size={17} /></button>
      <p className="register-footnote">Free to join · Faster checkout · Order tracking</p>
    </form>
  </AuthPageShell>
}
