import { defineConfig } from 'vocs/config'

export default defineConfig({
  title: 'xiv',
  description:
    'Agent-operated workflows for Linear issues, PRs, and stacked features.',
  baseUrl: 'https://xiv.sh',
  accentColor: '#8b5cf6',
  renderStrategy: 'full-static',
  socials: [
    { icon: 'github', link: 'https://github.com/jacobdcastro/xiv' },
    { icon: 'x', link: 'https://x.com/jacobdcastro' },
  ],
  editLink: {
    link: 'https://github.com/jacobdcastro/xiv/edit/main/docs/src/pages/:path',
    text: 'Suggest changes to this page',
  },
  sidebar: [
    { text: 'What is xiv?', link: '/' },
    { text: 'Getting Started', link: '/getting-started' },
    { text: 'How It Works', link: '/how-it-works' },
    {
      text: 'Commands',
      items: [
        { text: 'Overview', link: '/commands' },
        { text: 'xiv implement', link: '/commands/implement' },
        { text: 'xiv ship', link: '/commands/ship' },
        { text: 'xiv pr', link: '/commands/pr' },
        { text: 'xiv stack', link: '/commands/stack' },
        { text: 'xiv dev & check', link: '/commands/authoring' },
        { text: 'Operations', link: '/commands/operations' },
      ],
    },
    {
      text: 'Workflows',
      items: [
        { text: 'Overview', link: '/workflows' },
        { text: 'linear-implement', link: '/workflows/linear-implement' },
        { text: 'linear-to-pr', link: '/workflows/linear-to-pr' },
        { text: 'pr-review-loop', link: '/workflows/pr-review-loop' },
        { text: 'pr-fix', link: '/workflows/pr-fix' },
        { text: 'Stack workflows', link: '/workflows/stack-workflows' },
      ],
    },
    {
      text: 'Skills',
      items: [
        { text: 'Overview', link: '/skills' },
        { text: 'xiv', link: '/skills/xiv' },
        { text: 'xiv-operator', link: '/skills/xiv-operator' },
        { text: 'xiv-review-core', link: '/skills/xiv-review-core' },
        { text: 'stack-plan', link: '/skills/stack-plan' },
        { text: 'review-path', link: '/skills/review-path' },
        { text: 'test-writing', link: '/skills/test-writing' },
        { text: 'test-audit', link: '/skills/test-audit' },
      ],
    },
    {
      text: 'Concepts',
      items: [
        { text: 'Review model', link: '/concepts/review-model' },
        { text: 'Model tiers', link: '/concepts/model-tiers' },
        {
          text: 'Stack map & triage',
          link: '/concepts/stack-map-and-triage',
        },
        { text: 'Managed files', link: '/concepts/managed-files' },
      ],
    },
    { text: 'For Agents', link: '/for-agents' },
  ],
  topNav: [
    { text: 'Guide', link: '/getting-started', match: '/getting-started' },
    { text: 'Commands', link: '/commands', match: '/commands' },
    { text: 'Workflows', link: '/workflows', match: '/workflows' },
  ],
})
