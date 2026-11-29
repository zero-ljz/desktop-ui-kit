let activeMenu = null;
let nextMenuId = 0;

function moveIndex(index, key, count) {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
  return (index + step + count) % count;
}

function positionMenu(popup, anchor, point, parent) {
  const edge = 8;
  const rect = anchor.getBoundingClientRect();
  const { width, height } = popup.getBoundingClientRect();
  const right = document.documentElement.clientWidth - edge;
  const bottom = document.documentElement.clientHeight - edge;
  const rtl = popup.dir === 'rtl';
  let left = point ? point.x : rtl ? rect.right - width : rect.left;
  let top = point ? point.y : rect.bottom + 4;
  let side;
  if (parent) {
    const after = rect.right + 4;
    const before = rect.left - 4 - width;
    const fitsRight = after + width <= right;
    const fitsLeft = before >= edge;
    // Keep cascading in the same direction when there is room for another level.
    let openRight = parent.side ? parent.side === 'right' : !rtl;
    if (fitsRight !== fitsLeft) openRight = fitsRight;
    else if (!fitsRight) openRight = right - after >= rect.left - 4 - edge;
    left = openRight ? after : before;
    top = rect.top - 5;
    side = openRight ? 'right' : 'left';
  } else if (left + width > right) {
    left = (point ? point.x : rect.right) - width;
  }
  if (!parent && top + height > bottom) {
    const above = (point ? point.y : rect.top - 4) - height;
    if (above >= edge || above + height - edge > bottom - top) {
      top = above;
      popup.style.setProperty('--ds-menu-enter-offset', '3px');
    }
  }
  popup.style.left = Math.max(edge, Math.min(left, right - width)) + 'px';
  popup.style.top = Math.max(edge, Math.min(top, bottom - height)) + 'px';
  return side;
}

function resolveItems(items) {
  return (typeof items === 'function' ? items() : items) || [];
}

function revealMenuItem(level, item) {
  const { popup } = level;
  const top = popup.getBoundingClientRect().top + popup.clientTop;
  const bottom = top + popup.clientHeight;
  const bounds = item.getBoundingClientRect();
  const previousScroll = popup.scrollTop;
  if (bounds.top < top) popup.scrollTop += bounds.top - top;
  else if (bounds.bottom > bottom) popup.scrollTop += bounds.bottom - bottom;
  if (popup.scrollTop !== previousScroll) level.revealedScrollTop = popup.scrollTop;
}

