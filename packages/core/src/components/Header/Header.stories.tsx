import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Header } from './Header';

const meta = {
  title: 'Components/Header',
  component: Header,
  parameters: { layout: 'fullscreen' },
  args: {
    appName: 'Ping Governance',
    homeHref: '#',
    navLabel: 'Main',
    navItems: [{ label: 'Access requests', href: '#requests', current: true }],
    user: { name: 'Jordan Lee' },
    userMenuItems: [
      { id: 'profile', label: 'Profile', onSelect: fn() },
      { id: 'sign-out', label: 'Sign out', onSelect: fn() },
    ],
  },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutUserMenu: Story = { args: { userMenuItems: [] } };
export const WithoutUser: Story = { args: { user: undefined } };
export const LongAppName: Story = {
  args: { appName: 'Identity Governance · Access Request Administration Console' },
};
