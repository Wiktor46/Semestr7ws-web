<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { startNotifications, stopNotifications } from '@/services/notifications'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const user = computed(() => authStore.user)
const toasts = ref([])

function addToast({ title, subtitle, actionLabel, actionPath }) {
  const id = Date.now() + Math.random()
  toasts.value.push({ id, title, subtitle, actionLabel, actionPath })
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 8000)
}

function dismissToast(id) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

onMounted(() => {
  startNotifications(authStore.token, {
    onNewProposal: (payload) => {
      addToast({
        title: `Nowe zgłoszenie: ${payload.callsign}`,
        subtitle: `${payload.qth} · od ${payload.submittedByCallsign}`,
        actionLabel: 'Przejdź do zgłoszeń',
        actionPath: '/proposals',
      })
      window.dispatchEvent(new CustomEvent('ws:new-proposal', { detail: payload }))
    },
    onProposalsUpdated: (payload) => {
      window.dispatchEvent(new CustomEvent('ws:proposals-updated', { detail: payload }))
    },
    onRepeatersUpdated: () => {
      window.dispatchEvent(new CustomEvent('ws:repeaters-updated'))
    },
    onNewFeedback: (payload) => {
      addToast({
        title: `Nowy feedback od ${payload.userCallsign}`,
        subtitle: payload.subject,
        actionLabel: 'Przejdź do wiadomości',
        actionPath: '/feedback',
      })
      window.dispatchEvent(new CustomEvent('ws:new-feedback', { detail: payload }))
    },
    onFeedbackUpdated: (payload) => {
      window.dispatchEvent(new CustomEvent('ws:feedback-updated', { detail: payload }))
    },
  })
})

onUnmounted(() => {
  stopNotifications()
})

function handleLogout() {
  authStore.logout()
  router.push({ name: 'login' })
}

const navItems = [
  { name: 'Przemienniki', path: '/repeaters', icon: '📡' },
  { name: 'Zgłoszenia', path: '/proposals', icon: '📝' },
  { name: 'Użytkownicy', path: '/users', icon: '👥' },
  { name: 'Feedback', path: '/feedback', icon: '💬' }
]
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-zinc-800 selection:text-white">
    <!-- Minimalist Header -->
    <header class="border-b border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md sticky top-0 z-30">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <!-- Logo & Title -->
        <div class="flex items-center gap-6">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-sm font-mono font-bold text-zinc-200">
              P
            </div>
            <div>
              <div class="text-sm font-semibold tracking-tight text-zinc-100 flex items-center gap-2">
                Panel Admininstratora
                <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Uwierzytelniono
                </span>
              </div>
              <div class="text-[11px] text-zinc-400 font-mono">przemienniki.net API</div>
            </div>
          </div>

          <!-- Nav Items -->
          <nav class="hidden md:flex items-center gap-1 border-l border-zinc-800 pl-6">
            <RouterLink
              v-for="item in navItems"
              :key="item.path"
              :to="item.path"
              class="px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
              :class="[
                route.path.startsWith(item.path)
                  ? 'bg-zinc-800 text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              ]"
            >
              <span class="mr-1.5">{{ item.icon }}</span>
              {{ item.name }}
            </RouterLink>
          </nav>
        </div>

        <!-- Right Side: User Profile & Logout -->
        <div class="flex items-center gap-3">
          <div class="text-right hidden sm:block">
            <div class="text-xs font-mono font-bold text-zinc-200">{{ user?.callsign }}</div>
            <div class="text-[10px] text-zinc-400">{{ user?.firstName }} {{ user?.lastName }}</div>
          </div>

          <button
            @click="handleLogout"
            class="px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white transition"
            title="Wyloguj się z panelu"
          >
            Wyloguj
          </button>
        </div>
      </div>

      <!-- Mobile Nav -->
      <nav class="md:hidden flex items-center gap-1 px-4 py-2 border-t border-zinc-800/60 overflow-x-auto">
        <RouterLink
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="px-3 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors"
          :class="[
            route.path.startsWith(item.path)
              ? 'bg-zinc-800 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          ]"
        >
          <span class="mr-1">{{ item.icon }}</span>
          {{ item.name }}
        </RouterLink>
      </nav>
    </header>

    <!-- Main Content -->
    <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
      <RouterView />
    </main>

    <!-- Real-time Toast Notifications -->
    <div
      v-if="toasts.length"
      class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="bg-zinc-900 border border-emerald-500/40 rounded-xl p-3.5 shadow-xl flex items-start justify-between gap-3"
      >
        <div class="text-sm">
          <div class="font-semibold text-emerald-400">
            {{ toast.title }}
          </div>
          <div class="text-zinc-300 text-xs mt-0.5">
            {{ toast.subtitle }}
          </div>
          <button
            type="button"
            class="mt-1.5 text-xs font-medium text-emerald-300 hover:text-emerald-200 underline"
            @click="router.push(toast.actionPath); dismissToast(toast.id)"
          >
            {{ toast.actionLabel }}
          </button>
        </div>
        <button
          type="button"
          class="text-zinc-500 hover:text-zinc-200 text-xs px-1"
          @click="dismissToast(toast.id)"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>
