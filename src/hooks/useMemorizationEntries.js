import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/useAuth'

export function useMemorizationEntries() {
  const { user, profile, isAdmin } = useAuth()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const refresh = useCallback(async () => {
    if (!user) {
      setEntries([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    let query = supabase
      .from('memorization_entries')
      .select('*')
      .order('memorized_on', { ascending: false })

    if (!isAdmin) query = query.eq('user_id', user.id)

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(getDatabaseErrorMessage(fetchError))
      setEntries([])
    } else {
      setEntries(data || [])
    }
    setLoading(false)
  }, [user, isAdmin])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [refresh])

  const createEntry = async (entry) => {
    if (!isAdmin) {
      const message = `ليس لديك صلاحية لتنفيذ هذه العملية. الدور الحالي: ${profile?.role || 'غير معروف'}. اطلب من المشرف تعيين دور admin لحسابك.`
      setError(message)
      return { error: new Error('Forbidden'), message }
    }

    setError('')
    setSuccess('')
    const payload = toDatabasePayload(entry)

    const { data, error: createError } = await supabase
      .from('memorization_entries')
      .insert(payload)
      .select()
      .single()

    if (createError) {
      const message = getDatabaseErrorMessage(createError)
      setError(message)
      return { error: createError, message }
    }

    setEntries((current) => [data, ...current])
    setSuccess('تم تسجيل الحفظ بنجاح.')
    await refresh()
    return { data, error: null }
  }

  const updateEntry = async (id, entry) => {
    if (!isAdmin) {
      const message = `ليس لديك صلاحية لتنفيذ هذه العملية. الدور الحالي: ${profile?.role || 'غير معروف'}.`
      setError(message)
      return { error: new Error('Forbidden'), message }
    }

    setError('')
    setSuccess('')
    const { data, error: updateError } = await supabase
      .from('memorization_entries')
      .update(toDatabasePayload(entry))
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      const message = getDatabaseErrorMessage(updateError)
      setError(message)
      return { error: updateError, message }
    }

    setEntries((current) => current.map((item) => item.id === id ? data : item))
    setSuccess('تم تحديث السجل بنجاح.')
    await refresh()
    return { data, error: null }
  }

  const deleteEntry = async (id) => {
    if (!isAdmin) {
      const message = `ليس لديك صلاحية لتنفيذ هذه العملية. الدور الحالي: ${profile?.role || 'غير معروف'}.`
      setError(message)
      return { error: new Error('Forbidden'), message }
    }

    setError('')
    setSuccess('')
    const { error: deleteError } = await supabase
      .from('memorization_entries')
      .delete()
      .eq('id', id)

    if (deleteError) {
      const message = getDatabaseErrorMessage(deleteError)
      setError(message)
      return { error: deleteError, message }
    }

    setEntries((current) => current.filter((item) => item.id !== id))
    setSuccess('تم حذف السجل بنجاح.')
    await refresh()
    return { error: null }
  }

  const updateReviewStatus = async (id, review_status) => {
    if (!isAdmin) {
      const message = `ليس لديك صلاحية لتنفيذ هذه العملية. الدور الحالي: ${profile?.role || 'غير معروف'}.`
      setError(message)
      return { error: new Error('Forbidden'), message }
    }

    setError('')
    setSuccess('')
    const { data, error: updateError } = await supabase
      .from('memorization_entries')
      .update({ review_status })
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      const message = getDatabaseErrorMessage(updateError)
      setError(message)
      return { error: updateError, message }
    }

    setEntries((current) => current.map((item) => item.id === id ? { ...item, review_status } : item))
    setSuccess('تم تحديث حالة المراجعة بنجاح.')
    await refresh()
    return { data, error: null }
  }

  return { entries, loading, error, success, refresh, createEntry, updateEntry, deleteEntry, updateReviewStatus }
}

function toDatabasePayload(entry) {
  return {
    ...(entry.user_id && { user_id: entry.user_id }),
    surah_name: entry.surah_name,
    from_ayah: Number(entry.from_ayah),
    to_ayah: Number(entry.to_ayah),
    memorized_on: entry.memorized_on,
    ...(entry.review_status && { review_status: entry.review_status }),
    notes: entry.notes?.trim() || null,
  }
}

function getDatabaseErrorMessage(error) {
  const message = String(error?.message || '').toLowerCase()
  if (message.includes('role "admin" does not exist')) return 'خطأ في إعداد صلاحيات قاعدة البيانات: يحتاج دالة is_admin إلى إعادة إنشائها.'
  if (error?.code === '42501' || message.includes('row-level security')) return 'ليس لديك صلاحية لتنفيذ هذه العملية.'
  if (error?.code === '23505') return 'يوجد سجل مطابق لهذا الحفظ بالفعل.'
  if (error?.code === '23514') return 'قيمة حالة المراجعة غير صالحة.'
  if (message.includes('network') || message.includes('fetch')) return 'تعذر الاتصال بقاعدة البيانات. تحقق من اتصال الإنترنت.'
  if (error?.code === 'PGRST116') return 'لم يتم العثور على السجل المطلوب.'
  return error?.message || 'حدث خطأ غير متوقع أثناء معالجة العملية.'
}
