import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, KeyRound, Save, Trash2, UserCog } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'

async function getFunctionError(invokeError, data) {
  if (data?.error) return data.error
  try {
    if (invokeError?.context && typeof invokeError.context.clone === 'function') {
      const body = await invokeError.context.clone().json()
      if (body?.error) return body.error
    }
  } catch { /* ignore */ }
  return invokeError?.message || ''
}

export default function UserEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState('')
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [form, setForm] = useState({ full_name: '', age: '', gender: '', role: 'viewer' })

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const [{ data: p }, { data: fnData }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, role, created_at, age, gender').eq('id', id).maybeSingle(),
        supabase.functions.invoke('manage-users', { body: { action: 'list' } }),
      ])
      setProfile(p)
      setForm({ full_name: p?.full_name || '', age: p?.age ?? '', gender: p?.gender || '', role: p?.role || 'viewer' })
      const found = fnData?.users?.find((u) => u.id === id)
      setEmail(found?.email || '')
      setLoading(false)
    }
    void load()
  }, [id])

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true); setMsg(''); setErr('')
    const { error: upErr } = await supabase.from('profiles').update({
      full_name: form.full_name.trim(),
      age: form.age === '' ? null : Number(form.age),
      gender: form.gender || null,
    }).eq('id', id)
    if (upErr) { setErr('تعذر حفظ البيانات.'); setSaving(false); return }

    if (form.role !== profile?.role) {
      const { data, error: invokeError } = await supabase.functions.invoke('manage-users', { body: { action: 'update_role', user_id: id, role: form.role } })
      if (invokeError || data?.error) { setErr(await getFunctionError(invokeError, data) || 'تعذر تحديث الدور.'); setSaving(false); return }
    }
    setProfile((p) => ({ ...p, ...form, age: form.age === '' ? null : Number(form.age) }))
    setMsg('تم حفظ التعديلات بنجاح.')
    setSaving(false)
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setPwSaving(true); setPwMsg(''); setPwErr('')
    const { data, error: invokeError } = await supabase.functions.invoke('manage-users', { body: { action: 'set_password', user_id: id, password: pw } })
    if (invokeError || data?.error) setPwErr(await getFunctionError(invokeError, data) || 'تعذر تغيير كلمة المرور.')
    else { setPwMsg('تم تغيير كلمة المرور بنجاح.'); setPw('') }
    setPwSaving(false)
  }

  const deleteUser = async () => {
    if (!window.confirm(`هل تريد حذف حساب ${profile?.full_name || email || 'هذا المستخدم'}؟`)) return
    const { data, error: invokeError } = await supabase.functions.invoke('manage-users', { body: { action: 'delete', user_id: id } })
    if (invokeError || data?.error) setErr(await getFunctionError(invokeError, data) || 'تعذر حذف المستخدم.')
    else navigate('/admin', { replace: true })
  }

  if (loading) return <div className="py-10 text-center text-sm text-slate-400">جارٍ التحميل...</div>

  return (
    <>
      <PageHeader title="تعديل الملف" description={profile?.full_name || email || ''} action={<Link to={`/users/${id}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"><ArrowRight size={16}/>رجوع للملف</Link>} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2"><UserCog size={18} className="text-slate-400"/><h2 className="font-bold text-slate-900">بيانات الحساب</h2></div>
          {err && <div className="mb-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
          {msg && <div className="mb-3 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</div>}
          <form onSubmit={saveProfile} className="space-y-4">
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الاسم الكامل</span><input className="form-control" value={form.full_name} onChange={(e) => setForm((c) => ({ ...c, full_name: e.target.value }))} required /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">العمر</span><input type="number" min="1" max="120" className="form-control" value={form.age} onChange={(e) => setForm((c) => ({ ...c, age: e.target.value }))} /></label>
              <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الجنس</span><select className="form-control" value={form.gender} onChange={(e) => setForm((c) => ({ ...c, gender: e.target.value }))}><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
            </div>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الدور</span><select className="form-control" value={form.role} onChange={(e) => setForm((c) => ({ ...c, role: e.target.value }))}><option value="viewer">طالب</option><option value="admin">مشرف</option></select></label>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">البريد الإلكتروني</span><input className="form-control bg-slate-50" value={email} disabled /></label>
            <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save size={16}/>{saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}</button>
          </form>
        </Card>

        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2"><KeyRound size={18} className="text-slate-400"/><h2 className="font-bold text-slate-900">تغيير كلمة المرور</h2></div>
            {pwErr && <div className="mb-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{pwErr}</div>}
            {pwMsg && <div className="mb-3 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{pwMsg}</div>}
            <form onSubmit={changePassword} className="space-y-3">
              <input required type="password" minLength={8} className="form-control" placeholder="كلمة المرور الجديدة" value={pw} onChange={(e) => setPw(e.target.value)} />
              <button disabled={pwSaving} className="w-full rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{pwSaving ? 'جارٍ الحفظ...' : 'تحديث كلمة المرور'}</button>
            </form>
          </Card>

          <Card className="border-red-100 p-5 sm:p-6">
            <h2 className="font-bold text-red-700">حذف الحساب</h2>
            <p className="mt-2 text-sm text-slate-500">سيتم حذف حساب المستخدم نهائياً ولا يمكن التراجع.</p>
            <button type="button" onClick={deleteUser} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"><Trash2 size={16}/>حذف الحساب</button>
          </Card>
        </div>
      </div>
    </>
  )
}
