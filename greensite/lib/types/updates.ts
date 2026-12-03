import { Database } from '@/lib/supabase'

// Types for the Updates page: tracked companies (from the DB) and the
// hand-written release notes / roadmap in content/updates.json.

export type CompanyRow = Database['public']['Tables']['companies']['Row']

export type GoalStatus = 'in-progress' | 'planned' | 'exploring'

export const GOAL_STATUSES: readonly GoalStatus[] = ['in-progress', 'planned', 'exploring']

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
}

export interface UpdatesContent {
  currentUpdates: CurrentUpdate[]
  futureGoals: FutureGoal[]
}
