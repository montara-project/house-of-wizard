'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import {
  isPaidStatus,
  PAYMENT_STATUS,
  type PaymentStatus,
} from '@house-of-wizard/shared/constants/payment'
import { axiosErrorMessage } from '@house-of-wizard/shared/lib/axios-error'
import { formatCurrency } from '@house-of-wizard/shared/lib/currency'
import { IconAlertTriangle, IconCircleCheck, IconCircleX, IconClock } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'

import type { Models } from '@/lib/api/models'

import { queries } from '@/lib/api/queries'

interface Outcome {
  icon: typeof IconClock
  title: string
  description: string
}

const PAID: Outcome = {
  icon: IconCircleCheck,
  title: 'Payment received',
  description: 'Your membership is active. See you in class!',
}

const PENDING: Outcome = {
  icon: IconClock,
  title: 'Waiting for your payment',
  description:
    'This page updates by itself once the payment arrives. You can safely close it and come back later.',
}

const CANCELED: Outcome = {
  icon: IconCircleX,
  title: 'Payment canceled',
  description: 'You have not been charged. Choose a plan to start again.',
}

const FAILED: Outcome = {
  icon: IconCircleX,
  title: 'Payment failed',
  description: 'The payment was declined or has expired. Choose a plan to try again.',
}

function outcomeOf(status: PaymentStatus): Outcome {
  if (isPaidStatus(status)) return PAID
  if (status === PAYMENT_STATUS.PENDING) return PENDING
  if (status === PAYMENT_STATUS.CANCELED) return CANCELED
  return FAILED
}

/** Result of a payment, as the API knows it rather than as the page URL claims. */
export default function PaymentFinish({ transactionId }: { transactionId: string }) {
  const { data, error, isLoading } = useQuery(queries.transactions.payment(transactionId))
  const transaction = data?.data

  if (isLoading) {
    return (
      <p role="status" className="py-20 text-muted-foreground">
        Checking your payment...
      </p>
    )
  }

  if (!transaction) {
    return (
      <EmptyState
        icon={IconAlertTriangle}
        title="Payment not found"
        description={axiosErrorMessage(error)}
        action={<ChoosePlan />}
      />
    )
  }

  const outcome = outcomeOf(transaction.payment_status)
  const planTitles = (transaction.details ?? []).map((detail) => detail.plan_title).filter(Boolean)

  return (
    <div role="status" className="flex w-full max-w-lg flex-col items-center">
      <EmptyState
        className="pb-6"
        icon={outcome.icon}
        title={outcome.title}
        description={outcome.description}
      />
      <dl className="mb-6 w-full space-y-3 rounded-2xl border border-border bg-card/80 p-6 text-sm">
        {planTitles.length > 0 && <Row label="Plan" value={planTitles.join(', ')} />}
        <Row label="Total" value={formatCurrency(transaction.total)} />
        <Row label="Order" value={transaction.id} />
      </dl>
      <NextStep transaction={transaction} />
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium break-all text-foreground">{value}</dd>
    </div>
  )
}

function NextStep({ transaction }: { transaction: Models.Transaction }) {
  if (isPaidStatus(transaction.payment_status)) {
    return (
      <Button asChild>
        <Link href="/profile">Go to my profile</Link>
      </Button>
    )
  }

  if (transaction.payment_status === PAYMENT_STATUS.PENDING && transaction.payment_url) {
    return (
      <Button asChild>
        <a href={transaction.payment_url}>Continue payment</a>
      </Button>
    )
  }

  return <ChoosePlan />
}

function ChoosePlan() {
  return (
    <Button asChild>
      <Link href="/webinar/batch#pricing">Choose a plan</Link>
    </Button>
  )
}
