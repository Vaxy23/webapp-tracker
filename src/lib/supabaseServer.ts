import { createSupabaseServerClient } from '@/lib/utils/supabase/server'

// Helper to get the current user session
export const getCurrentUser = async () => {
  const supabase = await createSupabaseServerClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  return session?.user ?? null
}

// Helper to check if user is admin
export const isUserAdmin = async (email: string) => {
  if (!email) return false
  return email === 'jiratuzu@gmail.com'
}

// Helper to get session and check if user is admin
export const getSessionAndRole = async () => {
  const supabase = await createSupabaseServerClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const isAdmin = session?.user?.email === 'jiratuzu@gmail.com'
  return { session, isAdmin }
}

export const supabaseServer = createSupabaseServerClient
