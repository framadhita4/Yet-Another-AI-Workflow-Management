import type React from 'react'
import { isValidElement } from 'react'

import type { Toast, ToastOptions, ToastPosition } from 'react-hot-toast'
import rhtToast, { resolveValue } from 'react-hot-toast'

export type ToastVariant = 'default' | 'info' | 'success' | 'warning' | 'destructive' | 'loading'

export type ToastItem = {
  id: string
  variant: ToastVariant
  title?: string
  description?: string
  durationMs: number
  createdAt: number
}

export type ToastInput = {
  id?: string
  variant?: ToastVariant
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  durationMs?: number
  duration?: number
  position?: ToastPosition
  className?: string
  style?: React.CSSProperties
}

export type ToastPayload = {
  variant: ToastVariant
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}

const DEFAULT_DURATION_MS = 4500

function isToastInput(value: unknown): value is ToastInput {
  return (
    typeof value === 'object' &&
    value !== null &&
    !isValidElement(value) &&
    ('variant' in value ||
      'title' in value ||
      'description' in value ||
      'action' in value ||
      'durationMs' in value)
  )
}

function mapTypeToVariant(type: Toast['type']): ToastVariant {
  switch (type) {
    case 'error':
      return 'destructive'
    case 'success':
      return 'success'
    case 'loading':
      return 'loading'
    default:
      return 'default'
  }
}

export function resolveToastPayload(t: Toast): ToastPayload {
  const resolved = resolveValue(t.message, t)

  if (typeof resolved === 'object' && resolved !== null && !isValidElement(resolved)) {
    const raw = resolved as Partial<ToastPayload>
    return {
      variant: raw.variant ?? mapTypeToVariant(t.type),
      title: raw.title,
      description: raw.description,
      action: raw.action,
    }
  }

  return {
    variant: mapTypeToVariant(t.type),
    title: resolved as React.ReactNode,
    description: undefined,
    action: undefined,
  }
}

function createToastHandler(defaultVariant?: ToastVariant) {
  return (messageOrInput: React.ReactNode | ToastInput, options?: ToastOptions): string => {
    if (isToastInput(messageOrInput)) {
      const variant = messageOrInput.variant ?? defaultVariant ?? 'default'
      const duration =
        messageOrInput.durationMs ??
        messageOrInput.duration ??
        (variant === 'loading' ? Number.POSITIVE_INFINITY : DEFAULT_DURATION_MS)

      const payload: ToastPayload = {
        variant,
        title: messageOrInput.title,
        description: messageOrInput.description,
        action: messageOrInput.action,
      }

      const mergedOptions: ToastOptions = {
        id: messageOrInput.id,
        duration,
        position: messageOrInput.position,
        className: messageOrInput.className,
        style: messageOrInput.style,
        ...options,
      }

      return rhtToast(payload as unknown as string, mergedOptions)
    }

    const variant = defaultVariant ?? 'default'
    const duration =
      variant === 'loading' ? Number.POSITIVE_INFINITY : (options?.duration ?? DEFAULT_DURATION_MS)

    const payload: ToastPayload = {
      variant,
      title: messageOrInput,
    }

    return rhtToast(payload as unknown as string, {
      duration,
      ...options,
    })
  }
}

type ToastMessage = React.ReactNode | ToastInput

export interface ToastFunction {
  (messageOrInput: ToastMessage, options?: ToastOptions): string
  success: (messageOrInput: ToastMessage, options?: ToastOptions) => string
  error: (messageOrInput: ToastMessage, options?: ToastOptions) => string
  destructive: (messageOrInput: ToastMessage, options?: ToastOptions) => string
  warning: (messageOrInput: ToastMessage, options?: ToastOptions) => string
  info: (messageOrInput: ToastMessage, options?: ToastOptions) => string
  loading: (messageOrInput: ToastMessage, options?: ToastOptions) => string
  promise: typeof rhtToast.promise
  dismiss: typeof rhtToast.dismiss
  remove: typeof rhtToast.remove
  custom: typeof rhtToast.custom
}

const baseToast = createToastHandler()

const toast: ToastFunction = Object.assign(baseToast, {
  success: createToastHandler('success'),
  error: createToastHandler('destructive'),
  destructive: createToastHandler('destructive'),
  warning: createToastHandler('warning'),
  info: createToastHandler('info'),
  loading: createToastHandler('loading'),
  promise: rhtToast.promise,
  dismiss: rhtToast.dismiss,
  remove: rhtToast.remove,
  custom: rhtToast.custom,
})

export function dismissToast(id?: string) {
  rhtToast.dismiss(id)
}

export function clearToasts() {
  rhtToast.dismiss()
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars
export function subscribeToToasts(_listener?: (toasts: Array<ToastItem>) => void) {
  return () => {}
}

export function getToastsSnapshot(): Array<ToastItem> {
  return []
}

export { toast }
export default toast
