const scrollbarScope = ':is(.ds-settings, .ds-settings *, html:has(> body.ds-settings)):not(:is(.sidebar, .sidebar *))';

function scrollbarAxisAt(element, x, y) {
  if (element === document.documentElement) {
    if (x >= element.clientWidth && y < element.clientHeight) return 'vertical';
    if (y >= element.clientHeight && x < element.clientWidth) return 'horizontal';
    return;
  }

  const { offsetWidth, offsetHeight, clientWidth, clientHeight, clientLeft, clientTop } = element;
  if (!offsetWidth || !offsetHeight || (offsetWidth === clientWidth && offsetHeight === clientHeight)) return;

  const style = getComputedStyle(element);
  const left = parseFloat(style.borderLeftWidth);
  const top = parseFloat(style.borderTopWidth);
  const right = offsetWidth - parseFloat(style.borderRightWidth);
  const bottom = offsetHeight - parseFloat(style.borderBottomWidth);
  const vertical = clientWidth < right - left - 1 &&
    (style.overflowY === 'scroll' || (style.overflowY === 'auto' && element.scrollHeight > clientHeight));
  const horizontal = clientHeight < bottom - top - 1 &&
    (style.overflowX === 'scroll' || (style.overflowX === 'auto' && element.scrollWidth > clientWidth));
  if (!vertical && !horizontal) return;

  const rect = element.getBoundingClientRect();
  const localX = (x - rect.left) * offsetWidth / rect.width;
  const localY = (y - rect.top) * offsetHeight / rect.height;
  if (localX < left || localX >= right || localY < top || localY >= bottom) return;
  const inColumn = localX >= clientLeft && localX < clientLeft + clientWidth;
  const inRow = localY >= clientTop && localY < clientTop + clientHeight;
  if (vertical && !inColumn && inRow) return 'vertical';
  if (horizontal && inColumn && !inRow) return 'horizontal';
}

function bindScrollbarMotion() {
  const root = document.documentElement;
  if (root.hasAttribute('data-ds-scrollbar-motion') || !CSS.registerProperty || !CSS.supports('selector(::-webkit-scrollbar)')) return;

  const events = new AbortController();
  const options = { signal: events.signal, capture: true, passive: true };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = matchMedia('(forced-colors: active)');
  const animations = { vertical: new Map(), horizontal: new Map() };
  let hovered;
  let hoveredAxis;

  function setExpanded(element, axis, show) {
    const property = `--ds-scrollbar-${axis}`;
    const running = animations[axis];
    const from = parseFloat(getComputedStyle(element).getPropertyValue(property));
    running.get(element)?.cancel();
    running.delete(element);
    if (show) element.setAttribute('data-ds-scrollbar-hover', axis);
    else element.removeAttribute('data-ds-scrollbar-hover');

    const to = show ? 1 : 0;
    if (reducedMotion.matches || contrast.matches || !Number.isFinite(from) || from === to) return;
    const animation = element.animate({ [property]: [from, to] }, { duration: 160, easing: 'ease-out' });
    running.set(element, animation);
    animation.onfinish = () => {
      if (running.get(element) === animation) running.delete(element);
    };
  }

  function update(element, axis) {
    if (element === hovered && axis === hoveredAxis) return;
    if (hovered) setExpanded(hovered, hoveredAxis, false);
    hovered = element;
    hoveredAxis = axis;
    if (hovered) setExpanded(hovered, hoveredAxis, true);
  }

  function cancelAnimations() {
    for (const running of Object.values(animations)) {
      for (const animation of running.values()) animation.cancel();
      running.clear();
    }
  }

  root.setAttribute('data-ds-scrollbar-motion', '');
  // Chromium sends native scrollbar pointer moves to the scrolling element.
  document.addEventListener('pointermove', event => {
    const target = event.target;
    const axis = !contrast.matches && event.pointerType === 'mouse' && target instanceof HTMLElement &&
      scrollbarAxisAt(target, event.clientX, event.clientY);
    if (axis && target.matches(scrollbarScope)) update(target, axis);
    else update();
  }, options);
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget) update();
  }, options);
  window.addEventListener('blur', () => update(), options);
  reducedMotion.addEventListener('change', cancelAnimations, options);
  contrast.addEventListener('change', () => { update(); cancelAnimations(); }, options);

  return {
    destroy() {
      events.abort();
      cancelAnimations();
      hovered?.removeAttribute('data-ds-scrollbar-hover');
      root.removeAttribute('data-ds-scrollbar-motion');
    }
  };
}
