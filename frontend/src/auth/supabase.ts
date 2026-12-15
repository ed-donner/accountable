/** The one Supabase client, and the one place its library is imported. */
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'

export const supabase = createClient(import.meta.env.SUPABASE_URL, import.meta.env.SUPABASE_PUBLISHABLE_KEY)

/** True when the error means Supabase couldn't be reached, not that the request was refused. */
export const isUnreachable = isAuthRetryableFetchError
