const sidebarBindings = new WeakMap();
let nextSidebarId = 0;

function bindSidebar(sidebar, {
  narrowQuery = '(width < 900px)', expandLabel = '展开导航', collapseLabel = '收起导航', tooltips
} = {}) {
  if (sidebarBindings.has(sidebar)) return sidebarBindings.get(sidebar);
  const app = sidebar.parentElement;
  const toggle = sidebar.querySelector('.sidebar-toggle');
  if (!app?.matches('.app-container') || !toggle) {
    throw new Error('bindSidebar requires a sidebar inside .app-container with a .sidebar-toggle button.');
  }
  const previousId = sidebar.id;
  const attributes = ['aria-controls', 'aria-label', 'aria-expanded'].map(name => [name, toggle.getAttribute(name)]);
  if (!sidebar.id) {
    let id;
    do { id = 'ds-sidebar-' + ++nextSidebarId; } while (document.getElementById(id));
    sidebar.id = id;
  }
  toggle.setAttribute('aria-controls', sidebar.id);
  const dismiss = document.createElement('div');
  dismiss.className = 'sidebar-overlay-dismiss';
  dismiss.setAttribute('aria-hidden', 'true');
  app.append(dismiss);

  const narrow = window.matchMedia(narrowQuery);
  const events = new AbortController();
  const { signal } = events;
  const primary = sidebar.querySelector('.sidebar-primary');
  const destroyScrollbar = primary ? createSidebarScrollbar(sidebar, primary, signal) : null;
  let manualCompact = false;
  let overlayOpen = false;
  let compact;

  function update() {
    if (!narrow.matches) overlayOpen = false;
    const nextCompact = narrow.matches ? !overlayOpen : manualCompact;
    app.classList.toggle('sidebar-narrow', narrow.matches);
    app.classList.toggle('sidebar-overlay-open', overlayOpen);
    app.classList.toggle('sidebar-compact', nextCompact);
    toggle.setAttribute('aria-expanded', String(!nextCompact));
    toggle.setAttribute('aria-label', nextCompact ? expandLabel : collapseLabel);
    if (tooltips && compact !== nextCompact) {
      for (const item of sidebar.querySelectorAll('.sidebar-item')) {
        if (nextCompact) {
          tooltips.setTooltip(item, () => item.getAttribute('aria-label') || item.querySelector('.sidebar-label')?.textContent, { placement: 'right' });
        } else if (compact) {
          tooltips.clearTooltip(item);
        }
      }
    }
    compact = nextCompact;
  }

  function closeOverlay() {
    if (!overlayOpen) return;
    overlayOpen = false;
    update();
  }

  toggle.addEventListener('click', () => {
    if (narrow.matches) {
      overlayOpen = !overlayOpen;
      if (overlayOpen) toggle.focus({ preventScroll: true });
    } else {
      manualCompact = !manualCompact;
    }
    update();
  }, { signal });
  sidebar.addEventListener('click', event => {
    if (event.target.closest('.sidebar-item')) closeOverlay();
  }, { signal });
  document.addEventListener('click', event => {
    if (!overlayOpen || sidebar.contains(event.target)) return;
    closeOverlay();
    if (event.target === dismiss) toggle.focus({ preventScroll: true });
  }, { capture: true, signal });
  sidebar.addEventListener('focusout', event => {
    if (event.relatedTarget && !sidebar.contains(event.relatedTarget)) closeOverlay();
  }, { signal });
  sidebar.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !overlayOpen || event.defaultPrevented) return;
    event.preventDefault();
    closeOverlay();
    toggle.focus({ preventScroll: true });
  }, { signal });
  narrow.addEventListener('change', update, { signal });
  tooltips?.setTooltip(toggle, () => toggle.getAttribute('aria-label'), { placement: 'right' });
  update();

  // Apply the initial width before enabling transitions.
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => app.classList.add('sidebar-transitions-ready'));
  });
  const binding = {
    closeOverlay,
    destroy() {
      if (sidebarBindings.get(sidebar) !== binding) return;
      sidebarBindings.delete(sidebar);
      events.abort();
      cancelAnimationFrame(frame);
      dismiss.remove();
      destroyScrollbar?.();
      tooltips?.clearTooltip(toggle);
      if (tooltips && compact) sidebar.querySelectorAll('.sidebar-item').forEach(item => tooltips.clearTooltip(item));
      app.classList.remove('sidebar-transitions-ready', 'sidebar-compact', 'sidebar-overlay-open', 'sidebar-narrow');
      for (const [name, value] of attributes) {
        if (value === null) toggle.removeAttribute(name);
        else toggle.setAttribute(name, value);
      }
      if (!previousId) sidebar.removeAttribute('id');
    }
  };
  sidebarBindings.set(sidebar, binding);
  return binding;
}

