import { useState } from 'react'

import {
  ClipboardCopyIcon,
  Maximize2Icon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import { Controller, useFieldArray, useWatch } from 'react-hook-form'

import { Button } from '#/components/ui/button'
import type { CodeEditorLanguage } from '#/components/ui/form/code-editor'
import { CodeEditor } from '#/components/ui/form/code-editor'
import { Input } from '#/components/ui/form/input'
import { Label } from '#/components/ui/form/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/form/select'
import { Switch } from '#/components/ui/form/switch'
import { TextField } from '#/components/ui/form/text-input'
import { Textarea } from '#/components/ui/form/textarea'
import type { VariableOption } from '#/components/ui/form/variable-input'
import { VariableBadge } from '#/components/ui/form/variable-input'
import { VariablePicker } from '#/components/ui/form/variable-input/variable-picker'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '#/components/ui/layout/dialog'
import type { CodeExecutorNodeData, CodeVariableType } from '#/lib/workflow/types/nodes/processor'

import { useNodeForm } from '../../-hooks/use-node-form'
import type { NodeConfigFormProps } from '../../types'

const VAR_REF_UNSET = '__var_unset__' as const

const OUTPUT_TYPES: ReadonlyArray<{ value: CodeVariableType; label: string }> = [
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'array_number', label: 'Array[number]' },
  { value: 'array_string', label: 'Array[string]' },
  { value: 'array_boolean', label: 'Array[boolean]' },
  { value: 'array_object', label: 'Array[object]' },
  { value: 'object', label: 'Object' },
]

const ERROR_HANDLING: ReadonlyArray<{
  value: CodeExecutorNodeData['parameters']['errorHandling']
  label: string
}> = [
  { value: 'none', label: 'None' },
  { value: 'stop', label: 'Stop workflow' },
  { value: 'continue', label: 'Continue' },
]

function editorLanguageFromNode(
  lang: CodeExecutorNodeData['parameters']['language'],
): CodeEditorLanguage {
  return lang === 'python3' ? 'python' : 'javascript'
}

function formatVariableLabel(v: VariableOption): string {
  const prefix = v.nodeName ?? 'Context'
  return `${prefix} / ${v.name}`
}

function SectionHeader({ title, actions }: { title: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs font-semibold tracking-wider uppercase">
      <span className="text-left">{title}</span>
      {actions}
    </div>
  )
}

