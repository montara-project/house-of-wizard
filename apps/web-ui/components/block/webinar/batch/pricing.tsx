'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { IconReceiptOff } from '@tabler/icons-react'
import { useMutation, useQuery } from '@tanstack/react-query'

import { queries } from '@/lib/api/queries'
import { signInPath } from '@/lib/auth/return-path'

import { PricingCard, PricingCardSkeleton } from './pricing-card'

const PRICING_PATH = '/webinar/batch#pricing'

export default function PricingSection({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section id="pricing" className="mb-20 scroll-mt-24">
      <h2 className="mb-10 text-center font-serif text-xl font-bold tracking-wide text-foreground sm:text-3xl">
        Choose Your Plan
      </h2>
      <Plans isSignedIn={isSignedIn} />
    </section>
  )
}

function Plans({ isSignedIn }: { isSignedIn: boolean }) {
  const { data, isLoading } = useQuery(queries.webinars.activePlans())
  const checkout = useMutation(queries.transactions.checkout())
  const plans = data?.data ?? []

  const selectPlan = (planId: string) => {
    if (!isSignedIn) {
      window.location.assign(signInPath(PRICING_PATH))
      return
    }

    checkout.mutate(planId, {
      onSuccess: (session) => window.location.assign(session.payment_url),
      onError: toastAxiosError,
    })
  }

  if (!isLoading && plans.length === 0) return <NoPlans />

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
      {isLoading && Array.from({ length: 2 }, (_, index) => <PricingCardSkeleton key={index} />)}
      {plans.map((plan) => (
        <PricingCard
          key={plan.id}
          plan={plan}
          onSelect={() => selectPlan(plan.id)}
          isOpening={checkout.isPending && checkout.variables === plan.id}
          disabled={checkout.isPending}
        />
      ))}
    </div>
  )
}

function NoPlans() {
  return (
    <EmptyState
      icon={IconReceiptOff}
      title="No Plans Available"
      description="No pricing plans are currently available for this webinar. Reach out to the team and we'll help you join the next cohort."
      action={
        <Button radius="full" className="h-10 px-5 font-semibold" asChild>
          <a href="mailto:info@house-of-wizard.xyz">Contact the team</a>
        </Button>
      }
    />
  )
}
