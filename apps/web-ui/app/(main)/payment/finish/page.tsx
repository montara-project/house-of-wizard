import type { Metadata } from 'next'

import { redirect } from 'next/navigation'

import PaymentFinish from '@/components/block/payment/finish'
import { requireSession } from '@/lib/auth/handler'

export const metadata: Metadata = { title: 'Payment', robots: { index: false } }

interface PaymentFinishPageProps {
  // The payment provider returns the buyer here with the transaction as `order_id`.
  searchParams: Promise<{ order_id?: string | string[] }>
}

export default async function PaymentFinishPage({ searchParams }: PaymentFinishPageProps) {
  const { order_id: transactionId } = await searchParams
  if (typeof transactionId !== 'string') redirect('/webinar/batch')

  await requireSession(`/payment/finish?${new URLSearchParams({ order_id: transactionId })}`)

  return (
    <div className="flex min-h-[70svh] items-center justify-center px-4 py-12">
      <PaymentFinish transactionId={transactionId} />
    </div>
  )
}
