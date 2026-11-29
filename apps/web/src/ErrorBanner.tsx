import { ApiError } from './api/client'

export function ErrorBanner({ error }: { readonly error: unknown }) {
  if (!error) return null
  const msg =
    error instanceof ApiError
      ? `${error.code}: ${error.message}${error.requestId ? ` (request ${error.requestId})` : ''}`
      : error instanceof Error
        ? error.message
        : String(error)
  return (
    <p className="error" role="alert">
      {msg}
    </p>
  )
}
