import { useRef, useState } from 'react'

import { Trash2Icon, UploadIcon, WorkflowIcon } from 'lucide-react'

import PresetEmojiPicker from '#/components/preset-emoji-picker'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import { Textarea } from '#/components/ui/form/textarea'
import {
  Dialog,
  DialogAction,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/layout/dialog'
import { Spinner } from '#/components/ui/spinner'
import { Typography } from '#/components/ui/typography'
import { toast } from '#/lib/toast'
import type { AppDto } from '#/lib/types/app.type'
import uploadFile from '#/lib/utils/uploadFile'
import useUpdateApp from '#/services/apps/useUpdateApp'

type WorkflowMetadataDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  app: AppDto
}

export default function WorkflowMetadataDialog({
  open,
  onOpenChange,
  app,
}: WorkflowMetadataDialogProps) {
  const [name, setName] = useState(app.name)
  const [description, setDescription] = useState(app.description ?? '')
  const [icon, setIcon] = useState(app.icon ?? '')
  const [isUploading, setIsUploading] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const updateApp = useUpdateApp({
    onSuccess: () => {
      toast({
        variant: 'success',
        title: 'Metadata updated',
        description: 'Workflow title, image, and description were saved.',
      })
      onOpenChange(false)
    },
    onError: (err: any) => {
      toast({
        variant: 'destructive',
        title: 'Failed to update',
        description: err?.message ?? 'Could not save workflow metadata.',
      })
    },
  })

  // Check if icon is an image URL (http, data: or /api/) vs an emoji/short text
  const isImageUrl =
    icon.startsWith('http://') ||
    icon.startsWith('https://') ||
    icon.startsWith('data:') ||
    icon.startsWith('/')

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const uploaded = await uploadFile(file)
      setIcon(`/api/uploads/files/${uploaded.uuid}`)
      toast({
        variant: 'info',
        title: 'Image uploaded',
        description: `${file.name} uploaded successfully.`,
      })
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: err?.message ?? 'Could not upload image.',
      })
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedName = name.trim()
    if (!trimmedName) {
      setNameError('Workflow title cannot be empty')
      return
    }
    setNameError(null)

    await updateApp.mutateAsync({
      appId: app.uuid,
      name: trimmedName,
      description: description.trim() || null,
      icon: icon.trim() || null,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Workflow Metadata</DialogTitle>
          <DialogDescription>
            Manage the title, icon/image, and description for this workflow.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="flex flex-col gap-5">
          {/* Icon & Image Section */}
          <div className="flex flex-col gap-2">
            <Label>Workflow Image & Icon</Label>

            <div className="flex items-start gap-4">
              {/* Preview Avatar */}
              <Avatar className="border-border bg-muted size-16 shrink-0 rounded-none border">
                {icon && isImageUrl ? (
                  <AvatarImage src={icon} alt={name} className="object-cover" />
                ) : null}
                <AvatarFallback className="bg-muted rounded-none text-2xl font-normal">
                  {icon && !isImageUrl ? (
                    icon
                  ) : (
                    <WorkflowIcon className="text-muted-foreground size-7" />
                  )}
                </AvatarFallback>
              </Avatar>

              {/* Actions */}
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 rounded-none text-xs"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {isUploading ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <UploadIcon className="size-3.5" />
                    )}
                    Upload Image
                  </Button>

                  {icon ? (
                    <Button
                      type="button"
                      variant="ghost"
                      color="destructive"
                      size="sm"
                      className="h-8 gap-1.5 rounded-none text-xs"
                      onClick={() => setIcon('')}
                    >
                      <Trash2Icon className="size-3.5" />
                      Remove
                    </Button>
                  ) : null}
                </div>

                {/* Preset Emojis */}
                <div className="flex flex-col gap-1.5 pt-0.5">
                  <Typography variant="caption" className="text-muted-foreground text-xs">
                    Presets & Icons:
                  </Typography>
                  <PresetEmojiPicker value={icon} onChange={setIcon} />
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Title */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="workflow-title">
              Workflow Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="workflow-title"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (nameError) setNameError(null)
              }}
              placeholder="e.g. Document Processing Pipeline"
              className="rounded-none"
              aria-invalid={Boolean(nameError)}
            />
            {nameError && (
              <Typography variant="caption" className="text-destructive text-xs">
                {nameError}
              </Typography>
            )}
          </div>

          {/* Workflow Description */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="workflow-description">Description</Label>
            <Textarea
              id="workflow-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this workflow accomplishes..."
              rows={3}
              className="rounded-none"
            />
          </div>

          {/* Dialog Action Buttons */}
          <DialogAction>
            <DialogClose asChild>
              <Button type="button" variant="ghost" className="rounded-none">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              color="primary"
              className="rounded-none"
              disabled={updateApp.isPending || isUploading}
            >
              {updateApp.isPending ? <Spinner className="size-4" /> : 'Save Changes'}
            </Button>
          </DialogAction>
        </form>
      </DialogContent>
    </Dialog>
  )
}
