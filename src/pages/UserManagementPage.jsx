import { useEffect, useState } from 'react'
import { Eye, Plus, Trash2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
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
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ full_name: '', email: '', password: '', age: '', gender: '' })

  const loadUsers = async () => {
    setLoading(true)
    setError('')
    const { data, error: invokeError } = await supabase.functions.invoke('manage-users', {
      body: { action: 'list' },
    })
    if (invokeError || data?.error) {
      const detail = await getFunctionError(invokeError, data)
      setError(`تعذر تحميل قائمة المستخدمين.${detail ? ` (${detail})` : ''}`)
    } else {
      setUsers(data?.users || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadUsers() }, 0)
    return () => window.clearTimeout(timer)
  }, [])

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
      setSuccess('تم إنشاء المستخدم بدور مشاهد بنجاح.')
      setForm({ full_name: '', email: '', password: '', age: '', gender: '' })
      await loadUsers()
    }
    setSubmitting(false)
  }

  const changeRole = async (userId, role) => {
    setError('')
    setSuccess('')
    const { data, error: invokeError } = await supabase.functions.invoke('manage-users', {
      body: { action: 'update_role', user_id: userId, role },
    })
    if (invokeError || data?.error) {
      const detail = await getFunctionError(invokeError, data)
      setError(detail || 'تعذر تحديث الدور.')
    } else {
      setSuccess('تم تحديث دور المستخدم بنجاح.')
      await loadUsers()
    }
  }

  const deleteUser = async (user) => {
    if (!window.confirm(`هل تريد حذف حساب ${user.full_name || user.email}؟`)) return
    setError('')
    setSuccess('')
    const { data, error: invokeError } = await supabase.functions.invoke('manage-users', {
      body: { action: 'delete', user_id: user.id },
    })
    if (invokeError || data?.error) {
      const detail = await getFunctionError(invokeError, data)
      setError(detail || 'تعذر حذف المستخدم.')
    } else {
      setSuccess('تم حذف المستخدم بنجاح.')
      await loadUsers()
    }
  }

  return (
    <>
      <PageHeader title="إدارة المستخدمين" description="إنشاء حسابات المشاهدين وتحديد أدوار الإدمن" />
      {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}

      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <Card className="p-5 sm:p-6">
          <h2 className="font-bold text-slate-900">إنشاء مستخدم جديد</h2>
          <form onSubmit={createUser} className="mt-5 space-y-4">
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الاسم الكامل</span><input required minLength={2} className="form-control" value={form.full_name} onChange={(event) => setForm((c) => ({ ...c, full_name: event.target.value }))}/></label>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">البريد الإلكتروني</span><input required type="email" className="form-control" value={form.email} onChange={(event) => setForm((c) => ({ ...c, email: event.target.value }))}/></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">العمر</span><input type="number" min="1" max="120" className="form-control" value={form.age} onChange={(event) => setForm((c) => ({ ...c, age: event.target.value }))}/></label>
              <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الجنس</span><select className="form-control" value={form.gender} onChange={(event) => setForm((c) => ({ ...c, gender: event.target.value }))}><option value="">—</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
            </div>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">كلمة المرور</span><input required type="password" minLength={8} className="form-control" value={form.password} onChange={(event) => setForm((c) => ({ ...c, password: event.target.value }))}/></label>
            <button disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white disabled:opacity-60"><Plus size={17}/>{submitting ? 'جارٍ الإنشاء...' : 'إنشاء حساب مشاهد'}</button>
          </form>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2"><Users size={18} className="text-slate-400"/><h2 className="font-bold text-slate-900">المستخدمون</h2></div><span className="text-xs text-slate-400">{users.length} حساب</span></div>
          {loading ? <div className="py-10 text-center text-sm text-slate-400">جارٍ تحميل المستخدمين...</div> : users.length === 0 ? <div className="py-10 text-center text-sm text-slate-400">لا يوجد مستخدمون</div> : (
            <div className="divide-y divide-slate-100">
              {users.map((user) => (
                <div key={user.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-800">{user.full_name || 'مستخدم'}</p>
                    <p className="mt-1 text-xs text-slate-400">{user.email}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{user.age ? `العمر: ${user.age}` : ''}{user.age && user.gender ? ' · ' : ''}{user.gender === 'male' ? 'ذكر' : user.gender === 'female' ? 'أنثى' : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link to={`/users/${user.id}`} className="flex h-9 items-center gap-1.5 rounded-lg border border-emerald-100 px-3 text-xs font-semibold text-emerald-700" aria-label="عرض"><Eye size={14}/>عرض</Link>
                    <select aria-label="دور المستخدم" value={user.role} onChange={(event) => changeRole(user.id, event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                      <option value="viewer">مشاهد</option><option value="admin">إدمن</option>
                    </select>
                    <button type="button" onClick={() => deleteUser(user)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-500" aria-label="حذف المستخدم"><Trash2 size={15}/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
