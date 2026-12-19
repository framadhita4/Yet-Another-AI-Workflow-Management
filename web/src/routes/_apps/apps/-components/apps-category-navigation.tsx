import { BotIcon, CheckIcon, GridIcon, MessageCircleIcon, WorkflowIcon } from 'lucide-react'

import { Tabs, TabsList, TabsTrigger } from '#/components/ui/tabs'

import { Route } from '..'

const CATEGORIES = [
  {
    value: 'all',
    label: 'All',
    icon: <GridIcon className="size-3" />,
  },
  {
    value: 'workflow',
    label: 'Workflow',
    icon: <WorkflowIcon className="size-3" />,
  },
  {
    value: 'chatflow',
    label: 'Chatflow',
    icon: <MessageCircleIcon className="size-3" />,
  },
  {
    value: 'chatbot',
    label: 'Chatbot',
    icon: <MessageCircleIcon className="size-3" />,
  },
  {
    value: 'agent',
    label: 'Agent',
    icon: <BotIcon className="size-3" />,
  },
  {
    value: 'completion',
    label: 'Completion',
    icon: <CheckIcon className="size-3" />,
  },
]

const AppsCategoryNavigation = () => {
  const navigate = Route.useNavigate()
  const { category } = Route.useSearch()

  const categoryValue = category ?? 'all'

  function onCategoryChange(value: string) {
    void navigate({
      search: { category: value === 'all' ? undefined : value },
      replace: true,
    })
  }

  return (
    <Tabs value={categoryValue} onValueChange={onCategoryChange}>
      <TabsList className="border-none">
        {CATEGORIES.map((ctg) => (
          <TabsTrigger
            key={ctg.value}
            value={ctg.value}
            slotProps={{ button: { startIcon: ctg.icon } }}
          >
            {ctg.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

export default AppsCategoryNavigation
