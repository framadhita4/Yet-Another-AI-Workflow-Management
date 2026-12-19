import { Stepper } from '#/components/ui/stepper'

export type WizardStep = 1 | 2 | 3

type StepItem = {
  step: WizardStep
  label: string
}

const STEPS: Array<StepItem> = [
  { step: 1, label: 'Data Source' },
  { step: 2, label: 'Document Processing' },
  { step: 3, label: 'Execute & Finish' },
]

type Props = {
  activeStep: WizardStep
}

export default function WizardStepper({ activeStep }: Props) {
  return (
    <Stepper
      className="w-1/2"
      steps={STEPS.map((s) => ({ id: s.step, label: s.label }))}
      activeStepId={activeStep}
    />
  )
}
