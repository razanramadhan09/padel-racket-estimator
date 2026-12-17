type ScrollToTopHandler = () => void;
type ScrollToElementHandler = (el: HTMLElement) => void;
type ScrollLockHandler = (locked: boolean) => void;

let customScrollToTop: ScrollToTopHandler | null = null;
let customScrollToElement: ScrollToElementHandler | null = null;
let customScrollLock: ScrollLockHandler | null = null;
let scrollLockCount = 0;

export function registerScrollToTop(handler: ScrollToTopHandler): () => void {
  customScrollToTop = handler;
  return () => {
    if (customScrollToTop === handler) {
      customScrollToTop = null;
    }
  };
}

export function registerScrollToElement(handler: ScrollToElementHandler): () => void {
  customScrollToElement = handler;
  return () => {
    if (customScrollToElement === handler) {
      customScrollToElement = null;
    }
  };
}

export function registerScrollLock(handler: ScrollLockHandler): () => void {
  customScrollLock = handler;
  if (scrollLockCount > 0) {
    handler(true);
  }
  return () => {
    if (customScrollLock === handler) {
      customScrollLock = null;
    }
  };
}

export function setBackgroundScrollLocked(locked: boolean): void {
  if (locked) {
    scrollLockCount += 1;
    if (scrollLockCount === 1) {
      customScrollLock?.(true);
    }
  } else {
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) {
      customScrollLock?.(false);
    }
  }
}

export function scrollToTopSmooth(reducedMotion = false): void {
  if (typeof window === "undefined") return;
  if (!reducedMotion && customScrollToTop) {
    customScrollToTop();
    return;
  }
  window.scrollTo({
    top: 0,
    behavior: reducedMotion ? "auto" : "smooth",
  });
}

export function scrollToElementSmooth(el: HTMLElement | null, reducedMotion = false): void {
  if (typeof window === "undefined" || !el) return;
  if (!reducedMotion && customScrollToElement) {
    customScrollToElement(el);
    return;
  }
  el.scrollIntoView({
    behavior: reducedMotion ? "auto" : "smooth",
    block: "start",
  });
}
