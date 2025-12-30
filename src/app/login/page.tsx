'use client'

import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabaseBrowser'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)

  const signInWithGoogle = async () => {
    try {
      setLoading(true)
      const supabase = supabaseBrowser()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/`,
        },
      })
      if (error) throw error
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">เข้าสู่ระบบ</h1>
      <p className="text-sm text-gray-600">
        ใช้ Google เพื่อยืนยันตัวตน (ชื่อ/อีเมลจะยึดจาก Google)
      </p>
      <button
        onClick={signInWithGoogle}
        disabled={loading}
        className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-60"
      >
        {loading ? 'กำลังพาไปหน้า Google...' : 'เข้าสู่ระบบด้วย Google'}
      </button>
    </main>
  )
}

