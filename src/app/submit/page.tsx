'use client'

import { useMemo, useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/utils/supabase/client'

const MONTH_OPTIONS = [1, 2, 3, 4, 5, 6]

export default function SubmitPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), [])

  const [monthsPaid, setMonthsPaid] = useState<number>(1)
  const [paidAt, setPaidAt] = useState<string>('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const amount = monthsPaid * 59

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    if (!file) {
      setMessage('กรุณาเลือกไฟล์รูปสลิป')
      return
    }

    if (!file.type.startsWith('image/')) {
      setMessage('อนุญาตเฉพาะไฟล์รูปภาพเท่านั้น')
      return
    }

    setLoading(true)
    try {
      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser()
      if (userErr) throw userErr
      if (!user) {
        setMessage('กรุณาเข้าสู่ระบบก่อน')
        return
      }

      // 1) upsert member
      const { data: memberRow, error: memberErr } = await supabase
        .from('members')
        .upsert(
          {
            user_id: user.id,
            email: user.email,
            full_name: user.user_metadata?.full_name ?? null,
            avatar_url: user.user_metadata?.avatar_url ?? null,
          },
          { onConflict: 'user_id' }
        )
        .select('id')
        .single()

      if (memberErr) throw memberErr

      // 2) upload slip to storage
      const ext = file.name.split('.').pop() || 'jpg'
      const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('slips')
        .upload(filePath, file, { contentType: file.type, upsert: false })

      if (uploadErr) throw uploadErr

      // 3) create payment row
      const referenceCode = crypto.randomUUID().slice(0, 8).toUpperCase()

      const paidAtIso = paidAt ? new Date(paidAt).toISOString() : null

      const { error: payErr } = await supabase.from('payments').insert({
        member_id: memberRow.id,
        reference_code: referenceCode,
        months_paid: monthsPaid,
        amount,
        paid_at: paidAtIso,
        slip_path: filePath,
        status: 'pending',
      })

      if (payErr) throw payErr

      setMessage(`ส่งรายการเรียบร้อย! รหัสอ้างอิง: ${referenceCode}`)
      setFile(null)
      setPaidAt('')
      setMonthsPaid(1)
    } catch (err: any) {
      setMessage(err?.message ?? 'เกิดข้อผิดพลาด')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">แจ้งโอน</h1>
      <p className="mt-1 text-sm text-gray-600">
        กรุณาอัปโหลดสลิป (รูป) และเลือกจำนวนเดือนที่จ่าย
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium">จำนวนเดือน</label>
          <select
            className="mt-1 w-full rounded-md border px-3 py-2"
            value={monthsPaid}
            onChange={(e) => setMonthsPaid(Number(e.target.value))}
            disabled={loading}
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} เดือน
              </option>
            ))}
          </select>
          <div className="mt-1 text-sm text-gray-600">ยอดที่ต้องโอน: {amount} บาท</div>
        </div>

        <div>
          <label className="block text-sm font-medium">เวลาที่โอน (ไม่บังคับ)</label>
          <input
            type="datetime-local"
            className="mt-1 w-full rounded-md border px-3 py-2"
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium">สลิป (รูปภาพ)</label>
          <input
            type="file"
            accept="image/*"
            className="mt-1 w-full"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={loading}
          />
        </div>

        {message && (
          <div className="rounded-md border bg-gray-50 p-3 text-sm">{message}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-black px-4 py-2 text-white disabled:opacity-60"
        >
          {loading ? 'กำลังส่ง...' : 'ส่งรายการแจ้งโอน'}
        </button>
      </form>

      <p className="mt-6 text-xs text-gray-500">
        หมายเหตุ: ต้องสร้าง Storage bucket ชื่อ <code>slips</code> ใน Supabase ก่อน
      </p>
    </main>
  )
}

