const toastsByDocument = new WeakMap();

function showToast(message, { root, duration = 3000 } = {}) {
  const text = String(message ?? '').trim();
  if (!text) return;

  const active = document.activeElement;
  const activeRoot = active?.closest('.ds-settings');
  const host = root || activeRoot ||
    document.querySelector('.ds-settings') || document.body;
  const doc = host.ownerDocument;
  const view = doc.defaultView;
  let toast = toastsByDocument.get(doc);
  if (!toast) {
    const status = doc.createElement('div');
    status.className = 'ds-toast';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-atomic', 'true');
    toast = { status };
    toastsByDocument.set(doc, toast);
  }

  view.clearTimeout(toast.timeout);
  view.cancelAnimationFrame(toast.frame);
  toast.stopDensity?.();
  toast.stopDensity = followOverlayDensity(toast.status, root || (activeRoot ? active : host));
  toast.status.replaceChildren();
  if (toast.status.parentNode !== host) host.append(toast.status);

  const delay = Number.isFinite(duration) && duration > 0 ? duration : 3000;
  // Let the empty live region render first, including when the same message repeats.
  toast.frame = view.requestAnimationFrame(() => {
    toast.frame = view.requestAnimationFrame(() => {
      const bubble = doc.createElement('span');
      bubble.className = 'ds-toast-message';
      bubble.textContent = text;
      toast.status.append(bubble);
      toast.timeout = view.setTimeout(() => {
        toast.stopDensity();
        toast.stopDensity = null;
        toast.status.replaceChildren();
      }, delay);
    });
  });
}
