import { useMemo, useState } from 'react'

import { CheckIcon, SearchIcon, SmileIcon, Trash2Icon, XIcon } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/form/input'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/layout/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '#/components/ui/tooltip'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'

export type PresetCategory = 'ai' | 'automation' | 'data' | 'comm' | 'tools' | 'symbols'

export type PresetEmoji = {
  emoji: string
  name: string
  category: PresetCategory
  keywords: Array<string>
}

export const PRESET_CATEGORIES: Array<{ id: PresetCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI & Tech' },
  { id: 'automation', label: 'Automation' },
  { id: 'data', label: 'Data & Docs' },
  { id: 'comm', label: 'Communication' },
  { id: 'tools', label: 'Tools' },
  { id: 'symbols', label: 'Symbols' },
]

export const EMOJI_DATABASE: Array<PresetEmoji> = [
  // AI & Tech
  {
    emoji: '🤖',
    name: 'Robot Agent',
    category: 'ai',
    keywords: ['bot', 'ai', 'agent', 'automation', 'llm', 'machine'],
  },
  {
    emoji: '🧠',
    name: 'Brain Reasoning',
    category: 'ai',
    keywords: ['ai', 'mind', 'intellect', 'neural', 'smart', 'thinking'],
  },
  {
    emoji: '⚡',
    name: 'Lightning Trigger',
    category: 'ai',
    keywords: ['fast', 'speed', 'trigger', 'event', 'instant', 'power'],
  },
  {
    emoji: '✨',
    name: 'Sparkles Magic',
    category: 'ai',
    keywords: ['generate', 'magic', 'ai', 'clean', 'enhance', 'stars'],
  },
  {
    emoji: '🔮',
    name: 'Crystal Ball',
    category: 'ai',
    keywords: ['predict', 'future', 'insight', 'oracle', 'vision'],
  },
  {
    emoji: '💡',
    name: 'Idea Bulb',
    category: 'ai',
    keywords: ['insight', 'light', 'concept', 'prompt', 'creativity'],
  },
  {
    emoji: '🧬',
    name: 'DNA Genetics',
    category: 'ai',
    keywords: ['evolution', 'algorithm', 'biology', 'mutation', 'core'],
  },
  {
    emoji: '👁️',
    name: 'Vision OCR',
    category: 'ai',
    keywords: ['vision', 'see', 'ocr', 'image', 'recognition', 'camera'],
  },
  {
    emoji: '💻',
    name: 'Computer Code',
    category: 'ai',
    keywords: ['code', 'developer', 'pc', 'laptop', 'program', 'terminal'],
  },
  {
    emoji: '🖥️',
    name: 'Desktop Monitor',
    category: 'ai',
    keywords: ['screen', 'server', 'display', 'workstation'],
  },
  {
    emoji: '📡',
    name: 'Satellite Dish',
    category: 'ai',
    keywords: ['remote', 'signal', 'transmission', 'broadcast', 'wireless'],
  },
  {
    emoji: '🔋',
    name: 'Battery Energy',
    category: 'ai',
    keywords: ['power', 'energy', 'charge', 'capacity'],
  },

  // Automation
  {
    emoji: '🔄',
    name: 'Loop Sync',
    category: 'automation',
    keywords: ['loop', 'cycle', 'refresh', 'repeat', 'sync', 'workflow'],
  },
  {
    emoji: '⚙️',
    name: 'Gear Settings',
    category: 'automation',
    keywords: ['process', 'cog', 'configure', 'engine', 'machine'],
  },
  {
    emoji: '🚀',
    name: 'Rocket Launch',
    category: 'automation',
    keywords: ['deploy', 'launch', 'fast', 'startup', 'publish'],
  },
  {
    emoji: '🔀',
    name: 'Shuffle Branch',
    category: 'automation',
    keywords: ['branch', 'condition', 'decision', 'router', 'switch'],
  },
  {
    emoji: '🔗',
    name: 'Link Connection',
    category: 'automation',
    keywords: ['connect', 'url', 'chain', 'join', 'integration'],
  },
  {
    emoji: '⏱️',
    name: 'Stopwatch Delay',
    category: 'automation',
    keywords: ['timer', 'delay', 'wait', 'schedule', 'cron'],
  },
  {
    emoji: '🎯',
    name: 'Target Goal',
    category: 'automation',
    keywords: ['accuracy', 'bullseye', 'objective', 'focus'],
  },
  {
    emoji: '📦',
    name: 'Package Payload',
    category: 'automation',
    keywords: ['box', 'cargo', 'payload', 'bundle', 'shipment'],
  },
  {
    emoji: '🪝',
    name: 'Webhook',
    category: 'automation',
    keywords: ['hook', 'webhook', 'http', 'listener', 'event'],
  },
  {
    emoji: '🪄',
    name: 'Magic Wand',
    category: 'automation',
    keywords: ['transform', 'convert', 'format', 'wizard'],
  },
  {
    emoji: '🚦',
    name: 'Traffic Light Gate',
    category: 'automation',
    keywords: ['gate', 'check', 'status', 'approval', 'control'],
  },
  {
    emoji: '📌',
    name: 'Pin Note',
    category: 'automation',
    keywords: ['pin', 'mark', 'stick', 'anchor'],
  },

  // Data & Docs
  {
    emoji: '📊',
    name: 'Bar Chart',
    category: 'data',
    keywords: ['analytics', 'statistics', 'graph', 'metrics', 'report'],
  },
  {
    emoji: '📈',
    name: 'Trending Up',
    category: 'data',
    keywords: ['growth', 'profit', 'increase', 'chart', 'success'],
  },
  {
    emoji: '📉',
    name: 'Trending Down',
    category: 'data',
    keywords: ['decrease', 'decline', 'loss', 'down'],
  },
  {
    emoji: '🗄️',
    name: 'File Cabinet DB',
    category: 'data',
    keywords: ['database', 'storage', 'sql', 'records', 'archive'],
  },
  {
    emoji: '🗂️',
    name: 'Card Index',
    category: 'data',
    keywords: ['vector', 'embeddings', 'catalog', 'directory', 'index'],
  },
  {
    emoji: '📋',
    name: 'Clipboard Form',
    category: 'data',
    keywords: ['clipboard', 'survey', 'form', 'checklist', 'task'],
  },
  {
    emoji: '📄',
    name: 'Page Document',
    category: 'data',
    keywords: ['file', 'doc', 'pdf', 'paper', 'text'],
  },
  {
    emoji: '📑',
    name: 'Bookmark Tabs',
    category: 'data',
    keywords: ['chunks', 'extract', 'split', 'sections', 'tabs'],
  },
  {
    emoji: '🔍',
    name: 'Search Query',
    category: 'data',
    keywords: ['find', 'search', 'query', 'lookup', 'inspect'],
  },
  {
    emoji: '🏷️',
    name: 'Price Tag',
    category: 'data',
    keywords: ['label', 'metadata', 'tag', 'classify', 'category'],
  },
  {
    emoji: '🔢',
    name: 'Numbers Input',
    category: 'data',
    keywords: ['math', 'calculate', 'count', 'digits', 'sum'],
  },
  {
    emoji: '📚',
    name: 'Book Knowledge',
    category: 'data',
    keywords: ['knowledge', 'corpus', 'docs', 'manual', 'library'],
  },

  // Communication & Web
  {
    emoji: '💬',
    name: 'Speech Bubble',
    category: 'comm',
    keywords: ['chat', 'conversation', 'talk', 'message', 'prompt'],
  },
  {
    emoji: '✉️',
    name: 'Envelope Email',
    category: 'comm',
    keywords: ['email', 'mail', 'send', 'letter', 'smtp'],
  },
  {
    emoji: '📢',
    name: 'Megaphone Alert',
    category: 'comm',
    keywords: ['broadcast', 'announce', 'notify', 'shout', 'campaign'],
  },
  {
    emoji: '🌐',
    name: 'Globe Network',
    category: 'comm',
    keywords: ['web', 'internet', 'api', 'http', 'rest', 'world'],
  },
  {
    emoji: '👥',
    name: 'Users Team',
    category: 'comm',
    keywords: ['people', 'team', 'collaboration', 'group', 'account'],
  },
  {
    emoji: '🔔',
    name: 'Bell Notification',
    category: 'comm',
    keywords: ['alert', 'alarm', 'notify', 'ring', 'push'],
  },
  {
    emoji: '📞',
    name: 'Phone Call',
    category: 'comm',
    keywords: ['voice', 'telephone', 'call', 'audio', 'support'],
  },
  {
    emoji: '📮',
    name: 'Postbox Mail',
    category: 'comm',
    keywords: ['inbox', 'mailbox', 'delivery', 'receive'],
  },
  {
    emoji: '📝',
    name: 'Memo Pencil',
    category: 'comm',
    keywords: ['write', 'edit', 'note', 'draft', 'compose'],
  },
  {
    emoji: '🤝',
    name: 'Handshake Deal',
    category: 'comm',
    keywords: ['agreement', 'partner', 'deal', 'integrate'],
  },
  {
    emoji: '📣',
    name: 'Cheering Megaphone',
    category: 'comm',
    keywords: ['shout', 'marketing', 'promo', 'news'],
  },
  {
    emoji: '📱',
    name: 'Mobile Phone',
    category: 'comm',
    keywords: ['app', 'smartphone', 'device', 'sms'],
  },

  // Tools & Security
  {
    emoji: '🛠️',
    name: 'Hammer & Wrench',
    category: 'tools',
    keywords: ['tools', 'utility', 'repair', 'build', 'dev'],
  },
  {
    emoji: '🔧',
    name: 'Wrench Tool',
    category: 'tools',
    keywords: ['wrench', 'fix', 'adjust', 'tuning', 'setup'],
  },
  {
    emoji: '🔒',
    name: 'Padlock Secure',
    category: 'tools',
    keywords: ['lock', 'security', 'protect', 'private', 'auth'],
  },
  {
    emoji: '🔑',
    name: 'Key Access',
    category: 'tools',
    keywords: ['key', 'token', 'secret', 'apikey', 'credential'],
  },
  {
    emoji: '🛡️',
    name: 'Shield Defense',
    category: 'tools',
    keywords: ['guard', 'firewall', 'safety', 'protect'],
  },
  {
    emoji: '🧰',
    name: 'Toolbox Kit',
    category: 'tools',
    keywords: ['sdk', 'suite', 'bundle', 'kit', 'tools'],
  },
  {
    emoji: '📁',
    name: 'Folder Storage',
    category: 'tools',
    keywords: ['directory', 'files', 'folder', 'organize', 'bucket'],
  },
  {
    emoji: '🔌',
    name: 'Electric Plug',
    category: 'tools',
    keywords: ['plugin', 'connector', 'socket', 'integration'],
  },
  {
    emoji: '🧲',
    name: 'Magnet Attract',
    category: 'tools',
    keywords: ['magnet', 'pull', 'extract', 'collector'],
  },
  {
    emoji: '🧪',
    name: 'Test Tube Lab',
    category: 'tools',
    keywords: ['experiment', 'test', 'sandbox', 'qa', 'trial'],
  },
  {
    emoji: '⏳',
    name: 'Hourglass Pending',
    category: 'tools',
    keywords: ['wait', 'pending', 'timeout', 'loading'],
  },
  {
    emoji: '⚠️',
    name: 'Warning Alert',
    category: 'tools',
    keywords: ['caution', 'danger', 'alert', 'error', 'bug'],
  },

  // Badges & Symbols
  {
    emoji: '⭐',
    name: 'Gold Star',
    category: 'symbols',
    keywords: ['star', 'favorite', 'featured', 'rating', 'best'],
  },
  {
    emoji: '💎',
    name: 'Gem Diamond',
    category: 'symbols',
    keywords: ['premium', 'valuable', 'jewel', 'crystal'],
  },
  {
    emoji: '🔥',
    name: 'Fire Flame',
    category: 'symbols',
    keywords: ['hot', 'popular', 'fast', 'trending', 'burn'],
  },
  {
    emoji: '🌊',
    name: 'Water Wave',
    category: 'symbols',
    keywords: ['tide', 'pool', 'flow', 'stream', 'ocean'],
  },
  {
    emoji: '☀️',
    name: 'Sun Bright',
    category: 'symbols',
    keywords: ['day', 'warm', 'clear', 'light'],
  },
  {
    emoji: '🏆',
    name: 'Trophy Winner',
    category: 'symbols',
    keywords: ['win', 'award', 'first', 'champion'],
  },
  {
    emoji: '🎨',
    name: 'Artist Palette',
    category: 'symbols',
    keywords: ['design', 'ui', 'theme', 'color', 'art'],
  },
  {
    emoji: '🧩',
    name: 'Puzzle Piece',
    category: 'symbols',
    keywords: ['component', 'addon', 'extension', 'match'],
  },
]

