import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, getStoredToken, setStoredToken } from '@/services/api'

function getTokenExpirationMs(jwtToken) {
  if (!jwtToken) return null
  try {
    const base64Url = jwtToken.split('.')[1]
    if (!base64Url) return null
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    const payload = JSON.parse(jsonPayload)
    return payload.exp ? payload.exp * 1000 : null
  } catch (err) {
    console.warn('[Auth] Nie udało się odczytać exp z tokenu JWT:', err)
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(getStoredToken())
  const user = ref(null)
  const initialized = ref(false)
  const loading = ref(false)
  const logoutReason = ref('')

  let expirationTimer = null

  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'Admin')

  function startExpirationTimer(jwtToken) {
    if (expirationTimer) {
      clearTimeout(expirationTimer)
      expirationTimer = null
    }

    if (!jwtToken) return

    // Obliczamy czas wygaśnięcia bezpośrednio z pola exp w tokenie JWT wystawionym przez backend
    const expMs = getTokenExpirationMs(jwtToken)
    if (!expMs) return

    const delay = Math.max(0, expMs - Date.now())
    const minutesLeft = Math.round(delay / 60000)

    console.log(`[Auth] Timer sesji aktywny. Automatyczne wylogowanie za: ${minutesLeft} min (${Math.round(delay / 1000)}s).`)

    expirationTimer = setTimeout(() => {
      console.log('[Auth] Token JWT wygasł - automatyczne wylogowanie z panelu.')
      logout('Twoja sesja wygasła z powodu upływu czasu. Zaloguj się ponownie.')
      window.dispatchEvent(new CustomEvent('auth:expired', { detail: 'Sesja wygasła.' }))
    }, delay)
  }

  async function login(callsign, password) {
    loading.value = true
    logoutReason.value = ''
    try {
      const data = await api.login(callsign, password)
      
      // Weryfikacja roli Admin
      if (data.role !== 'Admin') {
        logout()
        throw new Error('Konto nie posiada uprawnień administratora.')
      }

      token.value = data.token
      setStoredToken(data.token)
      user.value = {
        callsign: data.callsign,
        firstName: data.firstName,
        lastName: data.lastName,
        qth: data.qth,
        role: data.role
      }

      // Uruchamiamy timer automatycznego wylogowania dynamicznie z tokenu
      startExpirationTimer(data.token)

      return user.value
    } finally {
      loading.value = false
    }
  }

  async function initAuth() {
    if (initialized.value && user.value) return true

    const savedToken = getStoredToken()
    if (!savedToken) {
      initialized.value = true
      return false
    }

    token.value = savedToken
    loading.value = true
    try {
      const me = await api.getMe()
      if (me.role !== 'Admin') {
        logout()
        return false
      }
      user.value = me

      // Wznawiamy timer wygaśnięcia
      startExpirationTimer(savedToken)

      return true
    } catch {
      logout()
      return false
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  function logout(reason = '') {
    if (expirationTimer) {
      clearTimeout(expirationTimer)
      expirationTimer = null
    }
    token.value = null
    user.value = null
    setStoredToken(null)
    if (reason) {
      logoutReason.value = reason
    }
  }

  return {
    token,
    user,
    initialized,
    loading,
    logoutReason,
    isAuthenticated,
    isAdmin,
    login,
    initAuth,
    logout,
    startExpirationTimer
  }
})
