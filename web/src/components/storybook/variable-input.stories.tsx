import type { ComponentProps } from 'react'
import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { DatabaseZapIcon, GlobeIcon, UserIcon } from 'lucide-react'
import { fn } from 'storybook/test'

import type { VariableOption } from '#/components/ui/form/variable-input'
import { VariableInput } from '#/components/ui/form/variable-input'

const VARIABLES: Array<VariableOption> = [
  {
    id: 'user_name',
    name: 'user.name',
    source: 'global',
    type: 'string',
    description: 'Current signed-in user name.',
    icon: UserIcon,
  },
  {
    id: 'workspace_region',
    name: 'workspace.region',
    source: 'global',
    type: 'string',
    description: 'Workspace deployment region.',
    icon: GlobeIcon,
  },
  {
    id: 'lead_score',
    name: 'lead.score',
    source: 'upstream',
    nodeName: 'Lead Enrichment',
    type: 'number',
    description: 'Scored from the enrichment processor output.',
    icon: DatabaseZapIcon,
  },
]

const meta = {
  title: 'Form/VariableInput',
  component: VariableInput,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof VariableInput>

export default meta
type Story = StoryObj<typeof meta>

function Controlled({
  initialValue = '',
  ...props
}: Omit<ComponentProps<typeof VariableInput>, 'value' | 'onChange'> & {
  initialValue?: string
}) {
  const [value, setValue] = useState(initialValue)

  return (
    <div className="w-xl">
      <VariableInput {...props} value={value} onChange={setValue} />
      <div className="bg-muted/30 mt-4 rounded-none border border-(--border) p-3">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Serialized value
        </p>
        <code className="text-foreground mt-2 block font-mono text-xs break-all whitespace-pre-wrap">
          {value || '""'}
        </code>
      </div>
    </div>
  )
}

export const Default: Story = {
  args: {
    label: 'Prompt',
    description: 'Use @ to insert a variable badge inline.',
    variables: VARIABLES,
    placeholder: 'Draft a response using variables...',
    value: '',
    onChange: fn(),
  },
  render: () => (
    <Controlled
      label="Prompt"
      description="Use @ to insert a variable badge inline."
      variables={VARIABLES}
      placeholder="Draft a response using variables..."
      initialValue=""
    />
  ),
}

export const WithInitialTokens: Story = {
  args: {
    label: 'Webhook template',
    variables: VARIABLES,
    placeholder: 'Compose a payload...',
    value: 'Region: @{workspace_region}',
    onChange: fn(),
  },
  render: ({ value, placeholder, variables, label }) => (
    <Controlled
      label={label}
      variables={variables}
      placeholder={placeholder}
      initialValue={value}
    />
  ),
}
