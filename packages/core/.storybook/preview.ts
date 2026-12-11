import '../src/design-system/index.css';
import type { Preview } from '@storybook/react-vite';

const preview: Preview = {
  parameters: {
    // Fail the a11y panel loudly instead of just listing violations.
    a11y: { test: 'error' },
    controls: { expanded: true },
  },
  globalTypes: {
    theme: {
      description: 'Color scheme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'system', title: 'System' },
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'system' },
  decorators: [
    (Story, { globals }) => {
      // Same switch the app uses: data-theme on <html>, absent = follow the OS.
      const root = document.documentElement;
      if (globals.theme === 'light' || globals.theme === 'dark') root.dataset.theme = globals.theme;
      else delete root.dataset.theme;
      return Story();
    },
  ],
};

export default preview;
