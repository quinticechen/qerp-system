import type { KeyboardEvent } from 'react';

/** Makes a clickable table row or list entry work with the keyboard too: Tab reaches it, Enter or Space opens it. */
export const rowActivation = (activate: () => void) => ({
  tabIndex: 0,
  onClick: activate,
  onKeyDown: (event: KeyboardEvent) => {
    // Keys pressed on a button inside the row belong to that button
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    activate();
  },
});

export const ROW_FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600';
