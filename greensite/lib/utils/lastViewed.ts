'use client'

import { useSyncExternalStore } from 'react'

// Remembers (per user, per page, in this browser) when the user last opened a
// page, so sidebar badges can count only the jobs they haven't seen yet.

const listeners = new Set<() => void>()

function storageKey(userId: string, page: string) {
  return `lastViewed:${userId}:${page}`
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null   // storage blocked (e.g. private mode): treat as never viewed
  }
}

export function markViewed(userId: string, page: string) {
  try {
    localStorage.setItem(storageKey(userId, page), new Date().toISOString())
  } catch {
    // storage blocked: the badge just won't remember, nothing else breaks
  }
  listeners.forEach(l => l())
}

// ISO timestamp of the user's last visit to `page`, or null if never visited.
export function useLastViewed(userId: string | undefined, page: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (userId ? read(storageKey(userId, page)) : null),
    () => null,
  )
}
