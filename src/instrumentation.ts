// Payload starts on the first request; the newsletter sender (Payload onInit) must not wait for
// a visitor after a restart, so make one local request once the server is listening.
export function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const port = process.env.PORT || '3001'
  setTimeout(() => {
    fetch(`http://127.0.0.1:${port}/api/globals/newsletter-settings`).catch(() => {
      // The first visitor starts Payload instead.
    })
  }, 5000)
}
