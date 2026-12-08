import { useState } from 'react'
import { Plus, UserPlus } from 'lucide-react'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { supabase } from '../lib/supabaseClient'

async function getFunctionError(invokeError, data) {
  if (data?.error) return data.error
  try {
    if (invokeError?.context && typeof invokeError.context.clone === 'function') {
      const body = await invokeError.context.clone().json()
      if (body?.error) return body.error
    }
  } catch {
    // ignore parse errors
  }
  return invokeError?.message || ''
}

export default function UserManagementPage() {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ full_name: '', email: '', password: '', age: '', gender: '' })

  const createUser = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setSuccess('')

    const { data, error: invokeError } = await supabase.functions.invoke('manage-users', {
      body: { action: 'create', ...form, age: form.age ? Number(form.age) : null },
    })

    if (invokeError || data?.error) {
      const detail = await getFunctionError(invokeError, data)
      setError(detail || 'تعذر إنشاء المستخدم.')
    } else {
      setSuccess('تم إنشاء المستخدم بطالب بنجاح.')
      setForm({ full_name: '', email: '', password: '', age: '', gender: '' })
    }
    setSubmitting(false)
  }

  return (
    <>
      <PageHeader title="إضافة المستخدمين" description="إنشاء حسابات جديدة للطلاب" />
      {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}

      <Card className="max-w-2xl p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><UserPlus size={19}/></div>
          <h2 className="font-bold text-slate-900">إنشاء مستخدم جديد</h2>
        </div>
        <form onSubmit={createUser} className="space-y-4">
          <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الاسم الكامل</span><input required minLength={2} className="form-control" value={form.full_name} onChange={(event) => setForm((c) => ({ ...c, full_name: event.target.value }))}/></label>
          <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">البريد الإلكتروني</span><input required type="email" className="form-control" value={form.email} onChange={(event) => setForm((c) => ({ ...c, email: event.target.value }))}/></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">العمر</span><input type="number" min="1" max="120" className="form-control" value={form.age} onChange={(event) => setForm((c) => ({ ...c, age: event.target.value }))}/></label>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الجنس</span><select className="form-control" value={form.gender} onChange={(event) => setForm((c) => ({ ...c, gender: event.target.value }))}><option value="">—</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
          </div>
          <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">كلمة المرور</span><input required type="password" minLength={8} className="form-control" value={form.password} onChange={(event) => setForm((c) => ({ ...c, password: event.target.value }))}/></label>
          <button disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white disabled:opacity-60"><Plus size={17}/>{submitting ? 'جارٍ الإنشاء...' : 'إنشاء حساب طالب'}</button>
        </form>
      </Card>
    </>
  )
}
