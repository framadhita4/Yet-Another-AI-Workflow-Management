import { cn } from '#/lib/utils'

import { Typography } from './typography'

export type StepperStep<TStepId extends string | number = string> = {
  id: TStepId
  label: React.ReactNode
  description?: React.ReactNode
}

export type StepperProps<TStepId extends string | number = string> = {
  steps: Array<StepperStep<TStepId>>
  activeStepId: TStepId
  className?: string
  slotProps?: {
    label?: React.ComponentProps<typeof Typography>
    description?: React.ComponentProps<typeof Typography>
    step?: React.ComponentProps<'li'>
    stepIcon?: React.ComponentProps<'div'>
  }
}

function Stepper<TStepId extends string | number = string>({
  steps,
  activeStepId,
  className,
  slotProps,
}: StepperProps<TStepId>) {
  const activeIndex = steps.findIndex((s) => s.id === activeStepId)

  return (
    <ol className={cn('flex flex-wrap items-start gap-1', className)}>
      {steps.map((s, i) => {
        const isComplete = activeIndex >= 0 && i < activeIndex
        const isActive = i === activeIndex

        return (
          <li
            key={String(s.id)}
            {...slotProps?.step}
            className={cn(
              'border-gray-30 flex flex-1 items-center gap-2 border-t-2 px-3 py-1.5',
              (isActive || isComplete) && 'border-primary',
              slotProps?.step?.className,
            )}
          >
            <div
              {...slotProps?.stepIcon}
              className={cn(
                'border-gray-40 size-4 rounded-full border-2',
                isComplete && 'bg-primary border-primary',
                isActive && 'border-primary',
                slotProps?.stepIcon?.className,
              )}
            ></div>

            <div className="flex flex-col">
              <Typography
                variant="body1"
                {...slotProps?.label}
                className={cn('text-sm', slotProps?.label?.className)}
              >
                {s.label}
              </Typography>
              {s.description && (
                <Typography
                  variant="body2"
                  {...slotProps?.description}
                  className={cn('text-xs text-gray-500', slotProps?.description?.className)}
                >
                  {s.description}
                </Typography>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export { Stepper }
