function getViewDensity(element) {
  const view = element.ownerDocument.defaultView;
  return view.getComputedStyle(element).getPropertyValue('--ds-density').trim() === 'compact'
    ? 'compact' : 'default';
}

function watchViewDensity(element, update) {
  const observer = new MutationObserver(update);
  const root = element.getRootNode();
  // A neighboring region can move an anchor without changing its size or density.
  observer.observe(root, { subtree: true, attributeFilter: ['data-density'] });
  for (let node = element; node && node !== root; node = node.parentElement) {
    observer.observe(node, { attributeFilter: ['data-ds-overlay-density'] });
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
