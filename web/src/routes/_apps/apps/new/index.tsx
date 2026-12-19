import { useRef, useState } from 'react'

import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { zodResolver } from '@hookform/resolvers/zod'
import { UploadIcon, WorkflowIcon } from 'lucide-react'
import { useForm } from 'react-hook-form'

import PresetEmojiPicker from '#/components/preset-emoji-picker'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { TextField } from '#/components/ui/form/text-input'
import { Textarea } from '#/components/ui/form/textarea'
import { Typography } from '#/components/ui/typography'
import useCreateApp from '#/services/apps/useCreateApp'
import useUploadFile from '#/services/uploads/useUploadFile'

import type { AppCreateFormType } from './-utils/app-create.schema'
import { appCreateSchema } from './-utils/app-create.schema'

export const Route = createFileRoute('/_apps/apps/new/')({
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()

  const { mutate, isPending } = useCreateApp({
    onSuccess: async (app) => {
      await navigate({
        to: '/apps/$apps_uuid/workflow',
        params: { apps_uuid: app.uuid },
      })
    },
  })

  const [icon, setIcon] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { mutateAsync: uploadFileMutation, isPending: isUploading } = useUploadFile()

  const { control, handleSubmit } = useForm<AppCreateFormType>({
    defaultValues: {
      name: '',
      description: '',
      icon: '',
    } satisfies AppCreateFormType,
    resolver: zodResolver(appCreateSchema),
  })

  const onSubmit = (values: AppCreateFormType) => {
    mutate({
      name: values.name,
      description: values.description || undefined,
      icon: icon.trim() || undefined,
    })
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const uploaded = await uploadFileMutation(file)
      setIcon(`/api/uploads/files/${uploaded.uuid}`)
    } catch {
      // Toast notification is handled by useUploadFile
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const isImageUrl =
    icon.startsWith('http://') ||
    icon.startsWith('https://') ||
    icon.startsWith('data:') ||
    icon.startsWith('/')

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6">
      <div>
        <Typography variant="h6">Create App</Typography>
        <Typography variant="caption">
          Workflow apps orchestrate nodes and automations. Chatflow support is coming later.
        </Typography>
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-2">
          <Typography variant="caption" className="text-muted-foreground">
            App type
          </Typography>
          <Badge variant="secondary" className="w-fit capitalize">
            Workflow
          </Badge>
        </div>

        {/* Workflow Icon / Image */}
        <div className="flex flex-col gap-2">
          <Typography variant="caption" className="text-muted-foreground">
            Workflow Image & Icon (optional)
          </Typography>
          <div className="flex items-center gap-3">
            <Avatar className="border-border bg-muted size-12 shrink-0 rounded-none border">
              {icon && isImageUrl ? (
                <AvatarImage src={icon} alt="App icon" className="object-cover" />
              ) : null}
              <AvatarFallback className="bg-muted rounded-none text-xl font-normal">
                {icon && !isImageUrl ? (
                  icon
                ) : (
                  <WorkflowIcon className="text-muted-foreground size-5" />
                )}
              </AvatarFallback>
            </Avatar>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1.5 rounded-none text-xs"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadIcon className="size-3" />
                  {isUploading ? 'Uploading…' : 'Upload Image'}
                </Button>
                {icon ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive h-7 rounded-none text-xs"
                    onClick={() => setIcon('')}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>

              <PresetEmojiPicker value={icon} onChange={setIcon} />
            </div>
          </div>
        </div>

        <TextField control={control} name="name" label="Name" />

        <Textarea control={control} name="description" label="Description (optional)" rows={3} />

        <div className="flex gap-2">
          <Button type="submit" variant="secondary" className="rounded-none" disabled={isPending}>
            {isPending ? 'Creating…' : 'Create App'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="rounded-none"
            onClick={() => void navigate({ to: '/apps', search: { category: 'all' } })}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
