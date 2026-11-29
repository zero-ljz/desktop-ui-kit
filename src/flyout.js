let nextFlyoutId = 0;
const FLYOUT_GAP = 8;
const flyoutOpposites = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const flyoutDimensions = { top: 'height', bottom: 'height', left: 'width', right: 'width' };

function positionFlyout(panel, anchor, placement, viewport) {
  const gap = FLYOUT_GAP;
  const available = {
    top: anchor.top - 2 * gap,
    bottom: viewport.clientHeight - anchor.bottom - 2 * gap,
    left: anchor.left - 2 * gap,
    right: viewport.clientWidth - anchor.right - 2 * gap
  };
  const opposite = flyoutOpposites[placement];
  const sides = [placement, opposite, ...Object.keys(available).filter(side => side !== placement && side !== opposite)];

  // Measure without the previous side's cap so the panel can grow again after moving.
  const { scrollTop, scrollLeft } = panel;
  panel.style.removeProperty('--ds-flyout-max-width');
  panel.style.removeProperty('--ds-flyout-max-height');
  let bounds = panel.getBoundingClientRect();
  let bestSide = sides.find(side => available[side] >= bounds[flyoutDimensions[side]]);
  if (!bestSide) {
    const candidates = sides.filter(side => available[side] > 0).map(side => ({
      side, fit: available[side] / bounds[flyoutDimensions[side]]
    }));
    candidates.sort((a, b) => b.fit - a.fit);
    for (const { side } of candidates) {
      const dimension = flyoutDimensions[side];
      const limit = available[side];
      const property = `--ds-flyout-max-${dimension}`;
      panel.style.setProperty(property, `${limit}px`);
      bounds = panel.getBoundingClientRect();
      // Borders, padding or an application minimum can keep the panel above the cap.
      if (bounds[dimension] <= limit + 0.5) {
        bestSide = side;
        break;
      }
      panel.style.removeProperty(property);
    }
    if (!bestSide) return false;
  }

  const { width, height } = bounds;
  const maxLeft = Math.max(gap, viewport.clientWidth - width - gap);
  const maxTop = Math.max(gap, viewport.clientHeight - height - gap);
  const centeredLeft = anchor.left + (anchor.width - width) / 2;
  const centeredTop = anchor.top + (anchor.height - height) / 2;
  const positions = {
    top: { left: centeredLeft, top: anchor.top - height - gap },
    bottom: { left: centeredLeft, top: anchor.bottom + gap },
    left: { left: anchor.left - width - gap, top: centeredTop },
    right: { left: anchor.right + gap, top: centeredTop }
  };
  const { left, top } = positions[bestSide];
  panel.dataset.placement = bestSide;
  panel.style.setProperty('--ds-flyout-left', `${Math.min(maxLeft, Math.max(gap, left))}px`);
  panel.style.setProperty('--ds-flyout-top', `${Math.min(maxTop, Math.max(gap, top))}px`);
  if (panel.scrollTop !== scrollTop) panel.scrollTop = scrollTop;
  if (panel.scrollLeft !== scrollLeft) panel.scrollLeft = scrollLeft;
  return true;
}

