import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, GraduationCap, ShieldCheck, Users } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'

export default function AdminPage() {
  const [profiles, setProfiles] = useState([])
  const [entryCount, setEntryCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [{ data: profileData }, { count }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, role, created_at').order('created_at', { ascending: false }),
        supabase.from('memorization_entries').select('*', { count: 'exact', head: true }),
      ])
      setProfiles(profileData || [])
      setEntryCount(count || 0)
      setLoading(false)
    }
    load()
  }, [])

  const adminCount = profiles.filter((profile) => profile.role === 'admin').length

  return (
    <>
      <PageHeader title="لوحة الإدارة" description="نظرة عامة على المستخدمين وسجلات الحفظ" action={<Link to="/users" className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">إدارة المستخدمين</Link>} />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="إجمالي المستخدمين" value={loading ? '...' : profiles.length.toLocaleString('ar-SA')} detail="جميع الحسابات المسجلة" />
        <StatCard icon={GraduationCap} label="المشاهدون" value={loading ? '...' : (profiles.length - adminCount).toLocaleString('ar-SA')} detail="الحسابات ذات دور المشاهد" tone="blue" />
        <StatCard icon={Activity} label="سجلات الحفظ" value={loading ? '...' : entryCount.toLocaleString('ar-SA')} detail="جميع السجلات في المنصة" tone="amber" />
        <StatCard icon={ShieldCheck} label="الإدمن" value={loading ? '...' : adminCount.toLocaleString('ar-SA')} detail="حسابات ذات صلاحيات الإدارة" />
      </section>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">أحدث المستخدمين</h2></div>
        {loading ? <div className="py-10 text-center text-sm text-slate-400">جارٍ تحميل المستخدمين...</div> : (
          <div className="divide-y divide-slate-100">
            {profiles.slice(0, 8).map((profile) => (
              <div key={profile.id} className="flex items-center justify-between px-5 py-4">
                <div><p className="font-semibold text-slate-800">{profile.full_name || 'مستخدم'}</p><p className="mt-1 text-xs text-slate-400">{profile.created_at?.slice(0, 10)}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-xs ${profile.role === 'admin' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{profile.role === 'admin' ? 'ادمن' : 'مشاهد'}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  )
}
