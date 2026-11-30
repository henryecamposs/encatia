import { describe, expect, it, beforeEach } from 'vitest';
import { useAppStore } from '../useAppStore';

describe('useAppStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    useAppStore.getState().setTheme('light');
    useAppStore.getState().closeChat();
    useAppStore.getState().resetFilters();
  });

  it('toggles between light and dark theme and syncs the dark class on <html>', () => {
    expect(useAppStore.getState().theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    useAppStore.getState().toggleTheme();
    expect(useAppStore.getState().theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    useAppStore.getState().toggleTheme();
    expect(useAppStore.getState().theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('opens and closes the chat drawer with business and optional offer context', () => {
    useAppStore.getState().openChat({ businessId: 'biz-1', offerId: 'off-2' });
    expect(useAppStore.getState().chatTarget).toEqual({
      businessId: 'biz-1',
      offerId: 'off-2',
    });

    useAppStore.getState().closeChat();
    expect(useAppStore.getState().chatTarget).toBeNull();
  });
});
