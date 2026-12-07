import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { getAuthErrorMessage } from '../auth/authMessages'

export default function LoginPage() {
  return <AuthLayout title="مرحباً بعودتك" subtitle="سجل دخولك لمتابعة تقدمك في الحفظ" mode="login" />
}

export function AuthLayout({ title, subtitle, mode }) {
  const registering = mode === 'register'
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (registering && password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.')
      return
    }

    setLoading(true)
    try {
      if (registering) {
        const { data, error: signUpError } = await signUp({ email, password, fullName })
        if (signUpError) {
          setError(getAuthErrorMessage(signUpError))
        } else if (data.session) {
          navigate('/', { replace: true })
        } else {
          setSuccess('تم إنشاء الحساب بنجاح. تحقق من بريدك الإلكتروني لتأكيد الحساب.')
        }
      } else {
        const { error: signInError } = await signIn(email, password)
        if (signInError) {
          setError(getAuthErrorMessage(signInError))
        } else {
          navigate(location.state?.from?.pathname || '/', { replace: true })
        }
      }
    } catch {
      setError('تعذر إتمام العملية حالياً. يرجى المحاولة مرة أخرى.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main dir="rtl" className="grid min-h-screen bg-slate-50 lg:grid-cols-[1fr_0.9fr]">
      <section className="hidden flex-col justify-between bg-emerald-800 p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10"><BookOpen size={22}/></div>
          <span className="font-bold">دار التحفيظ</span>
        </div>
        <div className="max-w-md">
          <p className="text-4xl font-bold leading-[1.5]">رحلتك لحفظ كتاب الله تبدأ بخطوة ثابتة</p>
          <p className="mt-5 text-sm leading-7 text-emerald-100">تابع حفظك ومراجعاتك، واحصل على صورة واضحة لتقدمك اليومي والأسبوعي.</p>
        </div>
        <p className="text-xs text-emerald-200">جميع الحقوق محفوظة © ٢٠٢٦</p>
      </section>
      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700 text-white lg:hidden"><BookOpen size={23}/></div>
            <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
            <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          </div>
          {error && <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          {success && <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}
          <form className="space-y-5" onSubmit={handleSubmit}>
            {registering && <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">الاسم الكامل</span><input required className="form-control" placeholder="محمد أحمد" value={fullName} onChange={(event) => setFullName(event.target.value)} disabled={loading} /></label>}
            <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">البريد الإلكتروني</span><input required type="email" autoComplete="email" className="form-control" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} disabled={loading} /></label>
            <label className="block"><div className="mb-2 flex justify-between text-sm"><span className="font-medium text-slate-700">كلمة المرور</span>{!registering && <button type="button" className="text-emerald-700">نسيت كلمة المرور؟</button>}</div><input required type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 6 : undefined} className="form-control" placeholder="••••••••" value={password} onChange={(event) => setPassword(event.target.value)} disabled={loading} /></label>
            {registering && <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">تأكيد كلمة المرور</span><input required type="password" autoComplete="new-password" minLength={6} className="form-control" placeholder="••••••••" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} disabled={loading} /></label>}
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70">
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {loading ? 'جارٍ المعالجة...' : registering ? 'إنشاء الحساب' : 'تسجيل الدخول'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">{registering ? 'لديك حساب بالفعل؟' : 'ليس لديك حساب؟'} <Link to={registering ? '/login' : '/register'} className="font-semibold text-emerald-700">{registering ? 'تسجيل الدخول' : 'إنشاء حساب'}</Link></p>
        </div>
      </section>
    </main>
  )
}
