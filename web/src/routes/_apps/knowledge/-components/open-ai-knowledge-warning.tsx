import { Link } from '@tanstack/react-router'

import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import useKnowledgeOpenAiPrereq from '#/services/knowledge/useKnowledgeOpenAiPrereq'

export default function OpenAiKnowledgeWarning() {
  const prereq = useKnowledgeOpenAiPrereq()

  if (!prereq.data) {
    return null
  }

  const needsOpenAi = prereq.data.embeddingUsesOpenAi || prereq.data.llmUsesOpenAi

  if (!needsOpenAi) {
    return null
  }

  const { openAiPluginInstalled, openAiApiKeyConfigured } = prereq.data

  if (openAiPluginInstalled && openAiApiKeyConfigured) {
    return null
  }

  const detail = !openAiPluginInstalled
    ? 'Install the OpenAI model provider plugin (yawm:openai) from the Marketplace, then save your API key on the Plugins page.'
    : 'The OpenAI plugin is installed, but no API key is set yet. Open Plugins, choose OpenAI, and save your API key.'

  return (
    <Alert variant="warning" className="border-border rounded-none">
      <AlertTitle className="mb-2 text-sm font-semibold">OpenAI required for Knowledge</AlertTitle>
      <AlertDescription className="text-sm">
        <p>{detail}</p>
        <p className="flex flex-wrap gap-4">
          <Link
            to="/plugins/marketplace"
            className="text-primary focus-visible:ring-primary font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:outline-none"
          >
            Open Marketplace
          </Link>
          <Link
            to="/plugins"
            className="text-primary focus-visible:ring-primary font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:outline-none"
          >
            Open Plugins
          </Link>
        </p>
      </AlertDescription>
    </Alert>
  )
}