export function CodeExecutorForm({
  nodeId,
  nodeData: d,
  updateNodeData,
  passedVariables,
}: NodeConfigFormProps<CodeExecutorNodeData>) {
  const [expandedOpen, setExpandedOpen] = useState(false)

  const { control, getValues, setValue, watch } = useNodeForm<CodeExecutorNodeData>({
    nodeId,
    updateNodeData,
    defaultValues: d.parameters,
  })

  const {
    fields: inputFields,
    append: appendInput,
    remove: removeInput,
    replace: replaceInputs,
  } = useFieldArray({ control, name: 'inputVars' })

  const {
    fields: outputFields,
    append: appendOutput,
    remove: removeOutput,
  } = useFieldArray({ control, name: 'outputVars' })

  const language = useWatch({ control, name: 'language' })

  function syncInputVarsFromUpstream() {
    replaceInputs(
      passedVariables.map((v, idx) => ({
        name: `arg${idx + 1}`,
        variableRef: v.id,
      })),
    )
  }

  function handleCopyCode() {
    void navigator.clipboard.writeText(getValues('code'))
  }

  const inputVars = watch('inputVars')

  return (
    <div className="flex flex-col gap-6 pb-2">
      <Textarea
        control={control}
        name="description"
        label="Description"
        placeholder="Add description..."
        rows={3}
        className="text-sm"
      />

      <div className="flex flex-col gap-2">
        <SectionHeader
          title="Input variables"
          actions={
            <div className="flex items-center gap-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                title="Reload from upstream"
                aria-label="Reload input variables from upstream"
                disabled={passedVariables.length === 0}
                onClick={() => syncInputVarsFromUpstream()}
              >
                <RefreshCwIcon className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                title="Add input"
                aria-label="Add input variable"
                onClick={() =>
                  appendInput({
                    name: `arg${inputFields.length + 1}`,
                    variableRef: '',
                  })
                }
              >
                <PlusIcon className="size-3.5" />
              </Button>
            </div>
          }
        />

        {inputFields.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            No inputs. Use + to map upstream variables into your code as named arguments.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {inputFields.map((field, idx) => {
              const variable = passedVariables.find((v) => v.id === inputVars[idx].variableRef)

              return (
                <div key={field.id} className="flex min-w-0 items-start gap-1">
                  <Input
                    control={control}
                    name={`inputVars.${idx}.name`}
                    className="min-w-18 flex-1"
                    aria-label={`Input argument name ${idx + 1}`}
                    placeholder="arg1"
                  />
                  <div className="min-w-0 flex-2">
                    <VariablePicker
                      variables={passedVariables}
                      onSelect={(v) => {
                        setValue(`inputVars.${idx}.variableRef`, v.id)
                      }}
                      variable={passedVariables.find((v) => v.id === field.variableRef)}
                      trigger={
                        <div className="relative flex w-full items-center">
                          <TextField
                            placeholder={variable ? undefined : 'Select variable...'}
                            endAdornment={
                              variable && (
                                <Button
                                  size="icon-xs"
                                  variant="ghost"
                                  color="secondary"
                                  onClick={() => setValue(`inputVars.${idx}.variableRef`, '')}
                                >
                                  <XIcon />
                                </Button>
                              )
                            }
                            readOnly
                          />

                          {variable && (
                            <VariableBadge
                              variable={variable}
                              className="absolute ml-2 max-w-36 p-1"
                            />
                          )}
                        </div>
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    color="destructive"
                    size="icon-lg"
                    className="shrink-0"
                    aria-label="Remove input variable row"
                    onClick={() => removeInput(idx)}
                  >
                    <Trash2Icon className="size-4" />
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Code" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Select control={control} name="language">
            <SelectTrigger size="sm" className="h-9 min-w-34">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="python3">Python3</SelectItem>
              <SelectItem value="javascript">JavaScript</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-0">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Copy code"
              aria-label="Copy code"
              onClick={() => handleCopyCode()}
            >
              <ClipboardCopyIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Expand editor"
              aria-label="Expand editor"
              onClick={() => setExpandedOpen(true)}
            >
              <Maximize2Icon className="size-4" />
            </Button>
          </div>
        </div>
        <Controller
          control={control}
          name="code"
          render={({ field }) => (
            <CodeEditor
              language={editorLanguageFromNode(language)}
              value={field.value}
              onChange={field.onChange}
              height="220px"
              containerClassName="gap-2"
              className="rounded-none border border-b-0 border-(--border)"
            />
          )}
        />

        <Dialog open={expandedOpen} onOpenChange={setExpandedOpen}>
          <DialogContent className="flex max-h-[85vh] w-[min(100vw-2rem,56rem)] max-w-none flex-col gap-0 p-6">
            <DialogHeader>
              <DialogTitle>Edit code</DialogTitle>
            </DialogHeader>
            <Controller
              control={control}
              name="code"
              render={({ field }) => (
                <CodeEditor
                  language={editorLanguageFromNode(language)}
                  value={field.value}
                  onChange={field.onChange}
                  height="520px"
                  containerClassName="gap-2"
                />
              )}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader
          title={
            <>
              Output variables <span className="text-destructive">*</span>
            </>
          }
          actions={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Add output"
              aria-label="Add output variable"
              onClick={() => appendOutput({ name: '', dataType: 'string' })}
            >
              <PlusIcon className="size-3.5" />
            </Button>
          }
        />

        {outputFields.length === 0 ? (
          <p className="text-muted-foreground text-xs">Add at least one output declaration.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {outputFields.map((field, idx) => (
              <div key={field.id} className="flex min-w-0 items-start gap-1">
                <Input
                  control={control}
                  name={`outputVars.${idx}.name`}
                  className="min-w-18 flex-1"
                  aria-label={`Output name ${idx + 1}`}
                  placeholder="result"
                />
                <div className="min-w-30 flex-1">
                  <Select control={control} name={`outputVars.${idx}.dataType`}>
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OUTPUT_TYPES.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  color="destructive"
                  size="icon-lg"
                  className="shrink-0"
                  aria-label="Remove output variable row"
                  onClick={() => removeOutput(idx)}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="retry-on-failure" className="text-sm font-normal">
          Retry on failure
        </Label>
        <Switch control={control} name="retryOnFailure" id="retry-on-failure" />
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Error handling
        </Label>
        <Select control={control} name="errorHandling">
          <SelectTrigger className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ERROR_HANDLING.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
