import { Typography } from './typography'

/**
 * Typography Component Usage Examples
 *
 * This file demonstrates how to use the Typography component
 * with different variants and configurations.
 */

export function TypographyExamples() {
  return (
    <div className="flex flex-col gap-8 p-8">
      {/* Headings */}
      <section className="flex flex-col gap-4">
        <Typography variant="h1">Heading 1 - Enterprise Scale</Typography>
        <Typography variant="h2">Heading 2 - Section Title</Typography>
        <Typography variant="h3">Heading 3 - Subsection</Typography>
        <Typography variant="h4">Heading 4 - Component Title</Typography>
        <Typography variant="h5">Heading 5 - Card Header</Typography>
        <Typography variant="h6">Heading 6 - Small Header</Typography>
      </section>

      {/* Body Text */}
      <section className="flex flex-col gap-4">
        <Typography variant="body1">
          Body 1 - This is the default body text size. It provides excellent readability for longer
          form content and general UI text. Use this for paragraphs, descriptions, and primary
          content.
        </Typography>

        <Typography variant="body2">
          Body 2 - A slightly smaller body text for secondary content, helper text, or when you need
          to fit more information in a constrained space while maintaining readability.
        </Typography>

        <Typography variant="caption">
          Caption - Use for metadata, timestamps, labels, or supplementary information. This variant
          includes subtle color by default (sea-ink-soft).
        </Typography>
      </section>

      {/* Custom Weights */}
      <section className="flex flex-col gap-4">
        <Typography variant="body1" weight="light">
          Body text with light weight
        </Typography>
        <Typography variant="body1" weight="normal">
          Body text with normal weight
        </Typography>
        <Typography variant="body1" weight="medium">
          Body text with medium weight
        </Typography>
        <Typography variant="body1" weight="semibold">
          Body text with semibold weight
        </Typography>
        <Typography variant="body1" weight="bold">
          Body text with bold weight
        </Typography>
      </section>

      {/* Custom Element Override */}
      <section className="flex flex-col gap-4">
        <Typography variant="h3" as="div">
          H3 styling rendered as a div element
        </Typography>

        <Typography variant="body1" as="label">
          Body text styling as a label element
        </Typography>
      </section>

      {/* Custom Classes */}
      <section className="flex flex-col gap-4">
        <Typography variant="h4" className="text-primary">
          Custom colored heading (primary blue)
        </Typography>

        <Typography variant="body1" className="italic">
          Body text with custom italic styling
        </Typography>

        <Typography variant="caption" className="tracking-wider uppercase">
          Uppercase caption with extra tracking
        </Typography>
      </section>
    </div>
  )
}
