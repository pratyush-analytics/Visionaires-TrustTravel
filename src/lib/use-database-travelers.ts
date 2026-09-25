import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { mapTravelerApiRecord } from '@/lib/traveler-data'
import type { Traveler } from '@/lib/traveler-data'

export function useDatabaseTravelers() {
  const [travelers, setTravelers] = useState<Traveler[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await api.travelers.getAll()
        if (!cancelled) {
          setTravelers((response.data ?? []).map(mapTravelerApiRecord))
          setError('')
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load travelers.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => { cancelled = true }
  }, [])

  return { travelers, loading, error }
}
