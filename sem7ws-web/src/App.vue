<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

function handleUnauthorized() {
  authStore.logout('Sesja wygasła lub brak autoryzacji.')
  router.push({ name: 'login' })
}

function handleForbidden() {
  router.push({ name: 'unauthorized' })
}

function handleExpired(e) {
  const reason = e?.detail || 'Sesja wygasła.'
  authStore.logout(reason)
  router.push({ name: 'login', query: { expired: '1' } })
}

onMounted(() => {
  window.addEventListener('auth:unauthorized', handleUnauthorized)
  window.addEventListener('auth:forbidden', handleForbidden)
  window.addEventListener('auth:expired', handleExpired)
})

onUnmounted(() => {
  window.removeEventListener('auth:unauthorized', handleUnauthorized)
  window.removeEventListener('auth:forbidden', handleForbidden)
  window.removeEventListener('auth:expired', handleExpired)
})
</script>

<template>
  <RouterView />
</template>
