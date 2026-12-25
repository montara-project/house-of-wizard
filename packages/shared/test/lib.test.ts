import { expect, test } from 'bun:test'

import { SignInSchema } from '../src/dtos/auth'
import { isAcceptedFile } from '../src/hooks/use-file-upload'
import { formatBytes } from '../src/lib/bytes'
import { discountedPrice, formatCurrency } from '../src/lib/currency'

test('formatCurrency prints whole rupiah', () => {
  expect(formatCurrency(1_500_000).replace(/\s/g, '')).toBe('Rp1.500.000')
})

test('discountedPrice rounds to whole rupiah', () => {
  expect(discountedPrice(999_999, 15)).toBe(849_999)
  expect(discountedPrice(500_000, 0)).toBe(500_000)
  expect(discountedPrice(500_000, 100)).toBe(0)
})

test('formatBytes', () => {
  expect(formatBytes(0)).toBe('0 Bytes')
  expect(formatBytes(1536)).toBe('1.5KB')
})

test('isAcceptedFile matches MIME groups and extensions', () => {
  const png = new File([''], 'a.PNG', { type: 'image/png' })
  expect(isAcceptedFile(png, 'image/*')).toBe(true)
  expect(isAcceptedFile(png, '.png,.jpg')).toBe(true)
  expect(isAcceptedFile(png, 'application/pdf')).toBe(false)
})

test('SignInSchema normalises the email', () => {
  expect(SignInSchema.parse({ email: ' Foo@Example.COM ', password: 'x' }).email).toBe(
    'foo@example.com'
  )
})
