import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

const getEnv = (key: 'NEXT_PUBLIC_SUPABASE_URL' | 'NEXT_PUBLIC_SUPABASE_ANON_KEY') => {
  const value = process.env[key]
  if (!value) {
    throw new Error(
      `Missing ${key}. Create .env.local in the project root (yt-premium-tracker) and set ${key}.`
    )
  }
  return value
}

export const createSupabaseServerClient = async () => {
  // Next.js 16: cookies() is async
  const cookieStore = await cookies()

  return createServerClient(getEnv('NEXT_PUBLIC_SUPABASE_URL'), getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'), {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options })
        } catch {
          // Called from a Server Component. Safe to ignore when middleware is present.
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: '', ...options })
        } catch {
          // Called from a Server Component. Safe to ignore when middleware is present.
        }
      },
    },
  })
}
