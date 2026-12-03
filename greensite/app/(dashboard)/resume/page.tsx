'use client'

import { useRouter } from 'next/navigation'
import { ResumeComingSoonModal } from '@/components/layout/ResumeComingSoonModal'

// Resume matching is temporarily disabled until it's ready for launch.
// The sidebar link opens the popup in place (see components/layout/AppShell.tsx),
// so this page is only reached by visiting /resume directly. There's no
// previous page to return to in that case, so the popup leads to Jobs.
// The real page lives in ./ResumeMatchingPage.tsx and is intentionally NOT
// rendered here, so it can't be reached by dismissing or hiding this popup.
// To re-enable: replace this file's contents with `export { default } from './ResumeMatchingPage'`,
// remove the '/resume' click intercept in AppShell, and restore '/resume' in the sidebar badges.
export default function ResumeComingSoonPage() {
  const router = useRouter()
  return (
    <ResumeComingSoonModal
      onClose={() => router.push('/jobs')}
      closeLabel="Back to Jobs"
      dismissible={false}
    />
  )
}
