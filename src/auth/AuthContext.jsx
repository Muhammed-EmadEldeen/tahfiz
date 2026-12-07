import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = async (user) => {
    if (!user) {
      setProfile(null)
      return null
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, created_at, age, gender')
        .eq('id', user.id)
        .maybeSingle()

      if (!error && data) {
        setProfileError(null)
        setProfile(data)
        return data
      }

      if (attempt === 0) {
        await new Promise((resolve) => window.setTimeout(resolve, 150))
      }
    }

    const { data: adminResult, error: rpcError } = await supabase.rpc('is_admin')

    if (!rpcError) {
      const fallbackProfile = {
        id: user.id,
        full_name: user.user_metadata?.full_name || null,
        role: adminResult === true ? 'admin' : 'viewer',
        created_at: null,
        age: null,
        gender: null,
      }
      setProfileError(null)
      setProfile(fallbackProfile)
      return fallbackProfile
    }

    setProfileError(rpcError)
    setProfile(null)
    return null
  }

  useEffect(() => {
    let mounted = true

    const initialize = async () => {
      const { data } = await supabase.auth.getSession()
      if (!mounted) return
      setSession(data.session)
      await fetchProfile(data.session?.user ?? null)
      if (mounted) setLoading(false)
    }

    void initialize()

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void (async () => {
        if (!mounted) return
        setLoading(true)
        setSession(nextSession)
        await fetchProfile(nextSession?.user ?? null)
        if (mounted) setLoading(false)
      })()
    })

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email, password) => {
    const result = await supabase.auth.signInWithPassword({ email, password })
    if (!result.error) {
      setSession(result.data.session)
      await fetchProfile(result.data.user)
    }
    return result
  }

  const signUp = async () => ({ error: new Error('Account creation is restricted to administrators') })

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (!error) {
      setSession(null)
      setProfile(null)
      setProfileError(null)
    }
    return { error }
  }

  const refreshProfile = async () => {
    const { data } = await supabase.auth.getSession()
    const nextSession = data.session ?? null
    setSession(nextSession)
    await fetchProfile(nextSession?.user ?? null)
    return nextSession?.user ?? null
  }

  const isAdmin = profile?.role === 'admin'

  return (
    <AuthContext.Provider value={{
      session,
      user: session?.user ?? null,
      profile,
      profileError,
      isAdmin,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
