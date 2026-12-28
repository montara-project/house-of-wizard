import { Badge } from '@house-of-wizard/shared/components/ui/badge'
import { Button } from '@house-of-wizard/shared/components/ui/button'

interface ProviderButtonProps {
  icon: React.ComponentType<React.HTMLAttributes<SVGElement>>
  label: string
  /** The provider is announced but does not work yet: disabled, with a "Soon" badge. */
  soon?: boolean
  disabled?: boolean
  onClick?: () => void
}

export default function ProviderButton({
  icon: Icon,
  label,
  soon = false,
  disabled = false,
  onClick,
}: ProviderButtonProps) {
  return (
    <Button
      variant="outline"
      type="button"
      className="h-11 w-full justify-start gap-3 px-4 text-base"
      disabled={soon || disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" className="size-5 opacity-100" />
      <span>{label}</span>
      {soon && (
        <Badge variant="secondary" size="sm" className="ms-auto">
          Soon
        </Badge>
      )}
    </Button>
  )
}