function createSidebarScrollbar(sidebar, primary, signal) {
  const scrollbar = document.createElement('div');
  scrollbar.className = 'sidebar-scrollbar';
  scrollbar.hidden = true;
  scrollbar.setAttribute('aria-hidden', 'true');
  const thumb = document.createElement('div');
  thumb.className = 'sidebar-scrollbar-thumb';
  scrollbar.appendChild(thumb);
  sidebar.appendChild(scrollbar);

  let frame = 0;
  const update = () => {
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      const viewportHeight = primary.clientHeight;
      const scrollRange = primary.scrollHeight - viewportHeight;
      scrollbar.hidden = scrollRange <= 1;
      if (scrollbar.hidden) return;
      const thumbHeight = Math.max(24, viewportHeight * viewportHeight / primary.scrollHeight);
      const thumbTop = scrollRange > 0 ? primary.scrollTop / scrollRange * (viewportHeight - thumbHeight) : 0;
      scrollbar.style.top = `${primary.offsetTop}px`;
      scrollbar.style.height = `${viewportHeight}px`;
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${thumbTop}px)`;
    });
  };

  primary.addEventListener('scroll', update, { passive: true, signal });
  primary.addEventListener('transitionend', update, { signal });
  const observer = new ResizeObserver(update);
  observer.observe(primary);

  scrollbar.addEventListener('pointerdown', event => {
    if (event.target === thumb) return;
    const bounds = scrollbar.getBoundingClientRect();
    const thumbHeight = thumb.getBoundingClientRect().height;
    const ratio = Math.max(0, Math.min(1,
      (event.clientY - bounds.top - thumbHeight / 2) / (bounds.height - thumbHeight)
    ));
    primary.scrollTop = ratio * (primary.scrollHeight - primary.clientHeight);
  }, { signal });

  let dragPointerId = null;
  let dragStartY = 0;
  let dragStartScrollTop = 0;
  thumb.addEventListener('pointerdown', event => {
    event.preventDefault();
    dragPointerId = event.pointerId;
    dragStartY = event.clientY;
    dragStartScrollTop = primary.scrollTop;
    thumb.classList.add('is-dragging');
    thumb.setPointerCapture(event.pointerId);
  }, { signal });
  thumb.addEventListener('pointermove', event => {
    if (event.pointerId !== dragPointerId) return;
    const thumbRange = scrollbar.clientHeight - thumb.clientHeight;
    const scrollRange = primary.scrollHeight - primary.clientHeight;
    if (thumbRange > 0)
      primary.scrollTop = dragStartScrollTop + (event.clientY - dragStartY) / thumbRange * scrollRange;
  }, { signal });
  const stopScrollbarDrag = event => {
    if (event.pointerId !== dragPointerId) return;
    dragPointerId = null;
    thumb.classList.remove('is-dragging');
  };
  thumb.addEventListener('pointerup', stopScrollbarDrag, { signal });
  thumb.addEventListener('pointercancel', stopScrollbarDrag, { signal });

  update();
  return () => {
    window.cancelAnimationFrame(frame);
    observer.disconnect();
    scrollbar.remove();
  };
}
