import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Breadcrumbs } from './Breadcrumbs';

const items = [{ label: 'Requests', href: '/requests?status=PENDING' }, { label: 'AR-1' }];

describe('Breadcrumbs', () => {
  it('is a nav landmark with an ordered list of levels', () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('links parent levels and marks the last one as the current page', () => {
    render(<Breadcrumbs label="Breadcrumb" items={items} />);
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveAttribute('href', '/requests?status=PENDING');
    expect(screen.getByText('AR-1')).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: 'AR-1' })).not.toBeInTheDocument();
  });

  it('renders links through renderLink when given', () => {
    render(
      <Breadcrumbs
        label="Breadcrumb"
        items={items}
        renderLink={({ children, ...rest }) => (
          <a {...rest} data-router="">
            {children}
          </a>
        )}
      />,
    );
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveAttribute('data-router');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Breadcrumbs label="Breadcrumb" items={items} />);
    await expectNoA11yViolations(container);
  });
});
