export const STORE_CURRENCY = 'ETB'

const amount = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formats money in Ethiopian birr, e.g. Br 4,250.00 */
export const formatCurrency = (value: number) => `Br ${amount.format(Number.isFinite(value) ? value : 0)}`
