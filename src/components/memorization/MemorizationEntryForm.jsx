import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { surahs } from '../../data/mockData'
import { DEFAULT_REVIEW_STATUS, REVIEW_STATUSES } from '../../constants/reviewStatus'

export default function MemorizationEntryForm({ initialEntry = null, onSubmit, submitting = false, submitLabel = 'حفظ التسجيل', onCancel, users = [], allowUserAssignment = false }) {
  const [form, setForm] = useState(emptyForm(initialEntry))
  const [validationError, setValidationError] = useState('')

  useEffect(() => setForm(emptyForm(initialEntry)), [initialEntry])

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setValidationError('')

    if (Number(form.from_ayah) > Number(form.to_ayah)) {
      setValidationError('رقم آية البداية يجب أن يكون أقل من أو يساوي رقم آية النهاية.')
      return
    }

    await onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {validationError && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{validationError}</div>}
      {allowUserAssignment && (
        <Field label="المستخدم">
          <select required className="form-control" value={form.user_id} onChange={update('user_id')}>
            <option value="">اختر المستخدم</option>
            {users.map((profile) => <option key={profile.id} value={profile.id}>{profile.full_name || profile.email || profile.id}</option>)}
          </select>
        </Field>
      )}
      <Field label="اسم السورة">
        <select required className="form-control" value={form.surah_name} onChange={update('surah_name')}>
          <option value="">اختر السورة</option>
          {surahs.map((surah) => <option key={surah} value={surah}>{surah}</option>)}
        </select>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="من الآية"><input required type="number" min="1" className="form-control" value={form.from_ayah} onChange={update('from_ayah')} /></Field>
        <Field label="إلى الآية"><input required type="number" min="1" className="form-control" value={form.to_ayah} onChange={update('to_ayah')} /></Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="تاريخ الحفظ"><input required type="date" className="form-control" value={form.memorized_on} onChange={update('memorized_on')} /></Field>
        <Field label="حالة المراجعة">
          <select className="form-control" value={form.review_status} onChange={update('review_status')}>
            {REVIEW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </Field>
      </div>
      {allowUserAssignment && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="المستخدم المعين">
            <select className="form-control" value={form.assigned_user} onChange={update('assigned_user')}>
              <option value="">اختر مستخدمًا</option>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
            </select>
          </Field>
        </div>
      )}
      <Field label="ملاحظات"><textarea rows="5" className="form-control resize-none" placeholder="اكتب ملاحظاتك حول الحفظ أو نقاط تحتاج إلى مراجعة..." value={form.notes} onChange={update('notes')} /></Field>
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" onClick={onCancel} disabled={submitting} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600">إلغاء</button>}
        <button type="submit" disabled={submitting} className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
          <Save size={18}/>{submitting ? 'جارٍ الحفظ...' : submitLabel}
        </button>
      </div>
    </form>
  )
}

function emptyForm(initialEntry) {
  return {
    user_id: initialEntry?.user_id || '',
    surah_name: initialEntry?.surah_name || '',
    from_ayah: initialEntry?.from_ayah ?? '',
    to_ayah: initialEntry?.to_ayah ?? '',
    memorized_on: initialEntry?.memorized_on || new Date().toISOString().slice(0, 10),
    review_status: initialEntry?.review_status || DEFAULT_REVIEW_STATUS,
    notes: initialEntry?.notes || '',
    assigned_user: initialEntry?.assigned_user || '',
  }
}

function Field({ label, children }) {
  return <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>{children}</label>
}
