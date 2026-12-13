import type { Meta, StoryObj } from '@storybook/react-vite';
import { SideNav } from '../SideNav/SideNav';
import { PageLayout } from './PageLayout';

const meta = {
  title: 'Primitives/PageLayout',
  component: PageLayout,
  parameters: { layout: 'fullscreen' },
  args: {
    skipLinkLabel: 'Skip to main content',
    // Slots: the app decides what fills the header and the sidebar.
    header: <div style={{ padding: 'var(--space-3) var(--space-6)', borderBottom: '1px solid var(--color-border)' }}>Ping Governance</div>,
    sidebar: (
      <SideNav
        label="Main"
        items={[
          { label: 'Requests', href: '#requests', current: true },
          { label: 'Profile', href: '#profile' },
        ]}
      />
    ),
    // Composition: the page decides what goes inside main.
    children: (
      <div style={{ padding: 'var(--space-6)' }}>
        <h1>Access requests</h1>
        <p>Queue goes here.</p>
      </div>
    ),
  },
} satisfies Meta<typeof PageLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press Tab once to reveal the skip link. */
export const Default: Story = {};
