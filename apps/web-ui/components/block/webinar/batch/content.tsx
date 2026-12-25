import CoursesDetailSection from './courses-detail'
import CurriculumSection from './curriculum'
import HeroSection from './hero'
import PricingSection from './pricing'

export default function WebinarBatchContent({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <HeroSection />
      <CoursesDetailSection />
      <CurriculumSection />
      <PricingSection isSignedIn={isSignedIn} />
    </div>
  )
}
