'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createSupabaseBrowserClient } from '@/lib/utils/supabase/client'

type PaymentRow = {
  id: string
  reference_code: string
  months_paid: number
  amount: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  slip_path: string | null
  admin_note: string | null
}

type MemberRow = {
  id: string
  email: string | null
  full_name: string | null
}

type PaymentWithMember = PaymentRow & { member: MemberRow | null }

type SettingsRow = {
  seat_limit: number
}

export default function AdminPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), [])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [payments, setPayments] = useState<PaymentWithMember[]>([])
  const [seatLimit, setSeatLimit] = useState<number>(6)
  const [activeCount, setActiveCount] = useState<number | null>(null)

  const adminEmail = 'jiratuzu@gmail.com'

  const load = async () => {
    setError(null)
    setLoading(true)
    try {
      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser()
      if (userErr) throw userErr
      if (!user) {
        setError('กรุณาเข้าสู่ระบบก่อน')
        return
      }
      if (user.email !== adminEmail) {
        setError('คุณไม่มีสิทธิ์เข้าหน้านี้')
        return
      }

      const { data: settings } = await supabase
        .from('settings')
        .select('seat_limit')
        .limit(1)
        .maybeSingle<SettingsRow>()

      if (settings?.seat_limit) setSeatLimit(settings.seat_limit)

      // NOTE: admin read is not enabled by RLS in current schema.
      // This page will work only after we add server-side admin endpoints (service role)
      // or add admin RLS policy.
      const { data, error: payErr } = await supabase
        .from('payments')
        .select(
          'id, reference_code, months_paid, amount, status, created_at, slip_path, admin_note, member:members(id, email, full_name)'
        )
        .order('created_at', { ascending: false })

      if (payErr) throw payErr

      const rows = (data ?? []) as unknown as Array<
        PaymentRow & { member: MemberRow[] | MemberRow | null }
      >

      const normalized: PaymentWithMember[] = rows.map((r) => ({
        ...r,
        member: Array.isArray(r.member) ? (r.member[0] ?? null) : (r.member ?? null),
      }))

      setPayments(normalized)

      // Active count (will also require admin privileges). Placeholder.
      setActiveCount(null)
    } catch (e: any) {
      setError(e?.message ?? 'เกิดข้อผิดพลาด')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const getSlipUrl = (path: string | null) => {
    if (!path) return null
    const { data } = supabase.storage.from('slips').getPublicUrl(path)
    return data.publicUrl
  }

  return (
    <main className="mx-auto max-w-6xl p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Admin</h1>
        <Link className="text-sm underline" href="/">
          กลับหน้าแรก
        </Link>
      </header>

      <div className="mt-2 text-sm text-gray-600">
        Seat limit: {seatLimit}
        {activeCount !== null ? ` | Active: ${activeCount}` : ''}
      </div>

      {/* เตือนแบบ B: เต็มแล้วยังอนุมัติได้ แต่เตือน */}
      {activeCount !== null && activeCount > seatLimit && (
        <div className="mt-4 rounded-md border bg-yellow-50 p-3 text-sm text-yellow-900">
          เตือน: จำนวนสมาชิก active เกิน {seatLimit} คนแล้ว (ยังอนุมัติได้ตามโหมด B)
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-gray-600">กำลังโหลด...</p>
      ) : error ? (
        <p className="mt-6 rounded-md border bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <section className="mt-6 overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left">
                <th className="p-3">เวลา</th>
                <th className="p-3">สมาชิก</th>
                <th className="p-3">รหัส</th>
                <th className="p-3">เดือน</th>
                <th className="p-3">ยอด</th>
                <th className="p-3">สลิป</th>
                <th className="p-3">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b">
                  <td className="p-3">{new Date(p.created_at).toLocaleString()}</td>
                  <td className="p-3">
                    <div className="font-medium">{p.member?.full_name ?? '-'}</div>
                    <div className="text-xs text-gray-600">{p.member?.email ?? '-'}</div>
                  </td>
                  <td className="p-3 font-mono">{p.reference_code}</td>
                  <td className="p-3">{p.months_paid}</td>
                  <td className="p-3">{p.amount}</td>
                  <td className="p-3">
                    {p.slip_path ? (
                      <a
                        className="underline"
                        target="_blank"
                        rel="noreferrer"
                        href={getSlipUrl(p.slip_path) ?? '#'}
                      >
                        เปิด
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="p-3">
                    {p.status === 'pending'
                      ? 'รอตรวจสอบ'
                      : p.status === 'approved'
                        ? 'อนุมัติแล้ว'
                        : 'ปฏิเสธ'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <p className="mt-6 text-xs text-gray-500">
        หมายเหตุ: ตอนนี้หน้า admin ยังอ่าน/แก้ไขข้อมูลได้ไม่ครบ จนกว่าเราจะเพิ่ม server-side admin endpoints
        (ใช้ Service Role) หรือเพิ่ม RLS policy สำหรับ admin.
      </p>
    </main>
  )
}

