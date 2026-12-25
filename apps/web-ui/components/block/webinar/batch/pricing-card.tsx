import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { formatCurrency } from '@house-of-wizard/shared/lib/currency'
import { IconCheck } from '@tabler/icons-react'

import type { Models } from '@/lib/api/models'

interface PricingCardProps {
  plan: Models.WebinarPlan
  onSelect: () => void
  /** The checkout of this plan is being opened. */
  isOpening: boolean
  disabled: boolean
}

export function PricingCard({ plan, onSelect, isOpening, disabled }: PricingCardProps) {
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card/80 p-8 shadow-xs backdrop-blur transition-all duration-300 hover:border-primary/30 hover:shadow-lg">
      <div className="mb-6">
        <h3 className="font-serif text-xl font-bold tracking-wide text-foreground sm:text-2xl">
          {plan.title}
        </h3>
        <p className="mt-2 tracking-wide text-muted-foreground">{plan.description}</p>
      </div>

      <div className="mb-6">
        <span className="text-2xl font-bold text-foreground sm:text-4xl">
          {formatCurrency(plan.selling_price)}
        </span>
        <span className="ml-2 text-2xl tracking-wide text-muted-foreground">,-</span>
      </div>

      <ul className="mb-8 grow space-y-4">
        {plan.features.map((feature) => (
          <li key={feature.text} className="flex items-start gap-3">
            <IconCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <span className="font-medium text-foreground/80">{feature.text}</span>
          </li>
        ))}
      </ul>

      <Button
        onClick={onSelect}
        disabled={disabled}
        className="h-11 w-full rounded-xl font-serif font-semibold tracking-wide"
      >
        {isOpening ? 'Opening payment...' : 'Select Plan'}
      </Button>
    </div>
  )
}

export function PricingCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-8 shadow-xs">
      <div className="mb-6 flex flex-col gap-4">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-6 w-5/6" />
      </div>
      <Skeleton className="mb-6 h-10 w-1/2" />
      <div className="mb-8 space-y-4">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-4 w-3/4" />
        ))}
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  )
}
