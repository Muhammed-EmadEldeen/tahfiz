import { useState } from 'react'
import { Calendar, Mail, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabaseClient'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'

export default function ProfilePage() {
  const { user, profile, refreshProfile, isAdmin } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [age, setAge] = useState(profile?.age ?? '')
  const [gender, setGender] = useState(profile?.gender || '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const saveName = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    const payload = { full_name: fullName.trim(), age: age === '' ? null : Number(age), gender: gender || null }
    const { error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', user.id)

    if (error) setMessage('تعذر تحديث البيانات.')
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
          <p className="mt-1 text-sm text-slate-400">{isAdmin ? 'مشرف' : 'مشاهد'}</p>
          <div className="mt-5 border-t border-slate-100 pt-5 text-right text-sm text-slate-500"><p>عضو منذ</p><p className="mt-1 font-semibold text-slate-800">{profile?.created_at?.slice(0, 10) || 'غير متوفر'}</p></div>
        </Card>

        <Card className="p-5 sm:p-7">
          <h2 className="font-bold text-slate-900">المعلومات الشخصية</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Info icon={Mail} label="البريد الإلكتروني" value={user?.email || 'غير متوفر'} />
            <Info icon={ShieldCheck} label="الدور" value={isAdmin ? 'مشرف' : 'مشاهد'} />
            <Info icon={Calendar} label="العمر" value={profile?.age ? String(profile.age) : 'غير محدد'} />
            <Info icon={User} label="الجنس" value={profile?.gender === 'male' ? 'ذكر' : profile?.gender === 'female' ? 'أنثى' : 'غير محدد'} />
          </div>
          <form onSubmit={saveName} className="mt-6 grid max-w-xl gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium text-slate-700">الاسم الكامل</span><input className="form-control" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">العمر</span><input type="number" min="1" max="120" className="form-control" value={age} onChange={(event) => setAge(event.target.value)} /></label>
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الجنس</span><select className="form-control" value={gender} onChange={(event) => setGender(event.target.value)}><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
            <div className="sm:col-span-2"><button type="submit" disabled={saving} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'جارٍ الحفظ...' : 'حفظ البيانات'}</button></div>
          </form>
        </Card>
      </div>
    </>
  )
}

function Info({ icon: Icon, label, value }) {
  return <div className="rounded-xl border border-slate-100 p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Icon size={17}/></div><p className="text-xs text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>
}
