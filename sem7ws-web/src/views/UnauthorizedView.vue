<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

function handleLogout() {
  authStore.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
    <div class="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center space-y-5 shadow-2xl">
      <div class="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto flex items-center justify-center text-xl font-bold">
        !
      </div>
      
      <div class="space-y-1.5">
        <h1 class="text-base font-semibold text-white">Brak uprawnień administratora</h1>
        <p class="text-xs text-zinc-400 leading-relaxed">
          Zalogowano jako <span class="font-mono font-bold text-zinc-200">{{ authStore.user?.callsign || 'Użytkownik' }}</span>.
          Twoje konto ma rolę <span class="font-mono text-amber-400">{{ authStore.user?.role || 'User' }}</span>, która nie pozwala na zarządzanie panelem.
        </p>
      </div>

      <div class="pt-2 flex flex-col gap-2">
        <button
          @click="handleLogout"
          class="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 transition cursor-pointer"
        >
          Zaloguj na konto administratora
        </button>
      </div>
    </div>
  </div>
</template>
