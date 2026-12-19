import { UserIcon } from 'lucide-react'

import type { VariableOption } from './types'

const VARIABLE_TOKEN_PATTERN = /@\{([^}]+)\}/gi

export { VARIABLE_TOKEN_PATTERN }

export const GLOBAL_VARIABLES: Array<VariableOption> = [
  {
    id: 'user_name',
    name: 'user.name',
    source: 'global',
    type: 'string',
    description: 'Current signed-in user name.',
    icon: UserIcon,
  },
]
