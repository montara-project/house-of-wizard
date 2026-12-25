import PublicFooter from './footer'
import PublicHeader from './header'

interface PublicLayoutProps {
  isSignedIn: boolean
  children: React.ReactNode
}

export default function PublicLayout({ isSignedIn, children }: PublicLayoutProps) {
  return (
    <>
      <PublicHeader isSignedIn={isSignedIn} />
      <main className="min-h-svh bg-brand-canvas pt-16">{children}</main>
      <PublicFooter />
    </>
  )
}
