// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../src/ui/components/AppShell';
import { I18nProvider } from '../../src/ui/i18n';

const app = vi.hoisted(() => ({
  route: 'dashboard',
  setRoute: vi.fn(),
  storageInitializationFailed: false,
  retryStorageInitialization: vi.fn(),
  pwa: { needRefresh: false },
  reminderBannerActive: false,
  reminderMessage: null,
  dismissReminderBanner: vi.fn(),
}));
vi.mock('../../src/app/ServicesContext', () => ({ useApp: () => app }));

describe('navigation', () => {
  let root: Root;
  let container: HTMLDivElement;
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    app.setRoute.mockClear();
    act(() => root.render(<I18nProvider language="en"><AppShell>Content</AppShell></I18nProvider>));
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });
  it('opens the extra navigation and routes to exams', () => {
    const more = container.querySelector<HTMLButtonElement>('button[aria-controls="mobile-more-menu"]')!;
    expect(more.getAttribute('aria-expanded')).toBe('false');
    act(() => more.click());
    const menu = container.querySelector('#mobile-more-menu')!;
    const exams = [...menu.querySelectorAll('button')].find(button => button.textContent === 'Exams')!;
    expect(exams).toBeTruthy();
    act(() => exams.click());
    expect(app.setRoute).toHaveBeenCalledWith('nmt');
    expect(container.querySelector('#mobile-more-menu')).toBeNull();
  });
  it('closes the menu with Escape', () => {
    act(() => container.querySelector<HTMLButtonElement>('button[aria-controls="mobile-more-menu"]')!.click());
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(container.querySelector('#mobile-more-menu')).toBeNull();
  });
});
