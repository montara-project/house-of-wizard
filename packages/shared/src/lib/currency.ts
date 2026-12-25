const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

/** Format a whole-rupiah amount, such as `Rp 1.500.000`. */
export function formatCurrency(amount: number): string {
  return rupiah.format(amount)
}

/** Price after a percentage discount, rounded to whole rupiah. */
export function discountedPrice(price: number, discountPercent: number): number {
  return Math.round(price * (1 - discountPercent / 100))
}
