// @ts-nocheck
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authorization = request.headers.get('Authorization')
    if (!authorization?.startsWith('Bearer ')) {
      return json({ error: 'غير مصرح' }, 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SECRET_KEY')
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: 'إعدادات الخادم غير مكتملة' }, 500)
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
    })

    const { data: authData, error: authError } = await userClient.auth.getUser()
    if (authError || !authData.user) return json({ error: 'جلسة الدخول غير صالحة' }, 401)

    const callerId = authData.user.id
    const { data: callerProfile, error: profileError } = await userClient
      .from('profiles')
      .select('role')
      .eq('id', callerId)
      .single()

    if (profileError) {
      return json({ error: `تعذر قراءة ملف المستخدم (${profileError.message})` }, 403)
    }
    if (callerProfile?.role !== 'admin') {
      return json({ error: 'يتطلب حساب مشرف' }, 403)
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)
    const body = await request.json().catch(() => ({}))
    const action = body.action

    if (action === 'list') {
      const { data: profileData, error: profilesError } = await userClient
        .from('profiles')
        .select('id, full_name, role, created_at, age, gender')
        .order('created_at', { ascending: false })

      if (profilesError) throw profilesError

      const { data: authUsers, error: authUsersError } = await adminClient.auth.admin.listUsers()
      if (authUsersError) throw authUsersError

      const emailById = new Map(authUsers.users.map((user) => [user.id, user.email || '']))
      return json({ users: (profileData || []).map((profile) => ({
        ...profile,
        email: emailById.get(profile.id) || '',
      })) })
    }

    if (action === 'create') {
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      const fullName = String(body.full_name || '').trim()
      const ageRaw = body.age
      const age = (ageRaw === null || ageRaw === undefined || ageRaw === '') ? null : Number(ageRaw)
      const genderRaw = String(body.gender || '').trim()
      const gender = genderRaw === '' ? null : genderRaw

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'البريد الإلكتروني غير صالح' }, 400)
      }
      if (password.length < 8) return json({ error: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل' }, 400)
      if (fullName.length < 2 || fullName.length > 100) {
        return json({ error: 'الاسم الكامل غير صالح' }, 400)
      }
      if (age !== null && (!Number.isInteger(age) || age < 1 || age > 120)) {
        return json({ error: 'العمر غير صالح' }, 400)
      }
      if (gender !== null && !['male', 'female'].includes(gender)) {
        return json({ error: 'الجنس غير صالح' }, 400)
      }

      const requestedRole = 'viewer'
      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName, role: requestedRole },
      })
      if (error) throw error

      // Trigger creates the profile row; update details via caller's admin session (avoids service-role table grant issues).
      const profilePayload = { full_name: fullName, age, gender }
      const { error: profileError } = await userClient
        .from('profiles')
        .update(profilePayload)
        .eq('id', data.user.id)
      if (profileError) {
        // Fallback for environments where service_role has table grants.
        const { error: fallbackError } = await adminClient
          .from('profiles')
          .upsert({ id: data.user.id, ...profilePayload, role: requestedRole }, { onConflict: 'id' })
        if (fallbackError) console.error('manage-users: profile name sync failed', fallbackError)
      }

      return json({ user: { id: data.user.id, email, full_name: fullName, role: requestedRole, age, gender } })
    }

    if (action === 'update_role') {
      const userId = String(body.user_id || '')
      const role = body.role

      if (!/^[0-9a-f-]{36}$/i.test(userId)) return json({ error: 'معرف المستخدم غير صالح' }, 400)
      if (!['admin', 'viewer'].includes(role)) return json({ error: 'الدور غير صالح' }, 400)
      if (userId === callerId && role !== 'admin') {
        return json({ error: 'لا يمكن تخفيض دور حسابك الإداري الحالي' }, 400)
      }

      // Use caller's admin session (RLS allows admin update). Avoids service_role table-grant dependency.
      const { error } = await userClient
        .from('profiles')
        .update({ role })
        .eq('id', userId)
      if (error) throw error

      return json({ success: true })
    }

    if (action === 'delete') {
      const userId = String(body.user_id || '')
      if (!/^[0-9a-f-]{36}$/i.test(userId)) return json({ error: 'معرف المستخدم غير صالح' }, 400)
      if (userId === callerId) return json({ error: 'لا يمكنك حذف حسابك الإداري الحالي' }, 400)

      const { error } = await adminClient.auth.admin.deleteUser(userId)
      if (error) throw error
      return json({ success: true })
    }

    if (action === 'set_password') {
      const userId = String(body.user_id || '')
      const password = String(body.password || '')
      if (!/^[0-9a-f-]{36}$/i.test(userId)) return json({ error: 'معرف المستخدم غير صالح' }, 400)
      if (password.length < 8) return json({ error: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل' }, 400)

      const { error } = await adminClient.auth.admin.updateUserById(userId, { password })
      if (error) throw error
      return json({ success: true })
    }

    return json({ error: 'الإجراء غير معروف' }, 400)
  } catch (error: unknown) {
    const err = error as { message?: string; code?: string; details?: string; hint?: string }
    const message = err?.message || 'حدث خطأ في الخادم'
    const detail = [err?.code, err?.details, err?.hint].filter(Boolean).join(' | ')
    console.error('manage-users error', JSON.stringify(err))
    return json({ error: detail ? `${message} (${detail})` : message }, 400)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
