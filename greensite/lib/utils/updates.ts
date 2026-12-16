import rawUpdates from '@/content/updates.json'
import { CurrentUpdate, FutureGoal, GOAL_STATUSES, GOAL_TERMS, GoalStatus, GoalTerm, UpdatesContent } from '@/lib/types/updates'

export const DISCORD_URL = 'https://discord.gg/SduTEu4C6w'

// Loads content/updates.json (hand-edited) into typed data, tolerating small
// mistakes so a bad entry never breaks the page.

const isGoalStatus = (v: unknown): v is GoalStatus =>
  typeof v === 'string' && (GOAL_STATUSES as readonly string[]).includes(v)

const isGoalTerm = (v: unknown): v is GoalTerm =>
  typeof v === 'string' && (GOAL_TERMS as readonly string[]).includes(v)

function loadUpdates(): UpdatesContent {
  const raw = rawUpdates as { currentUpdates?: unknown[]; futureGoals?: unknown[] }

  const currentUpdates: CurrentUpdate[] = (raw.currentUpdates ?? [])
    .map(item => item as Partial<CurrentUpdate>)
    .filter(item => typeof item.title === 'string' && item.title.trim() !== '')
    .map(item => ({ title: item.title!, description: item.description ?? '', date: item.date ?? '' }))

  const futureGoals: FutureGoal[] = (raw.futureGoals ?? [])
    .map(item => item as Partial<Omit<FutureGoal, 'status' | 'term'>> & { status?: unknown; term?: unknown })
    .filter(item => typeof item.title === 'string' && item.title.trim() !== '')
    .map(item => {
      if (!isGoalStatus(item.status)) {
        console.warn(`content/updates.json: unknown status "${String(item.status)}" on "${item.title}", using "planned"`)
      }
      const status: GoalStatus = isGoalStatus(item.status) ? item.status : 'planned'
      if (item.term !== undefined && !isGoalTerm(item.term)) {
        console.warn(`content/updates.json: unknown term "${String(item.term)}" on "${item.title}"`)
      }
      // No (valid) term: work that's underway or planned is short term, ideas are long term.
      const term: GoalTerm = isGoalTerm(item.term)
        ? item.term
        : status === 'in-progress' || status === 'planned' ? 'short' : 'long'
      return { title: item.title!, description: item.description ?? '', status, term }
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
