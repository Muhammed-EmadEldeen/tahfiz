import { useState } from 'react'
import { Camera, Mail, ShieldCheck } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../lib/supabaseClient'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'

export default function ProfilePage() {
  const { user, profile, refreshProfile, isAdmin } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const saveName = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() })
      .eq('id', user.id)

    if (error) setMessage('تعذر تحديث الاسم.')
    else {
      await refreshProfile()
      setMessage('تم تحديث البيانات بنجاح.')
    }
    setSaving(false)
  }

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'مستخدم'

  return (
    <>
      <PageHeader title="الملف الشخصي" description="عرض وتحديث بيانات حسابك" />
      {message && <div className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</div>}
      <div className="grid gap-5 xl:grid-cols-[280px_1fr]">
        <Card className="p-6 text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-800">{displayName.slice(0, 2)}</div>
          <h2 className="mt-4 font-bold text-slate-900">{displayName}</h2>
          <p className="mt-1 text-sm text-slate-400">{isAdmin ? 'إدمن' : 'مشاهددد'}</p>
          <div className="mt-5 border-t border-slate-100 pt-5 text-right text-sm text-slate-500"><p>عضو منذ</p><p className="mt-1 font-semibold text-slate-800">{profile?.created_at?.slice(0, 10) || 'غير متوفر'}</p></div>
        </Card>

        <Card className="p-5 sm:p-7">
          <h2 className="font-bold text-slate-900">المعلومات الشخصية</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Info icon={Mail} label="البريد الإلكتروني" value={user?.email || 'غير متوفر'} />
            <Info icon={ShieldCheck} label="الدور" value={isAdmin ? 'إدمن' : 'مشاهددد'} />
          </div>
          <form onSubmit={saveName} className="mt-6 max-w-md">
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الاسم الكامل</span><input className="form-control" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>
            <button type="submit" disabled={saving} className="mt-4 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'جارٍ الحفظ...' : 'حفظ البيانات'}</button>
          </form>
        </Card>
      </div>
    </>
  )
}

function Info({ icon: Icon, label, value }) {
  return <div className="rounded-xl border border-slate-100 p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Icon size={17}/></div><p className="text-xs text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>
}
