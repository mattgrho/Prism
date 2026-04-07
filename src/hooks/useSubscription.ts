import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { toast } from 'sonner'
import { validateBetaAccess, validateSubscriptionStatus, type SafeBetaAccess } from '@/lib/edgeFunctionValidators'

export type Plan = 'free' | 'pro' | 'pro_scopecoach'

export type BetaAccess = SafeBetaAccess

export function useSubscription() {
  const [plan, setPlan] = useState<Plan>('free')
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [betaAccess, setBetaAccess] = useState<BetaAccess>({ is_beta: false, modules: [] })
  const [grantedModules, setGrantedModules] = useState<string[]>([])

  async function fetchSubscription() {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setLoading(false); return }

      // Master admin always gets full access
      const { data: masterData } = await supabase
        .from('master_admin')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (masterData) {
        setPlan('pro_scopecoach')
        setGrantedModules(['extracta', 'axiom', 'kratos_gpt', 'prometheus'])
        setLoading(false)
        fetchBetaAccess()
        return
      }

      // Fetch module_access grants for this user
      const { data: accessData } = await supabase
        .from('module_access')
        .select('module')
        .eq('user_id', session.user.id)
      
      const modules = (accessData || []).map(r => r.module)
      setGrantedModules(modules)

      try {
        const { data, error } = await supabase.functions.invoke('get-subscription-status')
        if (!error) {
          const validated = validateSubscriptionStatus(data)
          setPlan(validated.plan as Plan)
        }
      } catch (e) {
        console.error('Subscription status fetch failed:', e)
      }

      // Fetch beta access in parallel
      await fetchBetaAccess()
    } catch (e) {
      console.error('fetchSubscription error:', e)
    } finally {
      setLoading(false)
    }
  }

  async function fetchBetaAccess() {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const res = await supabase.functions.invoke('get-beta-access')
      setBetaAccess(validateBetaAccess(res.data))
    } catch (e) {
      console.error('Beta access check failed', e)
    }
  }

  useEffect(() => {
    fetchSubscription()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        fetchSubscription()
      }
      if (event === 'SIGNED_OUT') {
        setPlan('free')
        setBetaAccess({ is_beta: false, modules: [] })
        setGrantedModules([])
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function refresh() {
    setLoading(true)
    await fetchSubscription()
  }

  async function upgrade(tier: 'pro' | 'pro_scopecoach') {
    const priceId = tier === 'pro'
      ? 'price_1T9eMSIe3SpJv6Y0dvEwhO2Q'
      : 'price_1T9eMvIe3SpJv6Y0WeO7DOe4'

    try {
      setCheckoutLoading(true)

      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: { priceId }
      })

      if (error) throw new Error(error.message)
      if (!data?.url) throw new Error('Checkout URL was not returned')

      window.location.assign(data.url)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to start checkout'
      console.error('Checkout session error:', message)
      toast.error('Unable to open checkout. Please try again in a few seconds.')
    } finally {
      setCheckoutLoading(false)
    }
  }

  // Module access flags: plan access OR beta access OR granted by master admin
  const betaModules = betaAccess?.modules ?? []
  const hasExtracta = plan !== 'free' || betaModules.includes('extracta') || grantedModules.includes('extracta')
  const hasAxiom = ['pro', 'pro_scopecoach'].includes(plan) || betaModules.includes('axiom') || grantedModules.includes('axiom')
  const hasKratosGpt = plan === 'pro_scopecoach' || betaModules.includes('kratos_gpt') || grantedModules.includes('kratos_gpt')
  const hasPrometheus = plan === 'pro_scopecoach' || betaModules.includes('prometheus') || grantedModules.includes('prometheus')

  return {
    plan,
    loading,
    checkoutLoading,
    upgrade,
    refresh,
    betaAccess,
    hasExtracta,
    hasAxiom,
    hasKratosGpt,
    hasPrometheus,
  }
}