function saveFlyoutAttributes(element, names) {
  const values = names.map(name => [name, element.getAttribute(name)]);
  return () => {
    for (const [name, value] of values) {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
  };
}

function bindFlyout(trigger, panel, { placement = 'bottom' } = {}) {
  const doc = trigger.ownerDocument;
  const view = doc.defaultView;
  const events = new AbortController();
  const { signal } = events;
  const nativePopover = typeof panel.showPopover === 'function';
  const restoreTrigger = saveFlyoutAttributes(trigger, ['aria-haspopup', 'aria-expanded', 'aria-controls']);
  const restorePanel = saveFlyoutAttributes(panel, ['id', 'role', 'tabindex', 'popover']);
  const hadFlyoutClass = panel.classList.contains('ds-flyout');
  let openEvents;
  let stopDensity;
  if (!Object.hasOwn(flyoutOpposites, placement)) placement = 'bottom';
  if (!panel.id) {
    let id;
    do { id = `ds-flyout-${++nextFlyoutId}`; } while (doc.getElementById(id));
    panel.id = id;
  }
  panel.classList.add('ds-flyout');
  panel.setAttribute('role', 'dialog');
  if (!panel.hasAttribute('tabindex')) panel.tabIndex = -1;
  panel.hidden = true;
  if (nativePopover) panel.popover = 'manual';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', panel.id);
  trigger.setAttribute('aria-expanded', 'false');

  const sizes = view.ResizeObserver ? new view.ResizeObserver(position) : null;
  const visibility = view.IntersectionObserver ? new view.IntersectionObserver(entries => {
    if (entries.at(-1).intersectionRatio === 0) close(false);
  }, { threshold: Number.EPSILON }) : null;

  function position() {
    if (!openEvents) return;
    const viewport = doc.documentElement;
    const anchor = trigger.getBoundingClientRect();
    if (!trigger.getClientRects().length || !panel.getClientRects().length ||
      anchor.bottom <= 0 || anchor.top >= viewport.clientHeight ||
      anchor.right <= 0 || anchor.left >= viewport.clientWidth ||
      !positionFlyout(panel, anchor, placement, viewport)) {
      close(false);
    }
  }

  function ownsMenu(popup) {
    return popup?.dataset?.dsFlyoutOwner === panel.id;
  }

  function close(restoreFocus = true) {
    if (!openEvents) return;
    const focused = doc.activeElement;
    const hadFocus = panel.contains(focused) || ownsMenu(focused?.closest('.ds-menu-flyout'));
    openEvents.abort();
    openEvents = null;
    stopDensity();
    delete panel.dataset.dsOverlayDensity;
    sizes?.disconnect();
    visibility?.disconnect();
    visibility?.takeRecords();
    panel.dispatchEvent(new Event('ds-flyout-close'));
    if (nativePopover && panel.matches(':popover-open')) panel.hidePopover();
    panel.hidden = true;
    delete panel.dataset.placement;
    panel.style.removeProperty('--ds-flyout-left');
    panel.style.removeProperty('--ds-flyout-top');
    panel.style.removeProperty('--ds-flyout-max-width');
    panel.style.removeProperty('--ds-flyout-max-height');
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && hadFocus) trigger.focus({ preventScroll: true });
  }

  function dismissOutside(event) {
    const path = event.composedPath();
    if (!path.includes(trigger) && !path.includes(panel) && !path.some(ownsMenu)) close(false);
  }

  function open() {
    if (signal.aborted || openEvents || !panel.isConnected || !trigger.getClientRects().length || trigger.matches(':disabled')) return;
    openEvents = new AbortController();
    stopDensity = followOverlayDensity(panel, trigger, position);
    panel.hidden = false;
    if (nativePopover) panel.showPopover({ source: trigger });
    position();
    if (!openEvents) return;
    trigger.setAttribute('aria-expanded', 'true');
    if (!panel.contains(doc.activeElement)) {
      panel.querySelector('[autofocus]')?.focus({ preventScroll: true });
      if (!panel.contains(doc.activeElement)) panel.focus({ preventScroll: true });
    }
    if (!openEvents) return;
    const whileOpen = { signal: openEvents.signal };
    doc.addEventListener('pointerdown', dismissOutside, { ...whileOpen, capture: true });
    doc.addEventListener('focusin', dismissOutside, whileOpen);
    doc.addEventListener('scroll', event => {
      if (!panel.contains(event.target)) position();
    }, { ...whileOpen, capture: true, passive: true });
    view.addEventListener('resize', position, whileOpen);
    sizes?.observe(trigger);
    sizes?.observe(panel);
    visibility?.observe(trigger);
  }

  function dismissOnEscape(event) {
    if (!openEvents || event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    close();
  }

  trigger.addEventListener('click', event => {
    if (event.defaultPrevented) return;
    if (openEvents) close();
    else open();
  }, { signal });
  trigger.addEventListener('keydown', dismissOnEscape, { signal });
  panel.addEventListener('keydown', dismissOnEscape, { signal });
  panel.addEventListener('click', event => {
    const button = event.target.closest('[data-flyout-close]');
    if (!event.defaultPrevented && button?.closest('.ds-flyout') === panel) close();
  }, { signal });
  if (nativePopover) {
    panel.addEventListener('toggle', event => {
      if (event.target === panel && !panel.matches(':popover-open')) close(false);
    }, { signal });
  }

  return {
    open,
    close: () => close(),
    destroy() {
      if (signal.aborted) return;
      events.abort();
      close();
      restoreTrigger();
      restorePanel();
      if (!hadFlyoutClass) panel.classList.remove('ds-flyout');
    }
  };
}
