import type { Stage } from '../lib/stages'

/** Matches backend/routes/search.py. */
export type Hit = { id: number; name: string; secondary: string }
export type DealHit = Hit & { stage: Stage }
export type SearchResults = { organizations: Hit[]; contacts: Hit[]; deals: DealHit[] }
