import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const localApiUrl =
  configuredApiUrl &&
  /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?(?:\/|$)/i.test(
    configuredApiUrl,
  )
const invalidProductionApiUrl = import.meta.env.PROD && localApiUrl
const sameOriginProductionFallback =
  import.meta.env.PROD && !configuredApiUrl
const apiBaseURL = invalidProductionApiUrl
  ? '/api'
  : configuredApiUrl ||
    (import.meta.env.DEV ? 'http://localhost:5001/api' : '/api')

export const api = axios.create({
  baseURL: apiBaseURL,
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('adminToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getErrorMessage(error) {
  if (invalidProductionApiUrl) {
    return 'L’API de production pointe vers localhost, inaccessible depuis le site en ligne. Configurez VITE_API_URL avec l’adresse publique de l’API.'
  }

  if (
    sameOriginProductionFallback &&
    error.response?.status === 404 &&
    !error.response.data?.message
  ) {
    return 'La route /api n’est pas reliée à l’API. Configurez VITE_API_URL avec l’adresse publique de l’API.'
  }

  return (
    error.response?.data?.message ||
    (error.code === 'ERR_NETWORK'
      ? 'Impossible de joindre le serveur. Vérifiez que l’API est démarrée.'
      : error.message || 'Une erreur inattendue est survenue.')
  )
}
