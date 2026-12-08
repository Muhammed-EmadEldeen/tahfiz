import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useMemorizationEntries } from '../hooks/useMemorizationEntries'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import MemorizationEntryForm from '../components/memorization/MemorizationEntryForm'

export default function RecordPage() {
  const { entries, loading, error, success, createEntry } = useMemorizationEntries()
  const [submitting, setSubmitting] = useState(false)
  const [users, setUsers] = useState([])

  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('role', 'viewer')
      .order('full_name')
      .then(({ data }) => setUsers(data || []))
  }, [])

  const submit = async (form) => {
    setSubmitting(true)
    await createEntry(form)
    setSubmitting(false)
  }

  const today = getTodayDateKey()
  const todayEntries = entries.filter((entry) => entry.memorized_on === today)
  const todayAyahs = todayEntries.reduce((total, entry) => total + (Number(entry.to_ayah) - Number(entry.from_ayah) + 1), 0)

  return (
    <>
      <PageHeader title="تسجيل جزء محفوظ" description="أضف تفاصيل الحفظ الجديد إلى سجلك الشخصي" />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-7">
          {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          {success && <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}
          <MemorizationEntryForm onSubmit={submit} submitting={submitting} users={users} allowUserAssignment />
        </Card>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="font-bold text-slate-900">ملخص اليوم</h2>
            {loading ? <p className="mt-5 text-sm text-slate-400">جارٍ تحميل السجلات...</p> : <div className="mt-5 space-y-4">
              <Summary label="الآيات المحفوظة" value={`${todayAyahs} آية`} />
              <Summary label="الأجزاء المسجلة" value={`${todayEntries.length} أجزاء`} />
            </div>}
          </Card>
          <Card className="bg-emerald-700 p-5 text-white">
            <p className="text-sm opacity-80">نصيحة للحفظ</p>
            <p className="mt-2 leading-7">راجع ما حفظته عقب كل جلسة، والتزم بوقت ثابت للمراجعة اليومية.</p>
          </Card>
        </aside>
      </div>
    </>
  )
}

function Summary({ label, value }) {
  return <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm last:border-0"><span className="text-slate-500">{label}</span><span className="font-bold text-slate-800">{value}</span></div>
}

function getTodayDateKey() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
