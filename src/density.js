function getViewDensity(element) {
  const view = element.ownerDocument.defaultView;
  return view.getComputedStyle(element).getPropertyValue('--ds-density').trim() === 'compact'
    ? 'compact' : 'default';
}

function watchViewDensity(element, update) {
  const observer = new MutationObserver(update);
  for (let node = element; node; node = node.parentElement) {
    observer.observe(node, { attributeFilter: ['data-density', 'data-ds-overlay-density'] });
  }
  return () => observer.disconnect();
}

// An overlay can be mounted above the source's density scope or in another part of the tree.
function followOverlayDensity(overlay, source, reposition) {
  function sync() {
    const density = getViewDensity(source);
    if (overlay.dataset.dsOverlayDensity !== density) overlay.dataset.dsOverlayDensity = density;
  }
  sync();
  return watchViewDensity(source, () => {
    sync();
    reposition?.();
  });
}
