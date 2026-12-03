import rawUpdates from '@/content/updates.json'
import { CurrentUpdate, FutureGoal, GOAL_STATUSES, GoalStatus, UpdatesContent } from '@/lib/types/updates'

// Loads content/updates.json (hand-edited) into typed data, tolerating small
// mistakes so a bad entry never breaks the page.

const isGoalStatus = (v: unknown): v is GoalStatus =>
  typeof v === 'string' && (GOAL_STATUSES as readonly string[]).includes(v)

function loadUpdates(): UpdatesContent {
  const raw = rawUpdates as { currentUpdates?: unknown[]; futureGoals?: unknown[] }

  const currentUpdates: CurrentUpdate[] = (raw.currentUpdates ?? [])
    .map(item => item as Partial<CurrentUpdate>)
    .filter(item => typeof item.title === 'string' && item.title.trim() !== '')
    .map(item => ({ title: item.title!, description: item.description ?? '', date: item.date ?? '' }))

  const futureGoals: FutureGoal[] = (raw.futureGoals ?? [])
    .map(item => item as Partial<Omit<FutureGoal, 'status'>> & { status?: unknown })
    .filter(item => typeof item.title === 'string' && item.title.trim() !== '')
    .map(item => {
      if (!isGoalStatus(item.status)) {
        console.warn(`content/updates.json: unknown status "${String(item.status)}" on "${item.title}", using "planned"`)
      }
      return {
        title: item.title!,
        description: item.description ?? '',
        status: isGoalStatus(item.status) ? item.status : 'planned',
      }
    })

  return { currentUpdates, futureGoals }
}

export const updatesContent: UpdatesContent = loadUpdates()

// "2026-12-01" -> "Dec 1". Parsed as a local date so it never shifts a day.
export function formatUpdateDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return date
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// "Hybrid Design Services" -> "HDS", "Ford" -> "FO". Max 3 letters.
export function companyInitials(displayName: string): string {
  const words = displayName.split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return words.slice(0, 3).map(w => w[0]).join('').toUpperCase()
}
