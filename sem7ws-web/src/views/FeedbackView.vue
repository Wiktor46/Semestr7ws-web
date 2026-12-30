<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'

const messages = ref([])
const loading = ref(false)
const notification = ref(null)

function notify(text, type = 'success') {
  notification.value = { text, type }
  setTimeout(() => {
    if (notification.value?.text === text) {
      notification.value = null
    }
  }, 4000)
}

async function loadFeedback() {
  loading.value = true
  try {
    messages.value = await api.getFeedback()
  } catch (err) {
    notify(err.message || 'Nie udało się pobrać wiadomości.', 'error')
  } finally {
    loading.value = false
  }
}

async function handleDelete(msg) {
  if (!confirm(`Usunąć wiadomość "${msg.subject}" od ${msg.userCallsign}?`)) return
  try {
    await api.deleteFeedback(msg.id)
    notify('Usunięto wiadomość.')
    await loadFeedback()
  } catch (err) {
    notify(err.message || 'Nie udało się usunąć wiadomości.', 'error')
  }
}

function mailtoHref(msg) {
  if (!msg.contactEmail) return ''
  const subject = encodeURIComponent(`Re: ${msg.subject}`)
  return `mailto:${msg.contactEmail}?subject=${subject}`
}

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return iso
  }
}

onMounted(() => {
  loadFeedback()
  window.addEventListener('ws:new-feedback', loadFeedback)
  window.addEventListener('ws:feedback-updated', loadFeedback)
})

onUnmounted(() => {
  window.removeEventListener('ws:new-feedback', loadFeedback)
  window.removeEventListener('ws:feedback-updated', loadFeedback)
})
</script>

<template>
  <div class="space-y-4">
    <!-- Notification -->
    <div
      v-if="notification"
      class="p-3 rounded-lg text-xs flex items-center justify-between border"
      :class="notification.type === 'error' ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'"
    >
      <span>{{ notification.text }}</span>
      <button @click="notification = null" class="text-xs font-bold px-1 text-zinc-400 hover:text-white">✕</button>
    </div>

    <!-- Header -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-zinc-800">
      <div>
        <h2 class="text-base font-semibold text-white tracking-tight flex items-center gap-2">
          Feedback użytkowników
          <span class="text-xs font-mono font-normal text-zinc-400">({{ messages.length }})</span>
        </h2>
        <p class="text-xs text-zinc-400">Wiadomości przesłane z aplikacji mobilnej</p>
      </div>

      <button
        @click="loadFeedback"
        class="px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
      >
        Odśwież
      </button>
    </div>

    <!-- Loading / Empty -->
    <div v-if="loading" class="text-center py-12 text-xs text-zinc-500">
      Ładowanie wiadomości...
    </div>

    <div v-else-if="messages.length === 0" class="text-center py-12 text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
      Brak wiadomości feedbacku.
    </div>

    <!-- Messages List -->
    <div v-else class="space-y-3">
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 space-y-3"
      >
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-xs font-semibold text-zinc-100 bg-zinc-800 px-2 py-0.5 rounded">
                {{ msg.userCallsign }}
              </span>
              <span class="text-xs text-zinc-500">{{ formatDate(msg.createdAt) }}</span>
              <a
                v-if="msg.contactEmail"
                :href="mailtoHref(msg)"
                class="text-xs text-emerald-400 hover:text-emerald-300 underline"
              >
                {{ msg.contactEmail }}
              </a>
            </div>
            <h3 class="text-sm font-semibold text-white mt-1.5">{{ msg.subject }}</h3>
          </div>

          <div class="flex items-center gap-2">
            <a
              v-if="msg.contactEmail"
              :href="mailtoHref(msg)"
              class="px-3 py-1.5 rounded-md bg-zinc-100 text-zinc-900 text-xs font-medium hover:bg-white transition-colors"
            >
              Odpowiedz mailem
            </a>
            <button
              @click="handleDelete(msg)"
              class="px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors"
            >
              Usuń
            </button>
          </div>
        </div>

        <p class="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
          {{ msg.message }}
        </p>
      </div>
    </div>
  </div>
</template>
