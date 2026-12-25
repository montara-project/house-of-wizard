import { Badge } from '@house-of-wizard/shared/components/ui/badge'
import {
  isPaidStatus,
  PAYMENT_STATUS,
  type PaymentStatus,
} from '@house-of-wizard/shared/constants/payment'

function statusVariant(status: PaymentStatus) {
  if (isPaidStatus(status)) return 'success'
  if (status === PAYMENT_STATUS.PENDING) return 'warning'
  return 'destructive'
}

export default function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant={statusVariant(status)} appearance="light" size="sm" className="capitalize">
      {status}
    </Badge>
  )
}
