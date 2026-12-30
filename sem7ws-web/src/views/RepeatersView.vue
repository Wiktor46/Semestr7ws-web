<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'

const repeaters = ref([])
const loading = ref(false)
const notification = ref(null)

const filters = reactive({
  search: '',
  band: '',
  region: '',
  mode: '',
  network: '',
  status: ''
})

const isModalOpen = ref(false)
const isSaving = ref(false)
const editingId = ref(null)
const modalError = ref('')

function toNullableNumber(val) {
  if (val === '' || val === null || val === undefined) return null
  const num = Number(val)
  return Number.isNaN(num) ? null : num
}

const form = reactive({
  callsign: '',
  region: 5,
  mode: 'FM',
  network: null,
  band: '2m',
  rxFrequency: 145.6000,
  txFrequency: 145.0000,
  ctcssRx: null,
  ctcssTx: null,
  power: 15,
  status: 'aktywny',
  qth: '',
  latitude: 52.2319,
  longitude: 21.0067,
  altitudeMasl: null,
  heightAgl: null,
  licenseExpirationDate: null
})

function notify(text, type = 'success') {
  notification.value = { text, type }
  setTimeout(() => {
    if (notification.value?.text === text) {
      notification.value = null
    }
  }, 4000)
}

async function loadRepeaters() {
  loading.value = true
  try {
    repeaters.value = await api.getRepeaters(filters)
  } catch (err) {
    notify(err.message, 'error')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  editingId.value = null
  form.callsign = ''
  form.region = 5
  form.mode = 'FM'
  form.network = null
  form.band = '2m'
  form.rxFrequency = 145.6000
  form.txFrequency = 145.0000
  form.ctcssRx = null
  form.ctcssTx = null
  form.power = 15
  form.status = 'aktywny'
  form.qth = ''
  form.latitude = 52.2319
  form.longitude = 21.0067
  form.altitudeMasl = null
  form.heightAgl = null
  form.licenseExpirationDate = null
}

function openCreateModal() {
  resetForm()
  modalError.value = ''
  isModalOpen.value = true
}

function openEditModal(rep) {
  editingId.value = rep.id
  modalError.value = ''
  form.callsign = rep.callsign
  form.region = rep.region
  form.mode = rep.mode
  form.network = rep.network || null
  form.band = rep.band
  form.rxFrequency = rep.rxFrequency
  form.txFrequency = rep.txFrequency
  form.ctcssRx = rep.ctcssRx
  form.ctcssTx = rep.ctcssTx
  form.power = rep.power
  form.status = rep.status
  form.qth = rep.qth
  form.latitude = rep.latitude
  form.longitude = rep.longitude
  form.altitudeMasl = rep.altitudeMasl
  form.heightAgl = rep.heightAgl
  form.licenseExpirationDate = rep.licenseExpirationDate ? rep.licenseExpirationDate.split('T')[0] : null
  isModalOpen.value = true
}

async function saveRepeater() {
  isSaving.value = true
  modalError.value = ''
  try {
    const payload = {
      callsign: form.callsign.trim().toUpperCase(),
      region: Number(form.region),
      mode: form.mode,
      network: form.network ? form.network : null,
      band: form.band,
      rxFrequency: Number(form.rxFrequency),
      txFrequency: Number(form.txFrequency),
      ctcssRx: toNullableNumber(form.ctcssRx),
      ctcssTx: toNullableNumber(form.ctcssTx),
      power: Number(form.power),
      status: form.status,
      qth: form.qth.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      altitudeMasl: toNullableNumber(form.altitudeMasl),
      heightAgl: toNullableNumber(form.heightAgl),
      licenseExpirationDate: form.licenseExpirationDate ? new Date(form.licenseExpirationDate).toISOString() : null
    }

    if (editingId.value) {
      await api.updateRepeater(editingId.value, payload)
      notify(`Zaktualizowano przemiennik ${payload.callsign}`)
    } else {
      await api.createRepeater(payload)
      notify(`Dodano nowy przemiennik ${payload.callsign}`)
    }

    isModalOpen.value = false
    await loadRepeaters()
  } catch (err) {
    modalError.value = err.message
  } finally {
    isSaving.value = false
  }
}

async function handleDelete(rep) {
  if (!confirm(`Czy na pewno usunąć przemiennik ${rep.callsign}?`)) return
  try {
    await api.deleteRepeater(rep.id)
    notify(`Usunięto przemiennik ${rep.callsign}`)
    await loadRepeaters()
  } catch (err) {
    notify(err.message, 'error')
  }
}

function getRatingInfo(r) {
  const pos = Number(r.positiveRatings || 0)
  const neg = Number(r.negativeRatings || 0)
  const total = pos + neg
  if (total === 0) return null
  return {
    percent: Math.round((pos / total) * 100),
    pos,
    neg,
    total
  }
}

onMounted(() => {
  loadRepeaters()
  window.addEventListener('ws:repeaters-updated', loadRepeaters)
})

onUnmounted(() => {
  window.removeEventListener('ws:repeaters-updated', loadRepeaters)
})
</script>

<template>
  <div class="space-y-4">
    <!-- Notifications -->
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
          Baza przemienników
          <span class="text-xs font-mono font-normal text-zinc-400">({{ repeaters.length }})</span>
        </h2>
        <p class="text-xs text-zinc-400">Zarządzanie wpisami w tabeli repeaters.db</p>
      </div>

      <button
        @click="openCreateModal"
        class="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 transition cursor-pointer flex items-center gap-1.5"
      >
        <span>+</span> Dodaj przemiennik
      </button>
    </div>

    <!-- Minimalist Filter Bar -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 bg-zinc-900/60 p-3 rounded-xl border border-zinc-800/80">
      <input
        v-model="filters.search"
        @input="loadRepeaters"
        type="text"
        placeholder="Szukaj (znak/QTH)..."
        class="col-span-2 sm:col-span-1 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
      />

      <select
        v-model="filters.band"
        @change="loadRepeaters"
        class="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
      >
        <option value="">Wszystkie pasma</option>
        <option value="2m">2m</option>
        <option value="70cm">70cm</option>
        <option value="6m">6m</option>
        <option value="10m">10m</option>
        <option value="23cm">23cm</option>
      </select>

      <select
        v-model="filters.region"
        @change="loadRepeaters"
        class="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
      >
        <option value="">Wszystkie okręgi</option>
        <option v-for="r in 9" :key="r" :value="r">Okręg {{ r }}</option>
      </select>

      <select
        v-model="filters.mode"
        @change="loadRepeaters"
        class="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
      >
        <option value="">Wszystkie emisje</option>
        <option value="FM">FM</option>
        <option value="DMR">DMR</option>
        <option value="C4FM">C4FM</option>
        <option value="DSTAR">DSTAR</option>
      </select>

      <select
        v-model="filters.status"
        @change="loadRepeaters"
        class="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
      >
        <option value="">Wszystkie statusy</option>
        <option value="aktywny">Aktywny</option>
        <option value="testowany">Testowany</option>
        <option value="nieaktywny">Nieaktywny</option>
      </select>

      <select
        v-model="filters.network"
        @change="loadRepeaters"
        class="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
      >
        <option value="">Wszystkie sieci</option>
        <option value="brak">Brak sieci (lokalny)</option>
        <option value="fmlink">FM Link</option>
        <option value="fmpoland">FM Poland</option>
        <option value="echolink">EchoLink</option>
        <option value="sqlink">SQ Link</option>
        <option value="minilink">MiniLink</option>
      </select>
    </div>

    <!-- Data Table -->
    <div class="bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto shadow-sm">
      <table class="w-full text-left text-xs">
        <thead class="bg-zinc-950/60 text-zinc-400 font-medium uppercase text-[10px] tracking-wider border-b border-zinc-800">
          <tr>
            <th class="py-2.5 px-3">Znak</th>
            <th class="py-2.5 px-3">Okręg</th>
            <th class="py-2.5 px-3">Pasmo/Emisja</th>
            <th class="py-2.5 px-3">Sieć</th>
            <th class="py-2.5 px-3">TX / RX (MHz)</th>
            <th class="py-2.5 px-3">CTCSS</th>
            <th class="py-2.5 px-3">Wysokości</th>
            <th class="py-2.5 px-3">Moc</th>
            <th class="py-2.5 px-3">QTH & Koordynaty</th>
            <th class="py-2.5 px-3">Ocena</th>
            <th class="py-2.5 px-3">Status</th>
            <th class="py-2.5 px-3 text-right">Akcje</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-800/60 font-mono text-[11px]">
          <tr v-if="loading">
            <td colspan="12" class="py-10 text-center text-zinc-500 font-sans">Ładowanie danych...</td>
          </tr>
          <tr v-else-if="repeaters.length === 0">
            <td colspan="12" class="py-10 text-center text-zinc-500 font-sans">Brak przemienników spełniających kryteria.</td>
          </tr>
          <tr v-for="r in repeaters" :key="r.id" class="hover:bg-zinc-800/40 transition-colors">
            <td class="py-2.5 px-3 font-bold text-white tracking-wide">{{ r.callsign }}</td>
            <td class="py-2.5 px-3">
              <span class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">SP{{ r.region }}</span>
            </td>
            <td class="py-2.5 px-3 font-sans">
              <span class="font-semibold text-zinc-200">{{ r.band }}</span>
              <span class="ml-1 text-[10px] px-1 py-0.2 rounded bg-zinc-800 text-amber-400 font-mono">{{ r.mode }}</span>
            </td>
            <td class="py-2.5 px-3 font-sans">
              <span v-if="r.network" class="px-1.5 py-0.5 rounded text-[10px] bg-zinc-800 text-zinc-300 font-mono">
                {{ r.network }}
              </span>
              <span v-else class="text-zinc-500 italic text-[10px]">brak</span>
            </td>
            <td class="py-2.5 px-3 text-zinc-300">
              <div>{{ r.txFrequency.toFixed(4) }}</div>
              <div class="text-zinc-500">{{ r.rxFrequency.toFixed(4) }}</div>
            </td>
            <td class="py-2.5 px-3 text-zinc-400">
              <span v-if="r.ctcssTx || r.ctcssRx">{{ r.ctcssTx || '-' }}/{{ r.ctcssRx || '-' }}</span>
              <span v-else class="text-zinc-500 italic text-[10px]">brak</span>
            </td>
            <td class="py-2.5 px-3 font-sans text-[10px]">
              <div>{{ r.altitudeMasl !== null ? `${r.altitudeMasl}m npm` : 'npm: brak' }}</div>
              <div class="text-zinc-400">{{ r.heightAgl !== null ? `${r.heightAgl}m npg` : 'npg: brak' }}</div>
            </td>
            <td class="py-2.5 px-3 font-mono text-zinc-300">{{ r.power }}W</td>
            <td class="py-2.5 px-3 font-sans max-w-xs">
              <div class="text-zinc-200 truncate font-medium">{{ r.qth }}</div>
              <div class="text-zinc-500 font-mono text-[10px]">{{ r.latitude.toFixed(4) }}, {{ r.longitude.toFixed(4) }}</div>
            </td>
            <td class="py-2.5 px-3 font-mono whitespace-nowrap">
              <template v-if="getRatingInfo(r)">
                <span
                  class="font-semibold"
                  :class="
                    getRatingInfo(r).percent >= 70 ? 'text-emerald-400' :
                    getRatingInfo(r).percent >= 40 ? 'text-amber-400' :
                    'text-rose-400'
                  "
                >
                  {{ getRatingInfo(r).percent }}%
                </span>
                <span class="text-zinc-500 text-[10px] ml-1">
                  ({{ getRatingInfo(r).pos }}/{{ getRatingInfo(r).total }})
                </span>
              </template>
              <span v-else class="text-zinc-500 font-sans italic text-[10px]">brak</span>
            </td>
            <td class="py-2.5 px-3 font-sans">
              <span
                class="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider"
                :class="[
                  r.status === 'aktywny' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  r.status === 'testowany' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                  'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                ]"
              >
                {{ r.status }}
              </span>
            </td>
            <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap font-sans">
              <button
                @click="openEditModal(r)"
                class="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition text-[11px]"
              >
                Edytuj
              </button>
              <button
                @click="handleDelete(r)"
                class="px-2 py-1 rounded bg-zinc-800 hover:bg-rose-600/80 text-zinc-400 hover:text-white transition text-[11px]"
              >
                Usuń
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Minimalist Modal: Add / Edit -->
    <div
      v-if="isModalOpen"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div class="bg-zinc-900 border border-zinc-800 rounded-xl p-6 max-w-xl w-full my-6 shadow-2xl space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h3 class="text-sm font-semibold text-white">
            {{ editingId ? 'Edytuj przemiennik' : 'Nowy przemiennik' }}
          </h3>
          <button @click="isModalOpen = false" class="text-zinc-400 hover:text-white text-xs font-bold">✕</button>
        </div>

        <form @submit.prevent="saveRepeater" class="space-y-3">
          <div
            v-if="modalError"
            class="p-2.5 rounded-lg text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300"
          >
            {{ modalError }}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Znak *</label>
              <input
                v-model="form.callsign"
                required
                placeholder="SR5WA"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white uppercase focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Okręg (1-9) *</label>
              <input
                v-model.number="form.region"
                type="number"
                min="1"
                max="9"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Pasmo *</label>
              <select
                v-model="form.band"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="2m">2m</option>
                <option value="70cm">70cm</option>
                <option value="6m">6m</option>
                <option value="10m">10m</option>
                <option value="23cm">23cm</option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Tryb *</label>
              <select
                v-model="form.mode"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="FM">FM</option>
                <option value="DMR">DMR</option>
                <option value="C4FM">C4FM</option>
                <option value="DSTAR">DSTAR</option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Sieć</label>
              <select
                v-model="form.network"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option :value="null">Brak (lokalny)</option>
                <option value="fmlink">FM Link</option>
                <option value="fmpoland">FM Poland</option>
                <option value="echolink">EchoLink</option>
                <option value="sqlink">SQ Link</option>
                <option value="minilink">MiniLink</option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Status</label>
              <select
                v-model="form.status"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="aktywny">Aktywny</option>
                <option value="testowany">Testowany</option>
                <option value="nieaktywny">Nieaktywny</option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">RX (MHz) *</label>
              <input
                v-model.number="form.rxFrequency"
                type="number"
                step="0.0001"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">TX (MHz) *</label>
              <input
                v-model.number="form.txFrequency"
                type="number"
                step="0.0001"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Moc (W) (1-15) *</label>
              <input
                v-model.number="form.power"
                type="number"
                min="1"
                max="15"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">CTCSS RX (Hz)</label>
              <input
                v-model.number="form.ctcssRx"
                type="number"
                step="0.1"
                placeholder="puste jeśli brak"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">CTCSS TX (Hz)</label>
              <input
                v-model.number="form.ctcssTx"
                type="number"
                step="0.1"
                placeholder="puste jeśli brak"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Wygasa pozwolenie</label>
              <input
                v-model="form.licenseExpirationDate"
                type="date"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Wysokość n.p.m. (m)</label>
              <input
                v-model.number="form.altitudeMasl"
                type="number"
                step="0.1"
                placeholder="np. 1362"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Wysokość n.p.g. (m)</label>
              <input
                v-model.number="form.heightAgl"
                type="number"
                step="0.1"
                placeholder="np. 6"
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Szerokość geogr. (Lat) *</label>
              <input
                v-model.number="form.latitude"
                type="number"
                step="0.0001"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div class="sm:col-span-3">
              <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Długość geogr. (Lon) *</label>
              <input
                v-model.number="form.longitude"
                type="number"
                step="0.0001"
                required
                class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">QTH / Opis lokalizacji *</label>
            <input
              v-model="form.qth"
              required
              placeholder="np. Warszawa PKiN (KO02ne)"
              class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-zinc-800">
            <button
              type="button"
              @click="isModalOpen = false"
              class="px-3 py-1.5 rounded text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
            >
              Anuluj
            </button>
            <button
              type="submit"
              :disabled="isSaving"
              class="px-4 py-1.5 rounded text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-950 transition disabled:opacity-50"
            >
              {{ isSaving ? 'Zapisywanie...' : 'Zapisz' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
