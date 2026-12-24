import * as signalR from '@microsoft/signalr'

let connection = null

export async function startNotifications(token, handlers = {}) {
  if (!token) return null

  if (connection) {
    await stopNotifications()
  }

  connection = new signalR.HubConnectionBuilder()
    .withUrl('/hubs/notifications', {
      accessTokenFactory: () => token,
    })
    .withAutomaticReconnect()
    .configureLogging(signalR.LogLevel.Warning)
    .build()

  if (handlers.onNewProposal) {
    connection.on('NewProposal', handlers.onNewProposal)
  }
  if (handlers.onProposalsUpdated) {
    connection.on('ProposalsUpdated', handlers.onProposalsUpdated)
  }
  if (handlers.onRepeatersUpdated) {
    connection.on('RepeatersUpdated', handlers.onRepeatersUpdated)
  }

  try {
    await connection.start()
  } catch (err) {
    console.warn('SignalR connection failed:', err)
  }

  return connection
}

export async function stopNotifications() {
  if (!connection) return
  try {
    await connection.stop()
  } catch {
    // ignore stop errors
  } finally {
    connection = null
  }
}

export function getNotificationsConnection() {
  return connection
}
