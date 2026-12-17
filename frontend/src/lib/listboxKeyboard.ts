import type React from "react";

const OPTION_SELECTOR = '[role="option"]:not([disabled])';

/**
 * Keyboard navigation helper for custom listbox menus:
 * supports ArrowDown, ArrowUp, Home, End, and optional return-to-input on ArrowUp from first item.
 */
export function handleListboxKeyDown(
  e: React.KeyboardEvent<HTMLElement>,
  container: HTMLElement | null,
  options?: {
    onArrowUpFromFirst?: () => void;
  }
) {
  if (!container) return;
  if (
    e.key !== "ArrowDown" &&
    e.key !== "ArrowUp" &&
    e.key !== "Home" &&
    e.key !== "End"
  ) {
    return;
  }

  const items = Array.from(
    container.querySelectorAll<HTMLElement>(OPTION_SELECTOR)
  );
  if (items.length === 0) return;

  e.preventDefault();

  const currentIdx = items.findIndex((el) => el === document.activeElement);

  if (e.key === "Home") {
    items[0].focus();
    return;
  }

  if (e.key === "End") {
    items[items.length - 1].focus();
    return;
  }

  if (e.key === "ArrowDown") {
    const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
    items[nextIdx].focus();
    return;
  }

  if (e.key === "ArrowUp") {
    if (currentIdx === 0 && options?.onArrowUpFromFirst) {
      options.onArrowUpFromFirst();
      return;
    }
    const prevIdx =
      currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
    items[prevIdx].focus();
  }
}

export function focusFirstOrSelectedOption(container: HTMLElement | null) {
  if (!container) return;
  const selected = container.querySelector<HTMLElement>(
    '[role="option"][aria-selected="true"]:not([disabled])'
  );
  if (selected) {
    selected.focus();
    return;
  }
  const first = container.querySelector<HTMLElement>(OPTION_SELECTOR);
  first?.focus();
}
