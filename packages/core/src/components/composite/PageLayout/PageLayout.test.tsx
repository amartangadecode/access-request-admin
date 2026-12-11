import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { PageLayout } from './PageLayout';

const header = (
  <header>
    <a href="/">Home</a>
  </header>
);

describe('PageLayout', () => {
  it('the skip link is the first tab stop and moves focus to main', async () => {
    const user = userEvent.setup();
    render(
      <PageLayout header={header} skipLinkLabel="Skip to content">
        <p>Body</p>
      </PageLayout>,
    );
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('after skipping, the next Tab goes into the content, not the header', async () => {
    const user = userEvent.setup();
    render(
      <PageLayout header={header} skipLinkLabel="Skip to content">
        <button type="button">In content</button>
      </PageLayout>,
    );
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(screen.getByRole('button', { name: 'In content' })).toHaveFocus();
  });

  it('renders the header before main and children inside main', () => {
    render(
      <PageLayout header={header} skipLinkLabel="Skip">
        <p>Body</p>
      </PageLayout>,
    );
    const banner = screen.getByRole('banner');
    const main = screen.getByRole('main');
    expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(main).toHaveTextContent('Body');
  });

  it('renders the sidebar beside main, after the header', () => {
    render(
      <PageLayout header={header} sidebar={<nav aria-label="Main" />} skipLinkLabel="Skip">
        <p>Body</p>
      </PageLayout>,
    );
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(screen.getByRole('banner').compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nav.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('skipping still lands in main, past the sidebar', async () => {
    const user = userEvent.setup();
    render(
      <PageLayout header={header} sidebar={<a href="/x">Nav link</a>} skipLinkLabel="Skip">
        <button type="button">In content</button>
      </PageLayout>,
    );
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(screen.getByRole('button', { name: 'In content' })).toHaveFocus();
  });

  it('points the skip link at a custom mainId', () => {
    render(
      <PageLayout skipLinkLabel="Skip" mainId="queue">
        <p>Body</p>
      </PageLayout>,
    );
    expect(screen.getByRole('link', { name: 'Skip' })).toHaveAttribute('href', '#queue');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'queue');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <PageLayout header={header} skipLinkLabel="Skip to content">
        <h1>Title</h1>
      </PageLayout>,
    );
    await expectNoA11yViolations(container);
  });
});
