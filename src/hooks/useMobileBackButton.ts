import { useCallback, useEffect, useRef, useState } from 'react';

export interface MobileBackHandlers {
  /**
   * Attempt to close topmost open modal or dialog.
   * Returns true if a modal was open and closed, false otherwise.
   */
  closeTopModal: () => boolean;

  /**
   * Optional sub-navigation step back inside the current workspace view
   * (for example, returning from a PLC sub-tab back to OB1).
   */
  stepBackInView?: () => boolean;

  /**
   * Current workspace view mode.
   */
  viewMode: '2d' | '3d' | 'plc';

  /**
   * Switch view mode back (e.g. to 2d CAD canvas or previous mode).
   */
  setViewMode: (mode: '2d' | '3d' | 'plc') => void;

  /**
   * Whether any mobile drawer/panel (library, properties, side menu) is open.
   */
  isMobileDrawerOpen: boolean;

  /**
   * Close all mobile drawers/panels.
   */
  closeMobileDrawers: () => void;

  /**
   * Whether any component or wire is currently selected.
   */
  hasSelection: boolean;

  /**
   * Clear active component/wire selection.
   */
  clearSelection: () => void;
}

const PRESS_AGAIN_WINDOW_MS = 2500;

/**
 * Custom hook to intercept physical Android / iOS back button, browser back, & swipe-back gestures.
 * Priority stack before root exit flow:
 * 1. If exit confirmation dialog is already open, close it (cancel exit).
 * 2. Close topmost active modal or popup.
 * 3. Close open side drawer/menu.
 * 4. Step back inside active workspace sub-view (e.g. PLC sub-tabs -> OB1).
 * 5. Return from 3D / PLC mode back to 2D workspace.
 * 6. Deselect current component or wire.
 * 7. At root:
 *    - First press shows toast: "للخروج اضغط مرة أخرى"
 *    - Second press within 2.5s opens confirmation modal: "هل تريد الخروج؟ (نعم / لا)"
 */
export function useMobileBackButton(handlers: MobileBackHandlers) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showPressAgainToast, setShowPressAgainToast] = useState(false);
  const showExitConfirmRef = useRef(false);
  const pressAgainArmedRef = useRef(false);
  const pressAgainTimerRef = useRef<number | null>(null);
  const allowBrowserExitRef = useRef(false);

  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    showExitConfirmRef.current = showExitConfirm;
  }, [showExitConfirm]);

  const clearPressAgainTimer = useCallback(() => {
    if (pressAgainTimerRef.current !== null) {
      window.clearTimeout(pressAgainTimerRef.current);
      pressAgainTimerRef.current = null;
    }
    pressAgainArmedRef.current = false;
    setShowPressAgainToast(false);
  }, []);

  const triggerBack = useCallback(() => {
    if (showExitConfirmRef.current) {
      setShowExitConfirm(false);
      clearPressAgainTimer();
      return;
    }

    const h = handlersRef.current;

    // 1. Close topmost open modal/popup if any
    if (h.closeTopModal()) {
      clearPressAgainTimer();
      return;
    }

    // 2. Close open side drawer/menu if any
    if (h.isMobileDrawerOpen) {
      h.closeMobileDrawers();
      clearPressAgainTimer();
      return;
    }

    // 3. Step back within current view (e.g., sub-tabs in TIA PLC workspace)
    if (h.stepBackInView && h.stepBackInView()) {
      clearPressAgainTimer();
      return;
    }

    // 4. Return to 2D workspace if currently in PLC or 3D view
    if (h.viewMode !== '2d') {
      h.setViewMode('2d');
      clearPressAgainTimer();
      return;
    }

    // 5. Deselect active component or wire if any
    if (h.hasSelection) {
      h.clearSelection();
      clearPressAgainTimer();
      return;
    }

    // 6. At root screen: two-step exit prompt
    if (pressAgainArmedRef.current) {
      clearPressAgainTimer();
      setShowExitConfirm(true);
    } else {
      pressAgainArmedRef.current = true;
      setShowPressAgainToast(true);
      if (pressAgainTimerRef.current !== null) {
        window.clearTimeout(pressAgainTimerRef.current);
      }
      pressAgainTimerRef.current = window.setTimeout(() => {
        pressAgainArmedRef.current = false;
        pressAgainTimerRef.current = null;
        setShowPressAgainToast(false);
      }, PRESS_AGAIN_WINDOW_MS);
    }
  }, [clearPressAgainTimer]);

  const confirmExit = useCallback(() => {
    setShowExitConfirm(false);
    clearPressAgainTimer();
    const capApp = (window as unknown as {
      Capacitor?: { Plugins?: { App?: { exitApp?: () => void } } };
    })?.Capacitor?.Plugins?.App;

    if (capApp?.exitApp) {
      capApp.exitApp();
      return;
    }

    const navApp = (navigator as unknown as { app?: { exitApp?: () => void } })?.app;
    if (navApp?.exitApp) {
      navApp.exitApp();
      return;
    }

    allowBrowserExitRef.current = true;
    try {
      window.close();
      window.history.go(-2);
    } catch {
      // Ignored
    }
  }, [clearPressAgainTimer]);

  const cancelExit = useCallback(() => {
    setShowExitConfirm(false);
    clearPressAgainTimer();
  }, [clearPressAgainTimer]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      window.history.replaceState({ appRoot: true }, '');
      window.history.pushState({ appActive: true }, '');
    } catch {
      // Ignored in restricted environments
    }

    const onPopState = () => {
      if (allowBrowserExitRef.current) {
        return;
      }

      triggerBack();
      try {
        window.history.pushState({ appActive: true }, '');
      } catch {
        // Ignored
      }
    };

    const onDocumentBackButton = (e: Event) => {
      e.preventDefault();
      triggerBack();
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('backbutton', onDocumentBackButton, false);

    // Capacitor Native Android Back Button Integration (@capacitor/app)
    let capacitorRemove: (() => void) | undefined;
    const capacitorApp = (window as unknown as {
      Capacitor?: {
        Plugins?: {
          App?: {
            addListener: (
              event: string,
              cb: (info: { canGoBack: boolean }) => void
            ) => Promise<{ remove: () => void }> | { remove: () => void };
            exitApp: () => void;
          };
        };
      };
    })?.Capacitor?.Plugins?.App;

    if (capacitorApp?.addListener) {
      const res = capacitorApp.addListener('backButton', () => {
        triggerBack();
      });

      if (res && typeof (res as Promise<unknown>).then === 'function') {
        (res as Promise<{ remove: () => void }>).then((handle) => {
          capacitorRemove = () => handle.remove();
        });
      } else if (res && typeof (res as { remove: () => void }).remove === 'function') {
        capacitorRemove = () => (res as { remove: () => void }).remove();
      }
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('backbutton', onDocumentBackButton, false);
      if (capacitorRemove) capacitorRemove();
      if (pressAgainTimerRef.current !== null) {
        window.clearTimeout(pressAgainTimerRef.current);
      }
    };
  }, [triggerBack]);

  return {
    showPressAgainToast,
    showExitConfirm,
    confirmExit,
    cancelExit,
  };
}
