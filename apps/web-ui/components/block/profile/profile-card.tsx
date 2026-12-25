import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@house-of-wizard/shared/components/ui/card'

interface ProfileCardProps {
  title: string
  children: React.ReactNode
}

/** Titled card of one profile tab. */
export default function ProfileCard({ title, children }: ProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-xl tracking-wide">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
