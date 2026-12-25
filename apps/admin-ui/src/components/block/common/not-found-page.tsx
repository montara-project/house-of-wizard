import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { IconArrowLeft, IconError404 } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'

/** Full-page 404 for routes that do not exist. */
export default function NotFoundPage() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <EmptyState
        icon={IconError404}
        title="Page not found"
        description="The page you are looking for does not exist or has been moved."
        action={
          <Button asChild>
            <Link to="/dashboard">
              <IconArrowLeft />
              <span>Back to dashboard</span>
            </Link>
          </Button>
        }
      />
    </div>
  )
}
