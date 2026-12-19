import type * as React from 'react'

/**
 * Partial props inferred from a concrete `ReactElement` type (e.g. custom picker triggers).
 */
type InferReactElementProps<TElement extends React.ReactElement> =
  TElement extends React.ReactElement<infer TProps> ? Partial<TProps> : never

export type { InferReactElementProps }
