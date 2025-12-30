export default function AuthCodeErrorPage() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-xl font-semibold">เข้าสู่ระบบไม่สำเร็จ</h1>
      <p className="mt-2 text-sm text-gray-600">
        มีปัญหาในการยืนยันตัวตนกับ Google/Supabase กรุณาลองใหม่อีกครั้ง
      </p>
      <p className="mt-4 text-sm">
        ถ้ายังไม่หาย ให้เช็คใน Supabase:
        <br />- Authentication → Providers → Google (เปิดใช้งาน)
        <br />- Authentication → URL Configuration → Site URL / Redirect URLs
      </p>
    </main>
  )
}