export const QUICK_PRESETS = [
  { emoji: '🤖', label: 'AI Agent' },
  { emoji: '⚡', label: 'Fast Trigger' },
  { emoji: '🔄', label: 'Workflow Loop' },
  { emoji: '🧠', label: 'Reasoning & LLM' },
  { emoji: '📊', label: 'Analytics' },
  { emoji: '🌐', label: 'API & Web' },
  { emoji: '🛠️', label: 'Tools' },
  { emoji: '🚀', label: 'Deploy & Launch' },
  { emoji: '💬', label: 'Chat Assistant' },
  { emoji: '📁', label: 'Files & Storage' },
]

export type PresetEmojiPickerProps = {
  value?: string
  onChange: (emoji: string) => void
  className?: string
  quickPresetCount?: number
  size?: 'sm' | 'md'
}

export default function PresetEmojiPicker({
  value,
  onChange,
  className,
  quickPresetCount = 8,
  size = 'md',
}: PresetEmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<PresetCategory | 'all'>('all')
  const [customInput, setCustomInput] = useState('')

  const visibleQuickPresets = useMemo(
    () => QUICK_PRESETS.slice(0, quickPresetCount),
    [quickPresetCount],
  )

  const filteredEmojis = useMemo(() => {
    const trimmed = search.trim().toLowerCase()
    if (!trimmed) {
      if (activeCategory === 'all') return EMOJI_DATABASE
      return EMOJI_DATABASE.filter((item) => item.category === activeCategory)
    }

    return EMOJI_DATABASE.filter((item) => {
      const matchName = item.name.toLowerCase().includes(trimmed)
      const matchKeyword = item.keywords.some((k) => k.toLowerCase().includes(trimmed))
      const matchEmoji = item.emoji.includes(trimmed)
      return matchName || matchKeyword || matchEmoji
    })
  }, [search, activeCategory])

  const handleSelectEmoji = (emoji: string) => {
    onChange(emoji)
    setIsOpen(false)
  }

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = customInput.trim()
    if (trimmed) {
      onChange(trimmed)
      setCustomInput('')
      setIsOpen(false)
    }
  }

  const buttonSizeClass = size === 'sm' ? 'size-6 text-xs' : 'size-7 text-sm'

  return (
    <TooltipProvider delayDuration={150}>
      <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
        {/* Quick Presets Strip */}
        <div className="flex flex-wrap items-center gap-1">
          {visibleQuickPresets.map(({ emoji, label }) => {
            const isSelected = value === emoji
            return (
              <Tooltip key={emoji}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={label}
                    className={cn(
                      'border-border grid place-items-center rounded-none border transition-all duration-150',
                      buttonSizeClass,
                      isSelected
                        ? 'border-primary bg-primary/15 text-primary ring-primary font-medium shadow-xs ring-1'
                        : 'bg-background hover:bg-accent hover:border-foreground/30 text-foreground hover:scale-105 active:scale-95',
                    )}
                    onClick={() => onChange(emoji)}
                  >
                    <span>{emoji}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="px-2 py-1 text-[11px]">
                  {label} {isSelected ? '(Active)' : ''}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </div>

        {/* More / Custom Popover */}
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-7 gap-1.5 rounded-none border-dashed px-2 text-xs font-normal',
                isOpen && 'border-primary bg-accent',
              )}
            >
              <SmileIcon className="text-muted-foreground size-3.5" />
              <span>More</span>
            </Button>
          </PopoverTrigger>

          <PopoverContent
            align="start"
            sideOffset={6}
            className="border-border bg-paper z-50 flex w-80 flex-col rounded-none border p-0 shadow-xl"
          >
            {/* Popover Header & Search */}
            <div className="border-border bg-muted/20 flex flex-col gap-2 border-b p-2.5">
              <div className="flex items-center justify-between">
                <Typography variant="caption" className="text-foreground text-xs font-medium">
                  Choose Emoticon
                </Typography>
                {value && (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive flex items-center gap-1 text-[11px] transition-colors"
                    onClick={() => {
                      onChange('')
                      setIsOpen(false)
                    }}
                  >
                    <Trash2Icon className="size-3" />
                    Clear
                  </button>
                )}
              </div>

              {/* Search input */}
              <div className="relative flex items-center">
                <SearchIcon className="text-muted-foreground pointer-events-none absolute left-2 size-3.5" />
                <Input
                  type="text"
                  placeholder="Search icons (e.g. database, robot)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-background h-7.5 rounded-none pr-7 pl-7 text-xs"
                  autoFocus
                />
                {search && (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground absolute right-2 grid size-3.5 place-items-center"
                    onClick={() => setSearch('')}
                  >
                    <XIcon className="size-3" />
                  </button>
                )}
              </div>

              {/* Category Filter Chips (when not searching) */}
              {!search && (
                <div className="scrollbar-none flex items-center gap-1 overflow-x-auto pb-0.5">
                  {PRESET_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={cn(
                        'rounded-none border px-1.5 py-0.5 text-[11px] whitespace-nowrap transition-colors',
                        activeCategory === cat.id
                          ? 'border-primary bg-primary/10 text-primary font-medium'
                          : 'text-muted-foreground hover:text-foreground hover:bg-accent/60 border-transparent',
                      )}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Emoji Grid */}
            <div className="max-h-56 overflow-y-auto p-2.5">
              {filteredEmojis.length > 0 ? (
                <div className="grid grid-cols-7 gap-1">
                  {filteredEmojis.map(({ emoji, name }) => {
                    const isSelected = value === emoji
                    return (
                      <Tooltip key={emoji}>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className={cn(
                              'grid size-8 place-items-center rounded-none border text-base transition-transform duration-100',
                              isSelected
                                ? 'border-primary bg-primary/20 ring-primary font-medium ring-1'
                                : 'hover:border-border hover:bg-accent border-transparent hover:scale-110 active:scale-95',
                            )}
                            onClick={() => handleSelectEmoji(emoji)}
                          >
                            <span>{emoji}</span>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="px-1.5 py-1 text-[11px]">
                          {name}
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Typography variant="caption" className="text-muted-foreground text-xs">
                    No presets found matching &ldquo;{search}&rdquo;
                  </Typography>
                  {search.trim().length <= 4 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2 h-7 rounded-none text-xs"
                      onClick={() => handleSelectEmoji(search.trim())}
                    >
                      Use &ldquo;{search.trim()}&rdquo; as icon
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Custom Emoji / Text Input Bar */}
            <form
              onSubmit={handleApplyCustom}
              className="border-border bg-muted/10 flex items-center gap-1.5 border-t p-2"
            >
              <Input
                type="text"
                placeholder="Or paste any custom emoji..."
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                maxLength={4}
                className="bg-background h-7 flex-1 rounded-none text-xs"
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                className="h-7 rounded-none px-2.5 text-xs"
                disabled={!customInput.trim()}
              >
                <CheckIcon className="mr-1 size-3" />
                Apply
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>
    </TooltipProvider>
  )
}
