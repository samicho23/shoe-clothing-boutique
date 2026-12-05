import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { verifyOrderPayment, type PlacedOrder } from '../../features/public/publicApi'
import { formatCurrency } from '../../utils/formatCurrency'

type State = 'checking' | 'paid' | 'unpaid' | 'error'

export function PaymentReturnPage() {
  const [params] = useSearchParams()
  const queryClient = useQueryClient()
  const reference = params.get('reference') ?? ''
  const isDemo = params.get('demo') === '1'
  const [state, setState] = useState<State>(isDemo ? 'unpaid' : 'checking')
  const [order, setOrder] = useState<PlacedOrder | null>(null)
  const [message, setMessage] = useState('')
  const [confirming, setConfirming] = useState(false)

  const verify = async () => {
    setConfirming(true)
    try {
      const result = await verifyOrderPayment(reference)
      setOrder(result)
      setState(result.paid ? 'paid' : 'unpaid')
      if (result.paid) {
        await queryClient.invalidateQueries({ queryKey: ['my-orders'] })
        await queryClient.invalidateQueries({ queryKey: ['public-catalog'] })
      } else {
        setMessage('The payment has not been completed yet. If you were charged, give it a minute and refresh.')
      }
    } catch (error) {
      const detail = (error as { response?: { data?: { error?: string } } }).response?.data?.error
      setMessage(detail ?? 'We could not confirm the payment with Chapa.')
      setState('error')
    } finally {
      setConfirming(false)
    }
  }

  useEffect(() => {
    if (isDemo || !reference) return
    void verify()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo, reference])

  const heading = useMemo(() => {
    if (!reference) return 'We lost track of that order.'
    if (state === 'checking') return 'Confirming your payment…'
    if (state === 'paid') return 'Payment received.'
    if (state === 'error') return 'We could not confirm your payment.'
    return isDemo ? 'Demo checkout' : 'Payment not completed.'
  }, [isDemo, reference, state])

  return <section className="store-section store-missing store-confirmation">
    <div className={`store-confirm-icon ${state === 'unpaid' || state === 'error' ? 'is-muted' : ''}`}>
      {state === 'checking' ? <Loader2 size={24} className="store-spin" /> : state === 'paid' ? <CheckCircle2 size={26} /> : <XCircle size={26} />}
    </div>
    <p className="store-kicker">{isDemo ? 'Chapa is not configured' : 'Chapa · telebirr · bank · card'}</p>
    <h1>{heading}</h1>
    {!reference
      ? <p className="store-muted">Open your account to see the status of your orders.</p>
      : state === 'checking'
        ? <p className="store-muted">We are checking the final status of transaction {reference}.</p>
        : state === 'paid'
          ? <>
              <p className="store-muted">Order {order?.reference ?? reference} is confirmed and now being prepared{order ? ` — ${formatCurrency(order.total)} paid` : ''}.</p>
              {order && <dl className="store-confirm-summary">
                {order.items.map((item) => <div key={item.variantId}><dt>{item.quantity} × {item.productName}</dt><dd>{formatCurrency(item.lineTotal)}</dd></div>)}
                <div><dt>Shipping to</dt><dd>{order.address}, {order.city}</dd></div>
                <div className="total"><dt>Total paid</dt><dd>{formatCurrency(order.total)}</dd></div>
              </dl>}
            </>
          : <p className="store-muted">{message || 'This order is still awaiting payment. You can try again from your account.'}</p>}

    {isDemo && state !== 'paid' && reference && <div className="store-demo-panel">
      <b>Demo checkout</b>
      <p>No Chapa secret key is configured, so this page stands in for Chapa&apos;s hosted checkout. Approving here marks the order paid exactly as a real Telebirr confirmation would.</p>
      <div className="store-demo-methods">
        <span>Telebirr</span><span>CBE Birr</span><span>Awash Birr</span><span>Bank transfer</span><span>Card</span>
      </div>
      <button className="store-button" onClick={verify} disabled={confirming}>{confirming ? 'Approving…' : 'Approve demo payment'}</button>
    </div>}

    {state === 'unpaid' && !isDemo && reference && <button className="store-button" onClick={verify} disabled={confirming}>{confirming ? 'Checking…' : 'Check again'}</button>}

    <div className="store-confirm-actions">
      <Link to="/account" className="store-button ghost">Your orders</Link>
      <Link to="/shop" className="store-button">Continue shopping</Link>
    </div>
  </section>
}
