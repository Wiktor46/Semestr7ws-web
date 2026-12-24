<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'

const proposals = ref([])
const loading = ref(false)
const statusFilter = ref('')
const notification = ref(null)

const isReviewModalOpen = ref(false)
const selectedProposal = ref(null)
const reviewAction = ref('approve')
const reviewNote = ref('')
const isSubmitting = ref(false)

function notify(text, type = 'success') {
  notification.value = { text, type }
  setTimeout(() => {
    if (notification.value?.text === text) {
      notification.value = null
    }
  }, 4000)
}

async function loadProposals() {
  loading.value = true
  try {
    proposals.value = await api.getProposals(statusFilter.value)
  } catch (err) {
    notify(err.message, 'error')
  } finally {
    loading.value = false
  }
}

function openReview(proposal, action) {
  selectedProposal.value = proposal
  reviewAction.value = action
  reviewNote.value = ''
  isReviewModalOpen.value = true
}

async function submitReview() {
  if (!selectedProposal.value) return
  isSubmitting.value = true
  try {
    await api.reviewProposal(selectedProposal.value.id, reviewAction.value, reviewNote.value)
    notify(
      reviewAction.value === 'approve'
        ? `Zgłoszenie ${selectedProposal.value.callsign} zatwierdzone i dodane do przemienników!`
        : `Zgłoszenie ${selectedProposal.value.callsign} zostało odrzucone.`
    )
    isReviewModalOpen.value = false
    await loadProposals()
  } catch (err) {
    notify(err.message, 'error')
  } finally {
    isSubmitting.value = false
  }
}

function formatDate(iso) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString('pl-PL', {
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
  loadProposals()
  window.addEventListener('ws:new-proposal', loadProposals)
  window.addEventListener('ws:proposals-updated', loadProposals)
})

