import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { SearchResults } from './types'

export const SEARCH_PAUSE_MS = 150

/** Search results for what's typed, asked for once the typing pauses. An empty box asks nothing. */
export function useSearch(text: string) {
  const typed = text.trim()
  const [settled, setSettled] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setSettled(typed), SEARCH_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [typed])

  return useQuery({
    queryKey: ['search', settled],
    queryFn: () => api<SearchResults>(`/search?q=${encodeURIComponent(settled)}`),
    enabled: typed !== '' && settled !== '',
    placeholderData: keepPreviousData,
  })
}
