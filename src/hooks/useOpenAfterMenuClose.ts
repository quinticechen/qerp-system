import { useCallback, useRef } from 'react';

interface OpenAfterMenuClose {
  requestOpen: () => void;
  onCloseAutoFocus: () => void;
}

/**
 * Opens a dialog from a dropdown menu item once the menu has fully closed. Opening it while the
 * menu is still closing leaves the page unclickable after the dialog closes (both lock the page,
 * and the dialog restores the menu's lock).
 *
 * Call `requestOpen` from the item and pass `onCloseAutoFocus` to DropdownMenuContent.
 */
export const useOpenAfterMenuClose = (openDialog: () => void): OpenAfterMenuClose => {
  const requested = useRef(false);

  const requestOpen = useCallback(() => {
    requested.current = true;
  }, []);

  const onCloseAutoFocus = useCallback(() => {
    if (!requested.current) return;
    requested.current = false;
    openDialog();
  }, [openDialog]);

  return { requestOpen, onCloseAutoFocus };
};
