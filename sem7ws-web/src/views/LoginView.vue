<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const form = reactive({
  callsign: '',
  password: ''
})

const loading = ref(false)
const errorMessage = ref('')

const expiredMessage = computed(() => {
  if (route.query.expired === '1') {
    return authStore.logoutReason || 'Twoja sesja wygasła z powodu upływu czasu. Zaloguj się ponownie.'
  }
  return ''
})

async function handleSubmit() {
  if (!form.callsign || !form.password) {
    errorMessage.value = 'Wypełnij wszystkie pola.'
    return
  }

  loading.value = true
  errorMessage.value = ''
  authStore.logoutReason = ''

  try {
    await authStore.login(form.callsign, form.password)
    const redirectPath = route.query.redirect || '/repeaters'
    router.push(redirectPath)
  } catch (err) {
    errorMessage.value = err.message || 'Błąd logowania. Sprawdź poprawność danych.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
    <div class="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-xl p-6 sm:p-8 shadow-2xl shadow-black/80 space-y-6">
      <!-- Title -->
      <div class="text-center space-y-1.5">
        <div class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 text-sm font-mono font-bold text-zinc-100 mb-2">
          PRZ
        </div>
        <h1 class="text-lg font-semibold tracking-tight text-white">Logowanie do panelu</h1>
        <p class="text-xs text-zinc-400">Dostęp ograniczony wyłącznie dla administratorów</p>
      </div>

      <!-- Session Expired Notification (Tylko gdy sesja rzeczywiście wygasła z parametrem expired=1) -->
      <div
        v-if="expiredMessage"
        class="p-3 rounded-lg text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-start gap-2"
      >
        <span class="font-bold text-amber-400">⏱</span>
        <span>{{ expiredMessage }}</span>
      </div>

      <!-- Error Alert (Wyświetlany przy błędnym znaku lub haśle) -->
      <div
        v-if="errorMessage"
        class="p-3 rounded-lg text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2"
      >
        <span class="font-bold text-rose-400">✕</span>
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Login Form -->
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-zinc-300 uppercase tracking-wider mb-1.5">
            Znak wywoławczy
          </label>
          <input
            v-model="form.callsign"
            type="text"
            required
            placeholder="Znak wywoławczy"
            autocomplete="username"
            class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition uppercase"
          />
        </div>

        <div>
          <label class="block text-xs font-medium text-zinc-300 uppercase tracking-wider mb-1.5">
            Hasło
          </label>
          <input
            v-model="form.password"
            type="password"
            required
            placeholder="Hasło"
            autocomplete="current-password"
            class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition"
          />
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 disabled:opacity-50 transition cursor-pointer"
        >
          {{ loading ? 'Weryfikacja uprawnień...' : 'Zaloguj się' }}
        </button>
      </form>
    </div>
  </div>
</template>
