import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Flame, Mail, Pencil, Plus, User } from 'lucide-react'
import MemorizationEntryForm from '../components/memorization/MemorizationEntryForm'
import { supabase } from '../lib/supabaseClient'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import { reviewStatusLabel } from '../constants/reviewStatus'



export default function UserDetailPage() {
  const { id } = useParams()
  const [profile, setProfile] = useState(null)
  const [email, setEmail] = useState('')
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      const [{ data: p, error: pErr }, { data: e, error: eErr }, { data: fnData, error: fnErr }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, role, created_at, age, gender').eq('id', id).maybeSingle(),
        supabase.from('memorization_entries').select('*').eq('user_id', id).order('memorized_on', { ascending: false }),
        supabase.functions.invoke('manage-users', { body: { action: 'list' } }),
      ])
      if (pErr) setError(pErr.message)
      if (eErr) setError((prev) => prev || eErr.message)
      setProfile(p)
      setEntries(e || [])
      if (!fnErr && fnData?.users) {
        const found = fnData.users.find((u) => u.id === id)
        setEmail(found?.email || '')
      }
      setLoading(false)
    }
    void load()
  }, [id])

  const createEntry = async (form) => {
    setSubmitting(true); setSaveMsg(''); setError('')
    const payload = {
      user_id: id,
      surah_name: form.surah_name,
      from_ayah: Number(form.from_ayah),
      to_ayah: Number(form.to_ayah),
      memorized_on: form.memorized_on,
      review_status: form.review_status || '5',
      notes: form.notes?.trim() || null,
    }
    const { data, error: insErr } = await supabase.from('memorization_entries').insert(payload).select().single()
    setSubmitting(false)
    if (insErr) { setError(insErr.message || 'تعذر تسجيل الحفظ.'); return }
    setEntries((cur) => [data, ...cur])
    setShowAdd(false)
    setSaveMsg('تم تسجيل الحفظ بنجاح.')
  }

  const stats = useMemo(() => {
    const totalAyahs = entries.reduce((t, en) => t + Math.max(0, Number(en.to_ayah) - Number(en.from_ayah) + 1), 0)
    const completed = entries.filter((en) => Number(en.review_status) >= 8).length
    const inProgress = entries.filter((en) => { const n = Number(en.review_status); return n >= 4 && n <= 7 }).length
    const surahs = new Set(entries.map((en) => en.surah_name)).size
    const avg = entries.length ? (entries.reduce((t, en) => t + (Number(en.review_status) || 0), 0) / entries.length).toFixed(1) : '0'
    return { totalAyahs, completed, inProgress, surahs, avg }
  }, [entries])

  const genderLabel = profile?.gender === 'male' ? 'ذكر' : profile?.gender === 'female' ? 'أنثى' : 'غير محدد'

  return (
    <>
      <PageHeader
        title={profile?.full_name || 'تفاصيل المستخدم'}
        description="عرض بيانات الحساب وسجل الحفظ والمراجعة"
        action={<Link to="/admin" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"><ArrowRight size={16}/>رجوع</Link>}
      />
      {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
        <div className="space-y-5">
          <Card className="p-6">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-800">{(profile?.full_name || 'م').slice(0, 2)}</div>
            <h2 className="mt-4 text-center font-bold text-slate-900">{profile?.full_name || '...'}</h2>
            <p className="mt-1 text-center text-sm text-slate-400">{profile?.role === 'admin' ? 'مشرف' : 'طالب'}</p>
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
              <Row icon={Mail} label="البريد" value={email || '—'} />
              <Row icon={User} label="العمر" value={profile?.age ? String(profile.age) : '—'} />
              <Row icon={User} label="الجنس" value={genderLabel} />
              <Row icon={Clock3} label="تاريخ الانضمام" value={profile?.created_at?.slice(0, 10) || '—'} />
            </div>
            <Link to={`/users/${id}/edit`} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Pencil size={15}/>تعديل الملف</Link>
          </Card>
        </div>

        <div className="space-y-5">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={BookOpen} label="آيات محفوظة" value={loading ? '...' : stats.totalAyahs.toLocaleString('ar-SA')} detail={`${entries.length} سجل`} tone="emerald" />
            <StatCard icon={CheckCircle2} label="ممتاز/جيد (8+)" value={loading ? '...' : String(stats.completed)} detail="سجلات متقنة" tone="blue" />
            <StatCard icon={Clock3} label="قيد التحسين" value={loading ? '...' : String(stats.inProgress)} detail="درجة 4-7" tone="amber" />
            <StatCard icon={Flame} label="متوسط التقييم" value={loading ? '...' : stats.avg} detail={`من 10 · ${stats.surahs} سور`} tone="emerald" />
          </section>

          {saveMsg && <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{saveMsg}</div>}
          {showAdd && (
            <Card className="p-5 sm:p-6">
              <h3 className="mb-4 font-bold text-slate-900">إضافة حفظ جديد</h3>
              <MemorizationEntryForm onSubmit={createEntry} submitting={submitting} submitLabel="حفظ التسجيل" onCancel={() => setShowAdd(false)} />
            </Card>
          )}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold text-slate-900">سجل الحفظ والمراجعة</h2>
              <button type="button" onClick={() => setShowAdd((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"><Plus size={14}/>{showAdd ? 'إغلاق' : 'إضافة حفظ'}</button>
            </div>
            {loading ? <div className="py-10 text-center text-sm text-slate-400">جارٍ التحميل...</div> : entries.length === 0 ? <div className="py-10 text-center text-sm text-slate-400">لا توجد سجلات لهذا المستخدم</div> : (
              <div className="divide-y divide-slate-100">
                {entries.map((entry) => {
                  const n = Number(entry.review_status) || 5
                  return (
                    <div key={entry.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-800">{entry.surah_name}</p>
                        <p className="mt-1 text-xs text-slate-400">الآيات {entry.from_ayah}–{entry.to_ayah} · {entry.memorized_on}</p>
                        {entry.notes && <p className="mt-1 text-xs text-slate-500">{entry.notes}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${n * 10}%`, backgroundColor: n >= 8 ? '#059669' : n >= 5 ? '#d97706' : '#dc2626' }} /></div>
                        <span className="min-w-20 text-left text-xs font-semibold text-slate-700">{n}/10 · {reviewStatusLabel(n)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}

function Row({ icon: Icon, label, value }) {
  return <div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Icon size={15}/></div><div className="min-w-0"><p className="text-[11px] text-slate-400">{label}</p><p className="truncate text-sm text-slate-800">{value}</p></div></div>
}
