import { FileIcon, FileTextIcon, GlobeIcon } from 'lucide-react'
import { useFormContext } from 'react-hook-form'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { FileDropzone } from '#/components/ui/form/file-dropzone'
import { TextField } from '#/components/ui/form/text-input'
import { Textarea } from '#/components/ui/form/textarea'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'
import { Typography } from '#/components/ui/typography'
import { cn } from '#/lib/utils'
import type { DataSource, DocumentProcessingState } from '#/routes/_apps/knowledge/new'

const SOURCE_TABS = [
  {
    kind: 'files' as const,
    label: 'File upload',
    icon: FileIcon,
    description: 'Upload files from your computer.',
    comingSoon: false,
  },
  {
    kind: 'text' as const,
    label: 'Paste text',
    icon: FileTextIcon,
    description: 'Paste text from your clipboard.',
    comingSoon: false,
  },
  // {
  //   kind: 'url' as const,
  //   label: 'Web URL',
  //   icon: GlobeIcon,
  //   description: 'Scrape web pages from a URL or sitemap.',
  //   comingSoon: true,
  // },
]

const ACCEPTED_TYPES = '.pdf,.docx,.doc,.md,.txt,.html,.htm,.csv,.json'

export default function StepDataSource() {
  const form = useFormContext<DocumentProcessingState>()
  const value = form.watch()
  const activeKind = value.dataSource.kind

  function switchKind(kind: DataSource['kind']) {
    if (kind === 'files') {
      form.setValue('dataSource', { kind: 'files', files: [] }, { shouldDirty: true })
      return
    }
    if (kind === 'text') {
      form.setValue('dataSource', { kind: 'text', title: '', content: '' }, { shouldDirty: true })
      return
    }
    form.setValue('dataSource', { kind: 'url', url: '', crawlDepth: 1 }, { shouldDirty: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Data Source</CardTitle>
          <CardDescription>
            Select the data source for your knowledge base. You can upload files, paste text, or
            scrape web pages.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-2">
              {SOURCE_TABS.map(({ kind, label, icon: Icon, comingSoon, description }) => (
                <Button
                  key={kind}
                  variant="ghost"
                  color="secondary"
                  size="lg"
                  disabled={comingSoon}
                  onClick={() => !comingSoon && switchKind(kind)}
                  className={cn(
                    'flex h-fit flex-col items-start gap-1 border border-(--border) p-4',
                    activeKind === kind && !comingSoon ? 'border-primary' : '',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Typography variant="body1">{label}</Typography>
                    {comingSoon && (
                      <Badge variant="outline" className="text-[10px]">
                        Soon
                      </Badge>
                    )}
                  </div>
                  <Typography className="mb-8" variant="caption">
                    {description}
                  </Typography>

                  <Icon className="mt-auto size-8 text-(--sea-ink-soft)" />
                </Button>
              ))}
            </div>

            {activeKind === 'files' && (
              <FileDropzone
                label="Documents"
                description="PDF, DOCX, MD, TXT, HTML, CSV, JSON"
                accept={ACCEPTED_TYPES}
                multiple
                value={value.dataSource.files.map((item) => item.file)}
                onChange={(files) => {
                  const previous = value.dataSource.kind === 'files' ? value.dataSource.files : []
                  const nextFiles = files.map((file) => {
                    const existing = previous.find(
                      (item) =>
                        item.file.name === file.name &&
                        item.file.size === file.size &&
                        item.file.lastModified === file.lastModified,
                    )
                    return existing ?? { file }
                  })

                  form.setValue(
                    'dataSource',
                    { kind: 'files', files: nextFiles },
                    { shouldDirty: true },
                  )
                }}
              />
            )}

            {activeKind === 'text' && (
              <div className="flex flex-col gap-4">
                <TextField
                  label="Document title"
                  placeholder="e.g. Company FAQ"
                  value={value.dataSource.title}
                  onChange={(e) =>
                    form.setValue(
                      'dataSource',
                      {
                        ...(value.dataSource as Extract<DataSource, { kind: 'text' }>),
                        title: e.target.value,
                      },
                      { shouldDirty: true },
                    )
                  }
                />
                <Textarea
                  label="Content"
                  placeholder="Paste your text here…"
                  rows={12}
                  value={value.dataSource.content}
                  onChange={(e) =>
                    form.setValue(
                      'dataSource',
                      {
                        ...(value.dataSource as Extract<DataSource, { kind: 'text' }>),
                        content: e.target.value,
                      },
                      { shouldDirty: true },
                    )
                  }
                />
                <div className="text-xs text-(--sea-ink-soft)">
                  {value.dataSource.content.length.toLocaleString()} characters
                </div>
              </div>
            )}

            {activeKind === 'url' && (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <GlobeIcon className="size-8 text-(--sea-ink-soft)" />
                <div className="text-sm font-medium">Web URL ingestion coming soon</div>
                <div className="text-xs text-(--sea-ink-soft)">
                  Crawl and index web pages directly from a URL or sitemap.
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
