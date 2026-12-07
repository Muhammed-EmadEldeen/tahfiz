import { useState } from 'react'
import { Search, Trash2 } from 'lucide-react'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import MemorizationEntryForm from '../components/memorization/MemorizationEntryForm'
import { useMemorizationEntries } from '../hooks/useMemorizationEntries'
import { DEFAULT_REVIEW_STATUS, REVIEW_STATUSES } from '../constants/reviewStatus'
import { useAuth } from '../auth/useAuth'

export default function ReviewPage() {
  const { entries, loading, error, success, updateEntry, deleteEntry, updateReviewStatus } = useMemorizationEntries()
  const { isAdmin, profile, user, refreshProfile, profileError } = useAuth()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const filtered = entries.filter((entry) => entry.surah_name?.includes(search))

  const handleUpdate = async (form) => {
    setSubmitting(true)
    const result = await updateEntry(editing.id, form)
    setSubmitting(false)
    if (!result.error) setEditing(null)
  }

  const handleDelete = async (entry) => {
    if (!window.confirm(`هل تريد حذف حفظ سورة ${entry.surah_name}؟`)) return
    await deleteEntry(entry.id)
  }

  return (
    <>
      <PageHeader title="سجل المراجعة" description="راجع ما حفظته وحدد ما يحتاج إلى تثبيت" />
      {!isAdmin && (
        <div role="alert" className="mb-5 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p>وضع القراءة فقط: حسابك الحالي ({profile?.role || 'غير معروف'}) لا يملك صلاحية تعديل/حذف السجلات.</p>
          <p className="mt-1 text-xs">User ID: {user?.id || 'غير معروف'}</p>
          {profileError && <p className="mt-1 text-xs text-red-700">{profileError.message}</p>}
          <button type="button" onClick={() => { void refreshProfile() }} className="mt-2 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold">تحديث حالة الحساب</button>
        </div>
      )}
      {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/>
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="form-control pr-10" placeholder="البحث في السور" />
          </div>
          <span className="text-xs text-slate-400">{filtered.length} سجل</span>
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center text-sm text-slate-400"><span className="ml-2 h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-700" />جارٍ تحميل السجلات...</div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center px-5 text-center"><p className="font-semibold text-slate-700">لا توجد سجلات حفظ</p><p className="mt-2 text-sm text-slate-400">ابدأ بتسجيل جزء جديد لعرضه هنا.</p></div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((entry) => (
              <div key={entry.id}>
                <div className="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-bold text-slate-800">{entry.surah_name}</p>
                    <p className="mt-1 text-sm text-slate-500">الآيات {entry.from_ayah}–{entry.to_ayah}</p>
                    {entry.notes && <p className="mt-1 max-w-xl text-xs text-slate-400">{entry.notes}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <div className="ml-2 text-right"><p className="text-xs text-slate-400">تاريخ الحفظ</p><p className="mt-1 text-sm text-slate-700">{entry.memorized_on}</p></div>
                    {isAdmin && (
                      <>
                        <select aria-label="حالة المراجعة" value={entry.review_status || DEFAULT_REVIEW_STATUS} onChange={(event) => updateReviewStatus(entry.id, event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                          {REVIEW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                        <button type="button" onClick={() => setEditing(editing?.id === entry.id ? null : entry)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">تعديل</button>
                        <button type="button" onClick={() => handleDelete(entry)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-500" aria-label="حذف"><Trash2 size={15}/></button>
                      </>
                    )}
                  </div>
                </div>
                {editing?.id === entry.id && (
                  <div className="border-t border-slate-100 bg-slate-50/60 p-5">
                    <MemorizationEntryForm initialEntry={entry} onSubmit={handleUpdate} submitting={submitting} submitLabel="حفظ التعديلات" onCancel={() => setEditing(null)} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  )
}
