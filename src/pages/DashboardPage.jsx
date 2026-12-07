import { BookOpen, CheckCircle2, Clock3, Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import { useMemorizationEntries } from '../hooks/useMemorizationEntries'
import { reviewStatusLabel } from '../constants/reviewStatus'

export default function DashboardPage() {
  const { entries, loading, error } = useMemorizationEntries()
  const totalAyahs = entries.reduce((total, entry) => total + ayahCount(entry), 0)
  const completedCount = entries.filter((entry) => Number(entry.review_status) >= 8).length
  const inProgressCount = entries.filter((entry) => {
    const n = Number(entry.review_status)
    return n >= 4 && n <= 7
  }).length

  const chartData = getLastSevenDays(entries)

  return (
    <>
      <PageHeader
        title="مرحباً بك 👋"
        description="تابع تقدمك في الحفظ والمراجعة واستمر على خطتك"
        action={<Link to="/record" className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm">تسجيل حفظ جديد</Link>}
      />

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BookOpen} label="آيات محفوظة" value={loading ? '...' : totalAyahs.toLocaleString('ar-SA')} detail={`${entries.length} سجل حفظ`} tone="emerald" />
        <StatCard icon={CheckCircle2} label="السجلات المكتملة" value={loading ? '...' : completedCount.toLocaleString('ar-SA')} detail="مراجعـة مكتملة أو ممتازة" tone="blue" />
        <StatCard icon={Clock3} label="سجلات المراجعة" value={loading ? '...' : inProgressCount.toLocaleString('ar-SA')} detail="تحتاج إلى متابعة" tone="amber" />
        <StatCard icon={Flame} label="عدد السور" value={loading ? '...' : new Set(entries.map((entry) => entry.surah_name)).size.toLocaleString('ar-SA')} detail="سور مسجلة في حسابك" tone="emerald" />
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
            <Goal label="المراجعات المكتملة" detail={`${completedCount} من ${entries.length}`} value={entries.length ? Math.round((completedCount / entries.length) * 100) : 0} />
            <Goal label="السجلات قيد المراجعة" detail={`${inProgressCount} سجل`} value={entries.length ? Math.round((inProgressCount / entries.length) * 100) : 0} />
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
            <div className="px-5 py-10 text-center"><p className="font-semibold text-slate-700">لا توجد سجلات حفظ بعد</p><Link to="/record" className="mt-3 inline-block text-sm font-semibold text-emerald-700">سجّل أول جزء محفوظ</Link></div>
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
    </>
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
