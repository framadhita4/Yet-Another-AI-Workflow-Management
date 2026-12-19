/** Cookie name for the JWT returned by the Rust API (`AuthResponseDto.token`). */
export const AUTH_TOKEN_COOKIE = 'yawm_auth_token'
export const REFRESH_TOKEN_COOKIE = 'yawm_refresh_token'

const MAX_AGE_SEC = 60 * 60 * 24 * 7

export function readAuthTokenFromCookieHeader(
  cookieHeader: string | null,
  cookieName: string = AUTH_TOKEN_COOKIE,
): string | null {
  if (!cookieHeader) {
    return null
  }
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim()
    const eq = trimmed.indexOf('=')
    if (eq === -1) {
      continue
    }
    const name = trimmed.slice(0, eq)
    if (name !== cookieName) {
      continue
    }
    const raw = trimmed.slice(eq + 1)
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }
  return null
}

export function getBrowserAuthToken(): string | null {
  if (typeof document === 'undefined') {
    return null
  }
  return readAuthTokenFromCookieHeader(document.cookie, AUTH_TOKEN_COOKIE)
}

export function setBrowserAuthToken(token: string) {
  if (typeof document === 'undefined') {
    return
  }
  const secure = import.meta.env.PROD ? '; Secure' : ''
  document.cookie = `${AUTH_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${MAX_AGE_SEC}; SameSite=Lax${secure}`
}

export function clearBrowserAuthToken() {
  if (typeof document === 'undefined') {
    return
  }
  document.cookie = `${AUTH_TOKEN_COOKIE}=; Path=/; Max-Age=0`
}

export function getBrowserRefreshToken(): string | null {
  if (typeof document === 'undefined') {
    return null
  }
  return readAuthTokenFromCookieHeader(document.cookie, REFRESH_TOKEN_COOKIE)
}

export function setBrowserRefreshToken(token: string) {
  if (typeof document === 'undefined') {
    return
  }
  const secure = import.meta.env.PROD ? '; Secure' : ''
  document.cookie = `${REFRESH_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${MAX_AGE_SEC}; SameSite=Lax${secure}`
}

export function clearBrowserRefreshToken() {
  if (typeof document === 'undefined') {
    return
  }
  document.cookie = `${REFRESH_TOKEN_COOKIE}=; Path=/; Max-Age=0`
}
