// deno-fmt-ignore-file
// biome-ignore format: generated types do not need formatting
// prettier-ignore
import type { PathsForPages } from 'waku/router'

// prettier-ignore
type Page =
  | { path: '/_slots'; render: 'static' }
  | { path: '/commands/authoring'; render: 'static' }
  | { path: '/commands/implement'; render: 'static' }
  | { path: '/commands'; render: 'static' }
  | { path: '/commands/operations'; render: 'static' }
  | { path: '/commands/pr'; render: 'static' }
  | { path: '/commands/ship'; render: 'static' }
  | { path: '/commands/stack'; render: 'static' }
  | { path: '/concepts/managed-files'; render: 'static' }
  | { path: '/concepts/model-tiers'; render: 'static' }
  | { path: '/concepts/review-model'; render: 'static' }
  | { path: '/concepts/stack-map-and-triage'; render: 'static' }
  | { path: '/for-agents'; render: 'static' }
  | { path: '/getting-started'; render: 'static' }
  | { path: '/how-it-works'; render: 'static' }
  | { path: '/'; render: 'static' }
  | { path: '/skills'; render: 'static' }
  | { path: '/skills/review-path'; render: 'static' }
  | { path: '/skills/stack-plan'; render: 'static' }
  | { path: '/skills/test-audit'; render: 'static' }
  | { path: '/skills/test-writing'; render: 'static' }
  | { path: '/skills/xiv-operator'; render: 'static' }
  | { path: '/skills/xiv-review-core'; render: 'static' }
  | { path: '/skills/xiv'; render: 'static' }
  | { path: '/workflows'; render: 'static' }
  | { path: '/workflows/linear-implement'; render: 'static' }
  | { path: '/workflows/linear-to-pr'; render: 'static' }
  | { path: '/workflows/pr-fix'; render: 'static' }
  | { path: '/workflows/pr-review-loop'; render: 'static' }
  | { path: '/workflows/stack-workflows'; render: 'static' }

// prettier-ignore
declare module 'waku/router' {
  interface RouteConfig {
    paths: PathsForPages<Page>
  }
  interface CreatePagesConfig {
    pages: Page
  }
}
