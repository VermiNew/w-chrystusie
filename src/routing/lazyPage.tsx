import { lazy, type ComponentType } from 'react'

type PageModule = { default: ComponentType }

export interface LazyPage {
  (): React.JSX.Element
  /** Downloads the page code; once loaded, the page renders without a loading frame. */
  preload: () => Promise<void>
}

/**
 * A route-level lazy page that can be loaded ahead of time. React.lazy alone shows the
 * Suspense fallback on the first render even when the code is already downloaded, which
 * flashes an empty screen at start-up and on every first visit to a section.
 */
export function lazyPage(load: () => Promise<PageModule>): LazyPage {
  let Loaded: ComponentType | null = null
  let pending: Promise<void> | null = null
  const preload = () => {
    pending ??= load().then((module) => { Loaded = module.default })
    return pending
  }
  const Lazy = lazy(() => preload().then(() => ({ default: Loaded as ComponentType })))
  const Page = (() => (Loaded ? <Loaded /> : <Lazy />)) as LazyPage
  Page.preload = preload
  return Page
}
