import { Database } from '@/lib/supabase'

// Types for tracked companies (from the DB) and the Updates page's
// hand-written release notes / roadmap in content/updates.json.

export type CompanyRow = Database['public']['Tables']['companies']['Row']

export type GoalStatus = 'in-progress' | 'planned' | 'exploring' | 'later'

export const GOAL_STATUSES: readonly GoalStatus[] = ['in-progress', 'planned', 'exploring', 'later']

/** Which roadmap column a goal sits in: "Short term" or "Long term". */
export type GoalTerm = 'short' | 'long'

export const GOAL_TERMS: readonly GoalTerm[] = ['short', 'long']

export interface CurrentUpdate {
  title: string
  description: string
  /** YYYY-MM-DD */
  date: string
}

export interface FutureGoal {
  title: string
  description: string
  status: GoalStatus
  term: GoalTerm
}

export interface UpdatesContent {
  currentUpdates: CurrentUpdate[]
  futureGoals: FutureGoal[]
}
