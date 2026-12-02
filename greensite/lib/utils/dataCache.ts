'use client'

import { useEffect, useSyncExternalStore } from 'react'

// A tiny in-memory cache shared by every dashboard page. It lives for the whole
// browser session (module state survives client-side navigation), so switching
// back to a tab renders its last-loaded data instantly instead of flashing an
// empty/loading state, while a fresh copy loads quietly in the background.

export interface Resource<T> {
  key: string
  fetch: () => Promise<T>
}

interface Entry {
  data: unknown
  loaded: boolean   // true once the first load finished (successfully or not)
  error: unknown
}

const EMPTY: Entry = { data: undefined, loaded: false, error: null }
const entries = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()
const resources = new Map<string, Resource<unknown>>()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach(l => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

// Returns the same object for the same key, so resources are safe to use as
// effect dependencies.
export function defineResource<T>(key: string, fetch: () => Promise<T>): Resource<T> {
  let r = resources.get(key)
  if (!r) {
    r = { key, fetch }
    resources.set(key, r)
  }
  return r as Resource<T>
}

// Fetch a resource and store the result. Concurrent calls share one request.
export function loadResource<T>(r: Resource<T>): Promise<T> {
  const pending = inflight.get(r.key)
  if (pending) return pending as Promise<T>

  const p = r.fetch()
    .then(data => {
      entries.set(r.key, { data, loaded: true, error: null })
      emit()
      return data
    })
    .catch(error => {
      // Keep whatever data we had; just record the error.
      const prev = entries.get(r.key) ?? EMPTY
      entries.set(r.key, { ...prev, loaded: true, error })
      emit()
      throw error
    })
    .finally(() => { inflight.delete(r.key) })

  inflight.set(r.key, p)
  return p
}

// Update cached data locally (e.g. after the user deletes or edits something).
export function setResource<T>(r: Resource<T>, update: (prev: T | undefined) => T) {
  const prev = entries.get(r.key)
  entries.set(r.key, { data: update(prev?.data as T | undefined), loaded: true, error: null })
  emit()
}

// Read a resource and refresh it in the background whenever the component
// mounts. `loaded` is false only until the very first load finishes.
export function useResource<T>(r: Resource<T> | null): { data: T | undefined; loaded: boolean; error: unknown } {
  const entry = useSyncExternalStore(
    subscribe,
    () => (r ? entries.get(r.key) ?? EMPTY : EMPTY),
    () => EMPTY,
  )

  useEffect(() => {
    if (r) loadResource(r).catch(err => console.error(`Failed to load ${r.key}:`, err))
  }, [r])

  return { data: entry.data as T | undefined, loaded: entry.loaded, error: entry.error }
}
