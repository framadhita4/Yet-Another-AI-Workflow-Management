import { Toaster as HotToaster } from 'react-hot-toast'

import { resolveToastPayload, toast } from '#/lib/toast'

import { Toast } from './ui/toast'

export function Toaster() {
  return (
    <HotToaster
      position="top-right"
      gutter={8}
      containerStyle={{
        top: 16,
        right: 16,
        zIndex: 100,
      }}
      toastOptions={{
        duration: 4500,
        removeDelay: 300,
      }}
    >
      {(t) => {
        const { title, description, variant, action } = resolveToastPayload(t)

        return (
          <Toast
            key={t.id}
            variant={variant}
            title={title}
            description={description}
            action={action}
            visible={t.visible}
            onClose={() => toast.dismiss(t.id)}
            style={t.style}
            className={t.className}
          />
        )
      }}
    </HotToaster>
  )
}
