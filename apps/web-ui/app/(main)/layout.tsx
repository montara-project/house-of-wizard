import PublicLayout from '@/components/layout/public/layout'
import { hasSession } from '@/lib/auth/handler'

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout isSignedIn={await hasSession()}>{children}</PublicLayout>
}
