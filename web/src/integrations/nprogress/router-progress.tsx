import { useEffect } from 'react'

import { useRouter } from '@tanstack/react-router'

import NProgress from 'nprogress'

NProgress.configure({ showSpinner: false })

export default function RouterProgress() {
  const router = useRouter()

  useEffect(() => {
    const handleStart = (event: {
      fromLocation?: unknown
      pathChanged: boolean
      hrefChanged: boolean
    }) => {
      if (!event.fromLocation) return
      if (event.pathChanged || event.hrefChanged) {
        NProgress.start()
      }
    }

    const handleDone = () => {
      NProgress.done()
    }

    const unsubBefore = router.subscribe('onBeforeNavigate', handleStart)
    const unsubRendered = router.subscribe('onRendered', handleDone)

    return () => {
      unsubBefore()
      unsubRendered()
      NProgress.done()
    }
  }, [router])

  return null
}
