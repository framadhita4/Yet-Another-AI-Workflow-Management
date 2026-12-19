import { useEffect, useState } from 'react'

import { EventClient } from '@tanstack/devtools-event-client'

import { fullName, store } from './demo-store'

type EventMap = {
  'store-devtools:state': {
    firstName: string
    lastName: string
    fullName: string
  }
}

class StoreDevtoolsEventClient extends EventClient<EventMap> {
  constructor() {
    super({
      pluginId: 'store-devtools',
    })
  }
}

const sdec = new StoreDevtoolsEventClient()

store.subscribe(() => {
  sdec.emit('store-devtools:state', {
    firstName: store.state.firstName,
    lastName: store.state.lastName,
    fullName: fullName.state,
  })
})

function DevtoolPanel() {
  const [state, setState] = useState<EventMap['store-devtools:state']>(() => ({
    firstName: store.state.firstName,
    lastName: store.state.lastName,
    fullName: fullName.state,
  }))

  useEffect(() => {
    return sdec.on('store-devtools:state', (e) => setState(e.payload))
  }, [])

  return (
    <div className="grid grid-cols-[1fr_10fr] gap-4 p-4">
      <div className="text-sm font-bold whitespace-nowrap text-gray-500">First Name</div>
      <div className="text-sm">{state.firstName}</div>
      <div className="text-sm font-bold whitespace-nowrap text-gray-500">Last Name</div>
      <div className="text-sm">{state.lastName}</div>
      <div className="text-sm font-bold whitespace-nowrap text-gray-500">Full Name</div>
      <div className="text-sm">{state.fullName}</div>
    </div>
  )
}

export default {
  name: 'TanStack Store',
  render: <DevtoolPanel />,
}