function openMenu({ owner, label, items, point, returnTo = owner, origin = owner, toggleOnClick = false, last = false, switchMenu, animate = true }) {
  activeMenu?.close(false);
  const flyout = origin.closest('.ds-flyout:not([hidden])');
  if (flyout && !flyout.contains(returnTo)) returnTo = flyout;
  const host = origin.closest('dialog[open], .ds-settings') || document.body;
  const levels = [];
  const events = new AbortController();
  const { signal } = events;
  let density = getViewDensity(origin);
  let stopDensity;
  let hoverTimer;
  let keyboardNavigation = false;

  function closeLevels(depth, restoreFocus = false) {
    clearTimeout(hoverTimer);
    const removed = levels.splice(depth);
    const hadFocus = restoreFocus && removed.some(({ popup }) => popup.contains(document.activeElement));
    for (const { anchor, popup, previousControls, side } of removed.reverse()) {
      anchor.setAttribute('aria-expanded', 'false');
      if (side) delete anchor.dataset.dsMenuSide;
      if (previousControls === null) anchor.removeAttribute('aria-controls');
      else anchor.setAttribute('aria-controls', previousControls);
      popup.remove();
    }
    if (hadFocus) removed.at(-1).anchor.focus({ preventScroll: true });
  }

  function close(restoreFocus = true) {
    const hadFocus = contains(document.activeElement);
    events.abort();
    stopDensity?.();
    activeMenu = null;
    closeLevels(0);
    if (restoreFocus && hadFocus) returnTo.focus({ preventScroll: true });
  }

  function contains(target) {
    return levels.some(({ popup }) => popup.contains(target));
  }

  function scheduleHover(action) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(action, 180);
  }

  function cancelHoverOnLeave(event) {
    if (event.pointerType === 'mouse') clearTimeout(hoverTimer);
  }

  function openLevel(anchor, name, commands, depth) {
    const popup = document.createElement('div');
    popup.className = 'ds-menu-flyout';
    popup.dataset.dsOverlayDensity = density;
    // Keep the menu outside the scrollable panel while preserving its dismissal scope.
    if (flyout) popup.dataset.dsFlyoutOwner = flyout.id;
    popup.dir = getComputedStyle(anchor).direction;
    popup.setAttribute('role', 'menu');
    popup.setAttribute('aria-label', name);
    do {
      popup.id = 'ds-menu-' + ++nextMenuId;
    } while (document.getElementById(popup.id));

    const buttons = [];
    const submenus = new Map();

    function openSubmenu(item, focus) {
      clearTimeout(hoverTimer);
      const existing = levels[depth + 1];
      if (existing?.anchor === item) {
        closeLevels(depth + 2);
        if (focus) existing.buttons[0].focus();
        return;
      }
      closeLevels(depth + 1);
      const { label, items } = submenus.get(item);
      const child = openLevel(item, label, items, depth + 1);
      if (focus) child?.buttons[0].focus();
    }

    function appendItem(container, command, group) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'ds-menu-item';
      item.tabIndex = -1;

      const submenu = !group && (Array.isArray(command.items) || typeof command.items === 'function');
      const checkbox = !submenu && !group && (command.type === 'checkbox' || typeof command.checked === 'boolean');
      const disabled = command.disabled || group?.disabled;
      item.setAttribute('role', group ? 'menuitemradio' : checkbox ? 'menuitemcheckbox' : 'menuitem');
      if (group || checkbox) {
        item.setAttribute('aria-checked', String(group ? command.value === group.value : Boolean(command.checked)));
      }
      if (disabled) item.setAttribute('aria-disabled', 'true');
      if (submenu) {
        submenus.set(item, command);
        popup.classList.add('ds-menu-with-submenus');
        item.setAttribute('aria-haspopup', 'menu');
        item.setAttribute('aria-expanded', 'false');
      }

      if (group || checkbox || command.icon) popup.classList.add('ds-menu-with-leading');
      if (checkbox) {
        const box = document.createElement('span');
        box.className = 'winui-checkbox ds-menu-checkbox';
        box.setAttribute('aria-hidden', 'true');
        item.append(box);
      } else if (!group && command.icon) {
        const icon = document.createElement('span');
        icon.className = 'ds-menu-icon';
        icon.setAttribute('aria-hidden', 'true');
        if (typeof command.icon === 'string') icon.textContent = command.icon;
        else icon.append(command.icon.cloneNode(true));
        item.append(icon);
      }
      const title = document.createElement('span');
      title.className = 'ds-menu-label';
      title.textContent = command.label;
      item.append(title);
      if (command.shortcut) {
        const hint = document.createElement('kbd');
        hint.className = 'ds-menu-shortcut';
        hint.id = popup.id + '-shortcut-' + buttons.length;
        hint.textContent = command.shortcut;
        item.setAttribute('aria-label', command.label);
        item.setAttribute('aria-describedby', hint.id);
        item.append(hint);
      }
      if (submenu) {
        const arrow = document.createElement('span');
        arrow.className = 'ds-menu-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        item.append(arrow);
      }

      item.addEventListener('click', () => {
        if (disabled) return;
        if (submenu) {
          openSubmenu(item, true);
          return;
        }
        close();
        if (group) {
          if (command.value !== group.value) group.onChange?.(command.value);
        } else if (command.type === 'checkbox') {
          command.onSelect?.(!command.checked);
        } else {
          command.onSelect?.();
        }
      });
      buttons.push(item);
      container.append(item);
    }

    for (const command of resolveItems(commands)) {
      if (command.type === 'separator') {
        const line = document.createElement('div');
        line.setAttribute('role', 'separator');
        popup.append(line);
      } else if (command.type === 'radio-group') {
        if (!command.items?.length) continue;
        const group = document.createElement('div');
        group.setAttribute('role', 'group');
        if (command.label) group.setAttribute('aria-label', command.label);
        for (const option of command.items) appendItem(group, option, command);
        popup.append(group);
      } else {
        appendItem(popup, command);
      }
    }
    if (!buttons.length) return;

    function hoverItem(event) {
      if (event.pointerType !== 'mouse') return;
      const item = event.target.closest('.ds-menu-item');
      const from = event.relatedTarget;
      if (from instanceof Element && popup.contains(from) && item === from.closest('.ds-menu-item')) return;

      clearTimeout(hoverTimer);
      item?.focus({ preventScroll: true });
      const child = levels[depth + 1];
      // A parent item keeps the submenu it opens. Deeper levels can close when the pointer settles.
      if (child && child.anchor === item) {
        if (levels.length > depth + 2) scheduleHover(() => closeLevels(depth + 2, true));
      } else if (submenus.has(item) && item.getAttribute('aria-disabled') !== 'true') {
        scheduleHover(() => openSubmenu(item, false));
      } else if (child) {
        scheduleHover(() => closeLevels(depth + 1, true));
      }
    }
    popup.addEventListener('pointerover', event => {
      if (!keyboardNavigation) hoverItem(event);
    });
    popup.addEventListener('pointermove', event => {
      if (!keyboardNavigation || event.pointerType !== 'mouse') return;
      keyboardNavigation = false;
      hoverItem(event);
    });
    popup.addEventListener('pointerleave', cancelHoverOnLeave);

    popup.addEventListener('keydown', event => {
      const { key } = event;
      if (key === 'Tab' || key === 'Escape') {
        if (key === 'Escape') event.preventDefault();
        event.stopPropagation();
        if (key === 'Escape' && depth > 0) closeLevels(depth, true);
        else close();
        return;
      }
      if (['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(key)) {
        event.preventDefault();
        keyboardNavigation = true;
        clearTimeout(hoverTimer);
        closeLevels(depth + 1);
        const item = buttons[moveIndex(buttons.indexOf(document.activeElement), key, buttons.length)];
        item.focus({ preventScroll: true });
        revealMenuItem(levels[depth], item);
        return;
      }
      if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
      keyboardNavigation = true;
      clearTimeout(hoverTimer);
      const forward = key === (popup.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
      const item = document.activeElement;
      if (forward && submenus.has(item)) {
        event.preventDefault();
        if (item.getAttribute('aria-disabled') !== 'true') openSubmenu(item, true);
      } else if (!forward && depth > 0) {
        event.preventDefault();
        closeLevels(depth, true);
      } else if (depth === 0 && switchMenu) {
        event.preventDefault();
        switchMenu(forward ? 'ArrowRight' : 'ArrowLeft');
      }
    });

    const previousControls = anchor.getAttribute('aria-controls');
    if (popup.showPopover) popup.popover = 'manual';
    host.append(popup);
    popup.showPopover?.();
    const side = positionMenu(popup, depth > 0 ? anchor : returnTo, depth === 0 ? point : null, levels[depth - 1]);
    if (side) anchor.dataset.dsMenuSide = side;
    if (depth === 0 && animate) popup.classList.add('ds-menu-flyout-enter');
    anchor.setAttribute('aria-controls', popup.id);
    anchor.setAttribute('aria-expanded', 'true');
    const level = { anchor, popup, previousControls, buttons, side };
    levels.push(level);
    return level;
  }

  const root = openLevel(owner, label, items, 0);
  if (!root) return;
  stopDensity = watchViewDensity(origin, () => {
    density = getViewDensity(origin);
    for (const [depth, level] of levels.entries()) {
      const { anchor, popup } = level;
      if (popup.dataset.dsOverlayDensity !== density) popup.dataset.dsOverlayDensity = density;
      level.side = positionMenu(popup, depth ? anchor : returnTo, depth ? null : point, levels[depth - 1]);
      if (level.side) anchor.dataset.dsMenuSide = level.side;
      const item = levels[depth + 1]?.anchor || document.activeElement;
      if (popup.contains(item)) revealMenuItem(level, item);
    }
  });
  activeMenu = { owner, close };
  flyout?.addEventListener('ds-flyout-close', () => close(false), { signal });
  root.buttons[last ? root.buttons.length - 1 : 0].focus({ preventScroll: true });
  if (last) root.popup.scrollTop = root.popup.scrollHeight;

  function dismissOutside(event) {
    if (contains(event.target) || (toggleOnClick && owner.contains(event.target))) return;
    close(false);
  }
  document.addEventListener('pointerdown', dismissOutside, { capture: true, signal });
  document.addEventListener('focusin', dismissOutside, { signal });
  if (toggleOnClick) {
    owner.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && levels.length > 1) scheduleHover(() => closeLevels(1, true));
    }, { signal });
    owner.addEventListener('pointerleave', cancelHoverOnLeave, { signal });
  }
  document.addEventListener('scroll', event => {
    const depth = levels.findIndex(({ popup }) => popup.contains(event.target));
    if (depth < 0) {
      close();
      return;
    }
    const level = levels[depth];
    const revealedScrollTop = level.revealedScrollTop;
    level.revealedScrollTop = undefined;
    if (revealedScrollTop !== level.popup.scrollTop) closeLevels(depth + 1, true);
  }, { capture: true, signal });
  window.addEventListener('resize', () => close(), { signal });
  window.addEventListener('blur', () => close(), { signal });
}

