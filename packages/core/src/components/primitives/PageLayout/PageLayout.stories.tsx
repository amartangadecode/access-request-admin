import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Header } from '../../composite/Header/Header';
import { SideNav } from '../SideNav/SideNav';
import { PageLayout } from './PageLayout';

const meta = {
  title: 'Primitives/PageLayout',
  component: PageLayout,
  parameters: { layout: 'fullscreen' },
  args: {
    skipLinkLabel: 'Skip to main content',
    header: (
      <Header
        appName="Ping Governance"
        homeHref="#"
        user={{ name: 'Jordan Lee' }}
        userMenuItems={[{ id: 'sign-out', label: 'Sign out', onSelect: fn() }]}
      />
    ),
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
