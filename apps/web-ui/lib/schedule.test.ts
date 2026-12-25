import { expect, test } from 'bun:test'

import { formatSchedule } from './schedule'

test('shows Jakarta time whatever offset the date carries', () => {
  expect(formatSchedule('2026-12-25T12:00:00Z')).toBe('25/12/2026 19:00 WIB')
  expect(formatSchedule('2026-12-25T18:30:00Z')).toBe('26/12/2026 01:30 WIB')
  expect(formatSchedule('2026-12-25T19:00:00+07:00')).toBe('25/12/2026 19:00 WIB')
})
