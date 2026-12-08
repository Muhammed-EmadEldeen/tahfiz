import { useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, Clock3, Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import StatsModal from '../components/ui/StatsModal'
import { useMemorizationEntries } from '../hooks/useMemorizationEntries'
import { reviewStatusLabel } from '../constants/reviewStatus'
import { useAuth } from '../auth/useAuth'

export default function DashboardPage() {
  const { entries, loading, error } = useMemorizationEntries()
  const { isAdmin } = useAuth()
  const [modal, setModal] = useState(null)
  const totalAyahs = entries.reduce((total, entry) => total + ayahCount(entry), 0)
  const completed = entries.filter((entry) => Number(entry.review_status) >= 8)
  const inProgress = entries.filter((entry) => { const n = Number(entry.review_status); return n >= 4 && n <= 7 })
  const surahSummary = useMemo(() => {
    const map = new Map()
    for (const e of entries) {
      const k = e.surah_name || '—'
      const cur = map.get(k) || { surah_name: k, entries: 0, ayahs: 0 }
      cur.entries += 1
      cur.ayahs += ayahCount(e)
      map.set(k, cur)
    }
    return Array.from(map.values()).sort((a, b) => b.ayahs - a.ayahs)
  }, [entries])

  const chartData = getLastSevenDays(entries)

  return (
    <>
      <PageHeader
        title="مرحباً بك 👋"
        description="تابع تقدمك في الحفظ والمراجعة واستمر على خطتك"
        action={isAdmin ? <Link to="/record" className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm">تسجيل حفظ جديد</Link> : null}
      />

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BookOpen} label="آيات محفوظة" value={loading ? '...' : totalAyahs.toLocaleString('ar-SA')} detail={`${entries.length} سجل حفظ`} tone="emerald" onClick={() => setModal('ayahs')} />
        <StatCard icon={CheckCircle2} label="السجلات المكتملة" value={loading ? '...' : completed.length.toLocaleString('ar-SA')} detail="مراجعـة مكتملة أو ممتازة" tone="blue" onClick={() => setModal('completed')} />
        <StatCard icon={Clock3} label="سجلات المراجعة" value={loading ? '...' : inProgress.length.toLocaleString('ar-SA')} detail="تحتاج إلى متابعة" tone="amber" onClick={() => setModal('inProgress')} />
        <StatCard icon={Flame} label="عدد السور" value={loading ? '...' : surahSummary.length.toLocaleString('ar-SA')} detail="سور مسجلة في حسابك" tone="emerald" onClick={() => setModal('surahs')} />
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-bold text-slate-900">تقدم الحفظ الأسبوعي</h2><p className="mt-1 text-xs text-slate-400">عدد الآيات المسجلة خلال الأيام السبعة الماضية</p></div>
          </div>
          {loading ? <div className="flex h-72 items-center justify-center text-sm text-slate-400">جارٍ تحميل البيانات...</div> : (
            <div className="h-72" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                  <defs><linearGradient id="ayahs" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#059669" stopOpacity={0.22}/><stop offset="95%" stopColor="#059669" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill:'#64748b', fontSize:12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill:'#94a3b8', fontSize:12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="ayahs" name="الآيات" stroke="#059669" strokeWidth={2.5} fill="url(#ayahs)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-bold text-slate-900">الأهداف الحالية</h2>
          <p className="mt-1 text-xs text-slate-400">متابعة التقدم حسب السجلات المسجلة</p>
          <div className="mt-6 space-y-6">
            <Goal label="المراجعات المكتملة" detail={`${completed.length} من ${entries.length}`} value={entries.length ? Math.round((completed.length / entries.length) * 100) : 0} />
            <Goal label="السجلات قيد المراجعة" detail={`${inProgress.length} سجل`} value={entries.length ? Math.round((inProgress.length / entries.length) * 100) : 0} />
          </div>
        </Card>
      </section>

      <section className="mt-5">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="font-bold text-slate-900">آخر نشاط للحفظ</h2>
            <Link to="/review" className="text-xs font-semibold text-emerald-700">عرض الكل</Link>
          </div>
          {loading ? <div className="px-5 py-10 text-center text-sm text-slate-400">جارٍ تحميل السجلات...</div> : entries.length === 0 ? (
            <div className="px-5 py-10 text-center"><p className="font-semibold text-slate-700">لا توجد سجلات حفظ بعد</p>{isAdmin && <Link to="/record" className="mt-3 inline-block text-sm font-semibold text-emerald-700">سجّل أول جزء محفوظ</Link>}</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {entries.slice(0, 5).map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><BookOpen size={18}/></div><div><p className="text-sm font-semibold text-slate-800">{entry.surah_name}</p><p className="mt-0.5 text-xs text-slate-400">الآيات {entry.from_ayah}–{entry.to_ayah} · {entry.memorized_on}</p></div></div>
                  <span className={`hidden rounded-full px-2.5 py-1 text-xs sm:block ${Number(entry.review_status) >= 8 ? 'bg-emerald-50 text-emerald-700' : Number(entry.review_status) >= 5 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{entry.review_status || 5}/10 · {reviewStatusLabel(entry.review_status || 5)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {modal === 'ayahs' && (
        <StatsModal title="سجل الآيات المحفوظة" onClose={() => setModal(null)}>
          <EntriesTable entries={entries} isAdmin={isAdmin} />
        </StatsModal>
      )}
      {modal === 'completed' && (
        <StatsModal title="السجلات المكتملة (8+/10)" onClose={() => setModal(null)}>
          <EntriesTable entries={completed} isAdmin={isAdmin} />
        </StatsModal>
      )}
      {modal === 'inProgress' && (
        <StatsModal title="سجلات قيد المراجعة (4-7/10)" onClose={() => setModal(null)}>
          <EntriesTable entries={inProgress} isAdmin={isAdmin} />
        </StatsModal>
      )}
      {modal === 'surahs' && (
        <StatsModal title="السور المسجلة" onClose={() => setModal(null)}>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead><tr className="border-b border-slate-100 text-xs text-slate-500"><th className="px-3 py-2 font-medium">السورة</th><th className="px-3 py-2 font-medium">عدد السجلات</th><th className="px-3 py-2 font-medium">عدد الآيات</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {surahSummary.map((s) => (
                  <tr key={s.surah_name}><td className="px-3 py-2 font-medium text-slate-800">{s.surah_name}</td><td className="px-3 py-2 text-slate-600">{s.entries}</td><td className="px-3 py-2 text-slate-600">{s.ayahs}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </StatsModal>
      )}
    </>
  )
}

function EntriesTable({ entries, isAdmin }) {
  if (entries.length === 0) return <p className="text-sm text-slate-400">لا توجد بيانات.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-sm">
        <thead><tr className="border-b border-slate-100 text-xs text-slate-500"><th className="px-3 py-2 font-medium">السورة</th><th className="px-3 py-2 font-medium">الآيات</th><th className="px-3 py-2 font-medium">عدد الآيات</th><th className="px-3 py-2 font-medium">التقييم</th><th className="px-3 py-2 font-medium">التاريخ</th>{isAdmin && <th className="px-3 py-2 font-medium">الملف</th>}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {entries.map((e) => (
            <tr key={e.id}>
              <td className="px-3 py-2 font-medium text-slate-800">{e.surah_name}</td>
              <td className="px-3 py-2 text-slate-600">{e.from_ayah}–{e.to_ayah}</td>
              <td className="px-3 py-2 text-slate-600">{ayahCount(e)}</td>
              <td className="px-3 py-2 text-slate-600">{e.review_status || 5}/10</td>
              <td className="px-3 py-2 text-slate-600">{e.memorized_on}</td>
              {isAdmin && <td className="px-3 py-2">{e.user_id ? <Link to={`/users/${e.user_id}`} className="text-xs font-semibold text-emerald-700 hover:underline">عرض</Link> : '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ayahCount(entry) {
  return Math.max(0, Number(entry.to_ayah) - Number(entry.from_ayah) + 1)
}

function getLastSevenDays(entries) {
  const arabicDays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const dateKey = date.toISOString().slice(0, 10)
    return {
      day: arabicDays[date.getDay()],
      ayahs: entries.filter((entry) => entry.memorized_on === dateKey).reduce((total, entry) => total + ayahCount(entry), 0),
    }
  })
}

function Goal({ label, detail, value }) {
  return <div><div className="mb-2 flex justify-between text-sm"><span className="font-medium text-slate-700">{label}</span><span className="text-xs text-slate-400">{detail}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${value}%` }}/></div></div>
}
