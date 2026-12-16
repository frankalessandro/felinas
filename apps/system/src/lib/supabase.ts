import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { env } from './env'
import { createLocalClient } from './localDb'
import { resolveLocalUser } from './localUser'

function createSupabase(): SupabaseClient<Database> {
  if (env.useLocalDb) {
    // `import.meta.env.DEV` es constante en el build: así el cliente local no llega al bundle de producción.
    if (import.meta.env.DEV) {
      return createLocalClient({ postgrestUrl: env.postgrestUrl, email: resolveLocalUser(env.localUser), jwtSecret: env.localJwtSecret })
    }
    throw new Error('El modo local solo existe en desarrollo.')
  }
  return createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
}

export const supabase = createSupabase()
