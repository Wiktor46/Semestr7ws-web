<script setup>
import { ref, reactive, onMounted } from 'vue'
import { api } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const users = ref([])
const loading = ref(false)
const notification = ref(null)

const isModalOpen = ref(false)
const isSaving = ref(false)
const selectedUser = ref(null)

const form = reactive({
  firstName: '',
  lastName: '',
  qth: '',
  role: 'User'
})

function notify(text, type = 'success') {
  notification.value = { text, type }
  setTimeout(() => {
    if (notification.value?.text === text) {
      notification.value = null
    }
  }, 4000)
}

async function loadUsers() {
  loading.value = true
  try {
    users.value = await api.getUsers()
  } catch (err) {
    notify(err.message, 'error')
  } finally {
    loading.value = false
  }
}

function openEditModal(user) {
  selectedUser.value = user
  form.firstName = user.firstName
  form.lastName = user.lastName
  form.qth = user.qth
  form.role = user.role
  isModalOpen.value = true
}

async function saveUser() {
  if (!selectedUser.value) return
  isSaving.value = true
  try {
    await api.updateUser(selectedUser.value.id, { ...form })
    notify(`Zaktualizowano użytkownika ${selectedUser.value.callsign}`)
    isModalOpen.value = false
    await loadUsers()
  } catch (err) {
    notify(err.message, 'error')
  } finally {
    isSaving.value = false
  }
}

async function handleDelete(user) {
  if (user.id === authStore.user?.id) {
    notify('Nie możesz usunąć swojego własnego konta.', 'error')
    return
  }

  if (!confirm(`Czy na pewno usunąć użytkownika ${user.callsign}? Ta operacja jest nieodwracalna.`)) {
    return
  }

  try {
    await api.deleteUser(user.id)
    notify(`Usunięto użytkownika ${user.callsign}`)
    await loadUsers()
  } catch (err) {
    notify(err.message, 'error')
  }
}

function formatDate(iso) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  } catch {
    return iso
  }
}

onMounted(() => {
  loadUsers()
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
    <div class="flex items-center justify-between pb-2 border-b border-zinc-800">
      <div>
        <h2 class="text-base font-semibold text-white tracking-tight flex items-center gap-2">
          Użytkownicy
          <span class="text-xs font-mono font-normal text-zinc-400">({{ users.length }})</span>
        </h2>
        <p class="text-xs text-zinc-400">Zarządzanie kontami i uprawnieniami w tabeli users.db</p>
      </div>

      <button
        @click="loadUsers"
        class="px-3 py-1.5 rounded-md text-xs bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition"
      >
        Odśwież
      </button>
    </div>

    <!-- Data Table -->
    <div class="bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto shadow-sm">
      <table class="w-full text-left text-xs">
        <thead class="bg-zinc-950/60 text-zinc-400 font-medium uppercase text-[10px] tracking-wider border-b border-zinc-800">
          <tr>
            <th class="py-2.5 px-3">ID</th>
            <th class="py-2.5 px-3">Znak wywoławczy</th>
            <th class="py-2.5 px-3">Imię i nazwisko</th>
            <th class="py-2.5 px-3">QTH</th>
            <th class="py-2.5 px-3">Rola w systemie</th>
            <th class="py-2.5 px-3">Rejestracja</th>
            <th class="py-2.5 px-3 text-right">Akcje</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-800/60 font-mono text-[11px]">
          <tr v-if="loading">
            <td colspan="7" class="py-10 text-center text-zinc-500 font-sans">Ładowanie użytkowników...</td>
          </tr>
          <tr v-else-if="users.length === 0">
            <td colspan="7" class="py-10 text-center text-zinc-500 font-sans">Brak zarejestrowanych użytkowników.</td>
          </tr>
          <tr v-for="u in users" :key="u.id" class="hover:bg-zinc-800/40 transition-colors">
            <td class="py-2.5 px-3 text-zinc-500">#{{ u.id }}</td>
            <td class="py-2.5 px-3">
              <span class="font-bold text-white tracking-wider text-xs">{{ u.callsign }}</span>
              <span v-if="u.id === authStore.user?.id" class="ml-1.5 text-[9px] px-1 py-0.2 rounded bg-zinc-800 text-emerald-400 font-sans">
                (Ty)
              </span>
            </td>
            <td class="py-2.5 px-3 font-sans text-zinc-200">{{ u.firstName }} {{ u.lastName }}</td>
            <td class="py-2.5 px-3 text-zinc-400">{{ u.qth }}</td>
            <td class="py-2.5 px-3 font-sans">
              <span
                class="px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase"
                :class="[
                  u.role === 'Admin'
                    ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                    : 'bg-zinc-800 text-zinc-400 border border-zinc-700/50'
                ]"
              >
                {{ u.role }}
              </span>
            </td>
            <td class="py-2.5 px-3 text-zinc-500 font-sans">{{ formatDate(u.createdAt) }}</td>
            <td class="py-2.5 px-3 text-right font-sans whitespace-nowrap">
              <button
                @click="openEditModal(u)"
                class="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition text-[11px] mr-1"
              >
                Edytuj / Rola
              </button>
              <button
                v-if="u.id !== authStore.user?.id"
                @click="handleDelete(u)"
                class="px-2 py-1 rounded bg-zinc-800 hover:bg-rose-600/80 text-zinc-400 hover:text-white transition text-[11px]"
              >
                Usuń
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Edit User Modal -->
    <div
      v-if="isModalOpen"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-zinc-900 border border-zinc-800 rounded-xl p-6 max-w-sm w-full shadow-2xl space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h3 class="text-sm font-semibold text-white">
            Edycja: <span class="font-mono text-zinc-300">{{ selectedUser?.callsign }}</span>
          </h3>
          <button @click="isModalOpen = false" class="text-zinc-400 hover:text-white text-xs font-bold">✕</button>
        </div>

        <form @submit.prevent="saveUser" class="space-y-3">
          <div>
            <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Rola w systemie *</label>
            <select
              v-model="form.role"
              required
              class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500 font-semibold"
            >
              <option value="User">User (Zwykły krótkofalowiec)</option>
              <option value="Admin">Admin (Uprawnienia administratora)</option>
            </select>
          </div>

          <div>
            <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Imię *</label>
            <input
              v-model="form.firstName"
              required
              class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Nazwisko *</label>
            <input
              v-model="form.lastName"
              required
              class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label class="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">QTH *</label>
            <input
              v-model="form.qth"
              required
              class="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-500 font-mono"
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
              {{ isSaving ? 'Zapisywanie...' : 'Zapisz zmiany' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
