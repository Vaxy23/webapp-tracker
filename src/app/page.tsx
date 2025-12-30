import Link from 'next/link'
import { getSessionAndRole, supabaseServer } from '@/lib/supabaseServer'

export default async function Home() {
  const { session, isAdmin } = await getSessionAndRole()

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">YT Premium Tracker</h1>
          <p className="text-sm text-gray-600">
            ระบบแจ้งโอน + ติดตามรอบบิล (ตัดรอบวันที่ 1) จำกัด 6 คน
          </p>
        </div>

        {session ? (
          <form
            action={async () => {
              'use server'
              const supabase = await supabaseServer()
              await supabase.auth.signOut()
            }}
          >
            <button className="rounded-md bg-black px-4 py-2 text-white">
              ออกจากระบบ
            </button>
          </form>
        ) : (
          <Link
            className="rounded-md bg-black px-4 py-2 text-white"
            href="/login"
          >
            เข้าสู่ระบบ
          </Link>
        )}
      </header>

      <section className="mt-8 rounded-lg border p-4">
        <h2 className="font-semibold">สถานะผู้ใช้</h2>
        {session ? (
          <div className="mt-2 text-sm">
            <div>
              <span className="text-gray-600">ชื่อ:</span>{' '}
              {session.user.user_metadata?.full_name ?? '-'}
            </div>
            <div>
              <span className="text-gray-600">อีเมล:</span>{' '}
              {session.user.email}
            </div>
            <div>
              <span className="text-gray-600">สิทธิ์:</span>{' '}
              {isAdmin ? 'Admin' : 'User'}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-600">
            ยังไม่ได้เข้าสู่ระบบ
          </p>
        )}
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link
          href="/submit"
          className="rounded-lg border p-4 hover:bg-gray-50"
        >
          <div className="font-semibold">แจ้งโอน</div>
          <div className="text-sm text-gray-600">อัปโหลดสลิปและระบุจำนวนเดือน</div>
        </Link>

        <Link
          href="/status"
          className="rounded-lg border p-4 hover:bg-gray-50"
        >
          <div className="font-semibold">ดูสถานะ</div>
          <div className="text-sm text-gray-600">ดูวันหมดอายุและรายการชำระ</div>
        </Link>

        <Link
          href="/admin"
          className="rounded-lg border p-4 hover:bg-gray-50"
        >
          <div className="font-semibold">Admin</div>
          <div className="text-sm text-gray-600">อนุมัติ/ปฏิเสธสลิป</div>
        </Link>
      </section>

      <footer className="mt-10 text-xs text-gray-500">
        หมายเหตุ: ต้องตั้งค่า Google Provider + Redirect URLs ใน Supabase ก่อน
        ถึงจะล็อกอินได้
      </footer>
    </main>
  )
}
