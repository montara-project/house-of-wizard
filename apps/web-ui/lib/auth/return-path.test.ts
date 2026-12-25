import { expect, test } from 'bun:test'

import { DEFAULT_RETURN_PATH, safeReturnPath, signInPath } from './return-path'

test('keeps paths of this site', () => {
  expect(safeReturnPath('/webinar/batch')).toBe('/webinar/batch')
  expect(safeReturnPath('/payment/finish?order_id=1')).toBe('/payment/finish?order_id=1')
})

test('refuses anything that leaves the site', () => {
  const hostile = [
    null,
    '',
    'webinar',
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/\t/evil.test',
    '/.//evil.test',
    'javascript:alert(1)',
  ]
  for (const value of hostile) expect(safeReturnPath(value)).toBe(DEFAULT_RETURN_PATH)
})

test('round-trips a path through the sign-in URL', () => {
  const url = new URL(signInPath('/payment/finish?order_id=1&x=2'), 'http://site.invalid')
  expect(url.searchParams.get('next')).toBe('/payment/finish?order_id=1&x=2')
})
