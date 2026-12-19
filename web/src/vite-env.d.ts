/// <reference types="vite/client" />

declare module 'nprogress' {
  interface NProgressOptions {
    minimum?: number
    template?: string
    easing?: string
    speed?: number
    trickle?: boolean
    trickleSpeed?: number
    showSpinner?: boolean
    parent?: string
  }

  interface NProgress {
    configure: (options: NProgressOptions) => NProgress
    start: () => NProgress
    done: (force?: boolean) => NProgress
    set: (n: number) => NProgress
    inc: (amount?: number) => NProgress
    remove: () => void
    isStarted: () => boolean
  }

  const nprogress: NProgress
  export default nprogress
}

declare module '@carbon/colors' {
  const colors: Record<string, string>
  export default colors
  export const colors: Record<string, string>
  export const black: string
  export const white: string
  export const blue10: string
  export const blue20: string
  export const blue40: string
  export const blue60: string
  export const gray10: string
  export const gray20: string
  export const gray30: string
  export const gray40: string
  export const gray60: string
  export const gray70: string
  export const gray80: string
  export const gray90: string
  export const gray100: string
  export const red50: string
  export const red60: string
  export const green40: string
  export const green50: string
  export const teal30: string
  export const teal50: string
}
