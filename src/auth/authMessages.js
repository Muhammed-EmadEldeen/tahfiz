export function getAuthErrorMessage(error) {
  if (!error) return ''

  const message = String(error.message || '').toLowerCase()

  if (message.includes('invalid login credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
  if (message.includes('email not confirmed')) return 'يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.'
  if (message.includes('user already registered') || message.includes('already been registered')) return 'يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل.'
  if (message.includes('password should be') || message.includes('weak password')) return 'كلمة المرور ضعيفة. استخدم كلمة مرور أقوى.'
  if (message.includes('invalid email') || message.includes('unable to validate email')) return 'صيغة البريد الإلكتروني غير صحيحة.'
  if (message.includes('email rate limit exceeded') || message.includes('rate limit')) return 'تم إجراء محاولات كثيرة. يرجى الانتظار ثم إعادة المحاولة.'
  if (message.includes('network') || message.includes('fetch')) return 'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت.'

  return 'حدث خطأ أثناء العملية. يرجى المحاولة مرة أخرى.'
}
