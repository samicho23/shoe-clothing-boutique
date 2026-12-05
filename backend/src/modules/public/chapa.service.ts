/**
 * Chapa payment gateway adapter.
 *
 * Chapa is an Ethiopian gateway that accepts telebirr, CBE Birr, Awash Birr,
 * M-Pesa, bank transfers and cards through one hosted checkout page, so the
 * boutique never handles wallet PINs or card numbers itself.
 *
 * When CHAPA_SECRET_KEY is not configured the adapter falls back to a local
 * demo checkout so the full order -> pay -> verify flow can be exercised
 * without live credentials.
 */

const CHAPA_BASE_URL = (process.env.CHAPA_BASE_URL ?? 'https://api.chapa.co/v1').replace(/\/$/, '')
const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY?.trim()
const FRONTEND_URL = (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const PUBLIC_API_URL = (process.env.PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(/\/$/, '')

export type PaymentMode = 'live' | 'test' | 'demo'

export const chapaConfigured = Boolean(CHAPA_SECRET_KEY)
export const paymentMode: PaymentMode = CHAPA_SECRET_KEY
  ? process.env.CHAPA_MODE === 'live' ? 'live' : 'test'
  : 'demo'

export const SUPPORTED_METHODS = [
  { id: 'telebirr', label: 'Telebirr', hint: 'Ethio Telecom mobile wallet' },
  { id: 'cbebirr', label: 'CBE Birr', hint: 'Commercial Bank of Ethiopia wallet' },
  { id: 'awashbirr', label: 'Awash Birr', hint: 'Awash Bank wallet' },
  { id: 'bank', label: 'Bank transfer', hint: 'CBE, Awash, Dashen, Abyssinia' },
  { id: 'card', label: 'Card', hint: 'Visa and Mastercard' },
] as const

type InitializeInput = {
  orderReference: string
  amount: number
  email: string
  firstName: string
  lastName: string
  phoneNumber: string
}

export type PaymentSession = {
  txRef: string
  checkoutUrl: string
  mode: PaymentMode
}

const splitName = (input: InitializeInput) => ({
  firstName: input.firstName || 'Online',
  lastName: input.lastName || 'Customer',
})

export const initializeChapaPayment = async (input: InitializeInput): Promise<PaymentSession> => {
  const txRef = `ORD-${input.orderReference}-${Date.now()}`
  const returnUrl = `${FRONTEND_URL}/checkout/return?reference=${encodeURIComponent(input.orderReference)}`
  const callbackUrl = `${PUBLIC_API_URL}/payments/chapa/webhook`

  if (!CHAPA_SECRET_KEY) {
    const demoUrl = `${returnUrl}&demo=1&tx_ref=${encodeURIComponent(txRef)}`
    return { txRef, checkoutUrl: demoUrl, mode: 'demo' }
  }

  const { firstName, lastName } = splitName(input)
  const response = await fetch(`${CHAPA_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${CHAPA_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amount.toFixed(2),
      currency: 'ETB',
      email: input.email,
      first_name: firstName,
      last_name: lastName,
      phone_number: input.phoneNumber,
      tx_ref: txRef,
      return_url: returnUrl,
      callback_url: callbackUrl,
      customization: {
        title: 'Boutique Maison',
        description: `Order ${input.orderReference}`,
      },
    }),
  })

  const payload = (await response.json().catch(() => ({}))) as {
    status?: string
    message?: string
    data?: { checkout_url?: string }
  }

  if (!response.ok || payload.status !== 'success' || !payload.data?.checkout_url) {
    throw new Error(payload.message ?? 'Chapa could not start this payment. Please try again.')
  }

  return { txRef, checkoutUrl: payload.data.checkout_url, mode: paymentMode }
}

export type VerifyResult = { paid: boolean; status: string; amount?: number }

export const verifyChapaPayment = async (txRef: string): Promise<VerifyResult> => {
  if (!CHAPA_SECRET_KEY) {
    // Demo mode: the local checkout page is the source of truth for the attempt.
    return txRef ? { paid: true, status: 'demo' } : { paid: false, status: 'missing_reference' }
  }

  const response = await fetch(`${CHAPA_BASE_URL}/transaction/verify/${encodeURIComponent(txRef)}`, {
    headers: { Authorization: `Bearer ${CHAPA_SECRET_KEY}` },
  })

  const payload = (await response.json().catch(() => ({}))) as {
    status?: string
    data?: { status?: string; amount?: string | number }
  }

  if (!response.ok || payload.status !== 'success') {
    return { paid: false, status: payload.data?.status ?? 'failed' }
  }

  return {
    paid: payload.data?.status === 'success',
    status: payload.data?.status ?? 'unknown',
    amount: payload.data?.amount === undefined ? undefined : Number(payload.data.amount),
  }
}