onUnmounted(() => {
  window.removeEventListener('ws:new-proposal', loadProposals)
  window.removeEventListener('ws:proposals-updated', loadProposals)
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

    <!-- Header Actions -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-zinc-800">
      <div>
        <h2 class="text-base font-semibold text-white tracking-tight flex items-center gap-2">
          Zgłoszenia przemienników
          <span class="text-xs font-mono font-normal text-zinc-400">({{ proposals.length }})</span>
        </h2>
        <p class="text-xs text-zinc-400">Moderacja propozycji nadesłanych przez społeczność</p>
      </div>

      <div class="flex items-center gap-2">
        <select
          v-model="statusFilter"
          @change="loadProposals"
          class="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
        >
          <option value="">Wszystkie statusy</option>
          <option value="oczekujące">Oczekujące</option>
          <option value="zatwierdzone">Zatwierdzone</option>
          <option value="odrzucone">Odrzucone</option>
        </select>

        <button
          @click="loadProposals"
          class="px-3 py-1.5 rounded-md text-xs bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition"
        >
          Odśwież
        </button>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto shadow-sm">
      <table class="w-full text-left text-xs">
        <thead class="bg-zinc-950/60 text-zinc-400 font-medium uppercase text-[10px] tracking-wider border-b border-zinc-800">
          <tr>
            <th class="py-2.5 px-3">ID</th>
            <th class="py-2.5 px-3">Znak</th>
            <th class="py-2.5 px-3">Zgłaszający</th>
            <th class="py-2.5 px-3">Pasmo / Tryb</th>
            <th class="py-2.5 px-3">TX / RX (MHz)</th>
            <th class="py-2.5 px-3">Wysokości</th>
            <th class="py-2.5 px-3">QTH</th>
            <th class="py-2.5 px-3">Status</th>
            <th class="py-2.5 px-3">Notatki</th>
            <th class="py-2.5 px-3 text-right">Moderacja</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-800/60 font-mono text-[11px]">
          <tr v-if="loading">
            <td colspan="10" class="py-10 text-center text-zinc-500 font-sans">Ładowanie zgłoszeń...</td>
          </tr>
          <tr v-else-if="proposals.length === 0">
            <td colspan="10" class="py-10 text-center text-zinc-500 font-sans">Brak zgłoszeń.</td>
          </tr>
          <tr v-for="p in proposals" :key="p.id" class="hover:bg-zinc-800/40 transition-colors">
            <td class="py-2.5 px-3 text-zinc-500">#{{ p.id }}</td>
            <td class="py-2.5 px-3">
              <span class="font-bold text-white tracking-wide block">{{ p.callsign }}</span>
              <span class="text-[10px] text-zinc-400 font-sans">SP{{ p.region }}</span>
            </td>
            <td class="py-2.5 px-3 font-sans">
              <div class="font-mono font-semibold text-zinc-200">{{ p.submittedByCallsign }}</div>
              <div class="text-[10px] text-zinc-500">{{ formatDate(p.submittedAt) }}</div>
            </td>
            <td class="py-2.5 px-3 font-sans">
              <span class="font-semibold text-zinc-200">{{ p.band }}</span>
              <span class="ml-1 text-[10px] px-1 py-0.2 rounded bg-zinc-800 text-amber-400 font-mono">{{ p.mode }}</span>
              <span v-if="p.network" class="block text-[10px] text-zinc-400 font-mono">{{ p.network }}</span>
            </td>
            <td class="py-2.5 px-3 text-zinc-300">
              <div>{{ p.txFrequency.toFixed(4) }}</div>
              <div class="text-zinc-500">{{ p.rxFrequency.toFixed(4) }}</div>
            </td>
            <td class="py-2.5 px-3 font-sans text-[10px]">
              <div>{{ p.altitudeMasl !== null ? `${p.altitudeMasl}m npm` : 'npm: brak' }}</div>
              <div class="text-zinc-400">{{ p.heightAgl !== null ? `${p.heightAgl}m npg` : 'npg: brak' }}</div>
            </td>
            <td class="py-2.5 px-3 font-sans max-w-xs">
              <div class="text-zinc-200 truncate font-medium">{{ p.qth }}</div>
              <div class="text-zinc-500 font-mono text-[10px]">{{ p.latitude.toFixed(4) }}, {{ p.longitude.toFixed(4) }}</div>
            </td>
            <td class="py-2.5 px-3 font-sans">
              <span
                class="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider"
                :class="[
                  p.status === 'zatwierdzone' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  p.status === 'oczekujące' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                  'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                ]"
              >
                {{ p.status }}
              </span>
            </td>
            <td class="py-2.5 px-3 font-sans text-[11px] max-w-xs">
              <div v-if="p.comment" class="text-zinc-300 italic truncate" :title="p.comment">"{{ p.comment }}"</div>
              <div v-if="p.reviewNote" class="text-zinc-400 text-[10px] mt-0.5">Notatka: {{ p.reviewNote }}</div>
            </td>
            <td class="py-2.5 px-3 text-right font-sans whitespace-nowrap">
              <template v-if="p.status === 'oczekujące'">
                <button
                  @click="openReview(p, 'approve')"
                  class="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-zinc-950 border border-emerald-500/30 transition text-[11px] font-medium mr-1"
                >
                  Zatwierdź
                </button>
                <button
                  @click="openReview(p, 'reject')"
                  class="px-2 py-1 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white border border-rose-500/30 transition text-[11px] font-medium"
                >
                  Odrzuć
                </button>
              </template>
              <span v-else class="text-zinc-500 text-[10px] italic">Rozpatrzone</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Review Modal -->
    <div
      v-if="isReviewModalOpen"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-zinc-900 border border-zinc-800 rounded-xl p-6 max-w-sm w-full shadow-2xl space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h3 class="text-sm font-semibold text-white">
            {{ reviewAction === 'approve' ? 'Zatwierdź zgłoszenie' : 'Odrzuć zgłoszenie' }}
          </h3>
          <button @click="isReviewModalOpen = false" class="text-zinc-400 hover:text-white text-xs font-bold">✕</button>
        </div>

        <div class="text-xs text-zinc-300 space-y-1">
          <div>Przemiennik: <span class="font-mono font-bold text-white">{{ selectedProposal?.callsign }}</span></div>
          <div class="text-zinc-400 text-[11px]">Zgłaszający: {{ selectedProposal?.submittedByCallsign }}</div>
        </div>

        <div v-if="reviewAction === 'approve'" class="text-[11px] p-2.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
          Zatwierdzenie automatycznie doda ten przemiennik do aktywnej bazy danych <span class="font-mono font-bold">repeaters.db</span>.
        </div>

        <div>
          <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
            Uzasadnienie / Notatka (opcjonalnie)
          </label>
          <textarea
            v-model="reviewNote"
            rows="3"
            placeholder="Wpisz opcjonalną notatkę..."
            class="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
          ></textarea>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-zinc-800">
          <button
            type="button"
            @click="isReviewModalOpen = false"
            class="px-3 py-1.5 rounded text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
          >
            Anuluj
          </button>
          <button
            type="button"
            :disabled="isSubmitting"
            @click="submitReview"
            class="px-4 py-1.5 rounded text-xs font-semibold text-white transition disabled:opacity-50"
            :class="reviewAction === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'"
          >
            {{ isSubmitting ? 'Zapisywanie...' : (reviewAction === 'approve' ? 'Potwierdź zatwierdzenie' : 'Potwierdź odrzucenie') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