function createMenuBar({ label = '菜单栏', menus = [] } = {}) {
  const bar = document.createElement('div');
  bar.className = 'ds-menu-bar';
  bar.setAttribute('role', 'menubar');
  bar.setAttribute('aria-label', label);

  function selectHeading(index) {
    Array.from(bar.children).forEach((heading, i) => { heading.tabIndex = i === index ? 0 : -1; });
  }
  function openHeading(index, last = false) {
    const animate = activeMenu?.owner.parentElement !== bar;
    selectHeading(index);
    openMenu({
      owner: bar.children[index], label: menus[index].label, items: menus[index].items, last, toggleOnClick: true, animate,
      switchMenu: key => openHeading(moveIndex(index, key, menus.length))
    });
  }
  menus.forEach((menu, index) => {
    const heading = document.createElement('button');
    heading.type = 'button';
    heading.className = 'ds-menu-heading';
    heading.textContent = menu.label;
    heading.setAttribute('role', 'menuitem');
    heading.setAttribute('aria-haspopup', 'menu');
    heading.setAttribute('aria-expanded', 'false');
    heading.tabIndex = index === 0 ? 0 : -1;
    heading.addEventListener('focus', () => selectHeading(index));
    heading.addEventListener('click', () => {
      if (activeMenu?.owner === heading) activeMenu.close();
      else openHeading(index);
    });
    heading.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && activeMenu?.owner.parentElement === bar && activeMenu.owner !== heading) {
        openHeading(index);
      }
    });
    heading.addEventListener('keydown', event => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        let key = event.key;
        if (getComputedStyle(bar).direction === 'rtl') {
          if (key === 'ArrowLeft') key = 'ArrowRight';
          else if (key === 'ArrowRight') key = 'ArrowLeft';
        }
        bar.children[moveIndex(index, key, menus.length)].focus();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openHeading(index, event.key === 'ArrowUp');
      }
    });
    bar.append(heading);
  });
  bar.close = () => {
    if (activeMenu?.owner.parentElement === bar) activeMenu.close();
  };
  return bar;
}

