'use client'

import { useEffect, useMemo, useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/utils/supabase/client'

type PaymentRow = {
  id: string
  reference_code: string
  months_paid: number
  amount: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  paid_at: string | null
}

type SubscriptionRow = {
  active_until: string | null
}

export default function StatusPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), [])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeUntil, setActiveUntil] = useState<string | null>(null)
  const [payments, setPayments] = useState<PaymentRow[]>([])

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true)
        setError(null)

        const {
          data: { user },
          error: userErr,
        } = await supabase.auth.getUser()
        if (userErr) throw userErr
        if (!user) {
          setError('กรุณาเข้าสู่ระบบก่อน')
          return
        }

        const { data: member, error: memberErr } = await supabase
          .from('members')
          .select('id')
          .eq('user_id', user.id)
          .single()

        if (memberErr) throw memberErr

        const { data: sub, error: subErr } = await supabase
          .from('subscriptions')
          .select('active_until')
          .eq('member_id', member.id)
          .maybeSingle<SubscriptionRow>()

        if (subErr) throw subErr
        setActiveUntil(sub?.active_until ?? null)

        const { data: payRows, error: payErr } = await supabase
          .from('payments')
          .select('id, reference_code, months_paid, amount, status, created_at, paid_at')
          .eq('member_id', member.id)
          .order('created_at', { ascending: false })

        if (payErr) throw payErr
        setPayments((payRows ?? []) as PaymentRow[])
      } catch (e: any) {
        setError(e?.message ?? 'เกิดข้อผิดพลาด')
      } finally {
        setLoading(false)
      }
    }

    run()
  }, [supabase])

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">สถานะของฉัน</h1>

      {loading ? (
        <p className="mt-4 text-sm text-gray-600">กำลังโหลด...</p>
      ) : error ? (
        <p className="mt-4 rounded-md border bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <>
          <section className="mt-6 rounded-lg border p-4">
            <h2 className="font-semibold">วันหมดอายุ</h2>
            <p className="mt-2 text-sm">
              {activeUntil ? activeUntil : 'ยังไม่มีการอนุมัติ/ยังไม่ได้เริ่มสมาชิก'}
            </p>
          </section>

          <section className="mt-6 rounded-lg border p-4">
            <h2 className="font-semibold">ประวัติการแจ้งโอน</h2>
            {payments.length === 0 ? (
              <p className="mt-2 text-sm text-gray-600">ยังไม่มีรายการ</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="py-2">เวลาแจ้ง</th>
                      <th className="py-2">รหัส</th>
                      <th className="py-2">เดือน</th>
                      <th className="py-2">ยอด</th>
                      <th className="py-2">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} className="border-b">
                        <td className="py-2">{new Date(p.created_at).toLocaleString()}</td>
                        <td className="py-2 font-mono">{p.reference_code}</td>
                        <td className="py-2">{p.months_paid}</td>
                        <td className="py-2">{p.amount}</td>
                        <td className="py-2">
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
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}

