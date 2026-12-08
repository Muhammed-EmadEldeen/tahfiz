import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Eye, GraduationCap, ShieldCheck, Users } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import StatsModal from '../components/ui/StatsModal'

export default function AdminPage() {
  const [profiles, setProfiles] = useState([])
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  useEffect(() => {
    const load = async () => {
      const [{ data: profileData }, { data: entryData }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, role, created_at, age, gender').order('created_at', { ascending: false }),
        supabase.from('memorization_entries').select('id,user_id,surah_name,from_ayah,to_ayah,memorized_on,review_status').order('memorized_on', { ascending: false }),
      ])
      setProfiles(profileData || [])
      setEntries(entryData || [])
      setLoading(false)
    }
    load()
  }, [])

  const adminCount = profiles.filter((p) => p.role === 'admin').length
  const students = profiles.filter((p) => p.role !== 'admin')
  const nameById = useMemo(() => new Map(profiles.map((p) => [p.id, p.full_name || 'مستخدم'])), [profiles])
  const totalAyahs = entries.reduce((t, e) => t + Math.max(0, Number(e.to_ayah) - Number(e.from_ayah) + 1), 0)

  return (
    <>
      <PageHeader title="لوحة إدارة المستخدمين" description="نظرة عامة على المستخدمين وسجلات الحفظ" action={<Link to="/users" className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">إضافة مستخدم</Link>} />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="إجمالي المستخدمين" value={loading ? '...' : profiles.length.toLocaleString('ar-SA')} detail="جميع الحسابات المسجلة" onClick={() => setModal('all')} />
        <StatCard icon={GraduationCap} label="الطلاب" value={loading ? '...' : students.length.toLocaleString('ar-SA')} detail="الحسابات ذات دور الطالب" tone="blue" onClick={() => setModal('students')} />
        <StatCard icon={Activity} label="سجلات الحفظ" value={loading ? '...' : entries.length.toLocaleString('ar-SA')} detail={`${totalAyahs.toLocaleString('ar-SA')} آية محفوظة`} tone="amber" onClick={() => setModal('entries')} />
        <StatCard icon={ShieldCheck} label="المشرفون" value={loading ? '...' : adminCount.toLocaleString('ar-SA')} detail="حسابات ذات صلاحيات الإدارة" onClick={() => setModal('admins')} />
      </section>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">المستخدمون</h2></div>
        {loading ? <div className="py-10 text-center text-sm text-slate-400">جارٍ تحميل المستخدمين...</div> : (
          <div className="divide-y divide-slate-100">
            {profiles.map((profile) => (
              <div key={profile.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-800">{profile.full_name || 'مستخدم'}</p>
                  <p className="mt-1 text-xs text-slate-400">{profile.created_at?.slice(0, 10)}{profile.age ? ` · العمر: ${profile.age}` : ''}{profile.gender === 'male' ? ' · ذكر' : profile.gender === 'female' ? ' · أنثى' : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs ${profile.role === 'admin' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{profile.role === 'admin' ? 'مشرف' : 'طالب'}</span>
                  <Link to={`/users/${profile.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-700"><Eye size={14}/>عرض الملف</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {(modal === 'all' || modal === 'students' || modal === 'admins') && (
        <StatsModal title={modal === 'all' ? 'كل المستخدمين' : modal === 'students' ? 'الطلاب' : 'المشرفون'} onClose={() => setModal(null)}>
          <UsersTable users={modal === 'all' ? profiles : modal === 'students' ? students : profiles.filter((p) => p.role === 'admin')} />
        </StatsModal>
      )}
      {modal === 'entries' && (
        <StatsModal title="سجلات الحفظ" onClose={() => setModal(null)}>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead><tr className="border-b border-slate-100 text-xs text-slate-500"><th className="px-3 py-2 font-medium">المستخدم</th><th className="px-3 py-2 font-medium">السورة</th><th className="px-3 py-2 font-medium">الآيات</th><th className="px-3 py-2 font-medium">العدد</th><th className="px-3 py-2 font-medium">التقييم</th><th className="px-3 py-2 font-medium">التاريخ</th><th className="px-3 py-2 font-medium">الملف</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-3 py-2 text-slate-800">{nameById.get(e.user_id) || '—'}</td>
                    <td className="px-3 py-2 font-medium text-slate-800">{e.surah_name}</td>
                    <td className="px-3 py-2 text-slate-600">{e.from_ayah}–{e.to_ayah}</td>
                    <td className="px-3 py-2 text-slate-600">{Math.max(0, Number(e.to_ayah) - Number(e.from_ayah) + 1)}</td>
                    <td className="px-3 py-2 text-slate-600">{e.review_status || 5}/10</td>
                    <td className="px-3 py-2 text-slate-600">{e.memorized_on}</td>
                    <td className="px-3 py-2">{e.user_id ? <Link to={`/users/${e.user_id}`} className="text-xs font-semibold text-emerald-700 hover:underline">عرض</Link> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StatsModal>
      )}
    </>
  )
}

function UsersTable({ users }) {
  if (users.length === 0) return <p className="text-sm text-slate-400">لا توجد بيانات.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-sm">
        <thead><tr className="border-b border-slate-100 text-xs text-slate-500"><th className="px-3 py-2 font-medium">الاسم</th><th className="px-3 py-2 font-medium">الدور</th><th className="px-3 py-2 font-medium">العمر</th><th className="px-3 py-2 font-medium">الجنس</th><th className="px-3 py-2 font-medium">تاريخ الانضمام</th><th className="px-3 py-2 font-medium">الملف</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((u) => (
            <tr key={u.id}>
              <td className="px-3 py-2 font-medium text-slate-800">{u.full_name || 'مستخدم'}</td>
              <td className="px-3 py-2 text-slate-600">{u.role === 'admin' ? 'مشرف' : 'طالب'}</td>
              <td className="px-3 py-2 text-slate-600">{u.age || '—'}</td>
              <td className="px-3 py-2 text-slate-600">{u.gender === 'male' ? 'ذكر' : u.gender === 'female' ? 'أنثى' : '—'}</td>
              <td className="px-3 py-2 text-slate-600">{u.created_at?.slice(0, 10) || '—'}</td>
              <td className="px-3 py-2"><Link to={`/users/${u.id}`} className="text-xs font-semibold text-emerald-700 hover:underline">عرض</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