function bindContextMenu(target, { items, label = '上下文菜单', trigger, shouldOpen } = {}) {
  const owner = trigger || target;
  const events = new AbortController();
  const { signal } = events;
  const originalPopup = owner.getAttribute('aria-haspopup');
  const originalExpanded = owner.getAttribute('aria-expanded');
  const addTabStop = !owner.hasAttribute('tabindex') && owner.tabIndex < 0;
  if (addTabStop) owner.tabIndex = 0;
  owner.setAttribute('aria-haspopup', 'menu');
  owner.setAttribute('aria-expanded', 'false');

  function open(point, returnTo = owner, origin = owner) {
    openMenu({ owner, items, label, point, returnTo, origin, toggleOnClick: Boolean(trigger) });
  }
  function close() {
    if (activeMenu?.owner === owner) activeMenu.close();
  }
  function openFromKeyboard(event) {
    if (event.defaultPrevented || !(event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) return;
    if (shouldOpen?.(event) === false) return;
    event.preventDefault();
    open(null, document.activeElement, event.target);
  }
  target.addEventListener('contextmenu', event => {
    if (event.defaultPrevented || shouldOpen?.(event) === false) return;
    event.preventDefault();
    const focused = document.activeElement;
    const returnTo = !trigger && target.contains(focused) ? focused : owner;
    open({ x: event.clientX, y: event.clientY }, returnTo, event.target);
  }, { signal });
  target.addEventListener('keydown', openFromKeyboard, { signal });
  if (trigger) {
    if (!target.contains(trigger)) trigger.addEventListener('keydown', openFromKeyboard, { signal });
    trigger.addEventListener('click', () => {
      if (activeMenu?.owner === owner) close();
      else open();
    }, { signal });
  }
  return {
    close,
    destroy() {
      close();
      events.abort();
      if (addTabStop) owner.removeAttribute('tabindex');
      if (originalPopup === null) owner.removeAttribute('aria-haspopup');
      else owner.setAttribute('aria-haspopup', originalPopup);
      if (originalExpanded === null) owner.removeAttribute('aria-expanded');
      else owner.setAttribute('aria-expanded', originalExpanded);
    }
  };
}
