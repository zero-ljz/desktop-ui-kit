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
    const motion = view.matchMedia('(prefers-reduced-motion: no-preference)');
    toast = { status, motion };
    motion.addEventListener('change', () => {
      if (!motion.matches) toast.exit?.finish();
    });
    toastsByDocument.set(doc, toast);
  }

  view.clearTimeout(toast.timeout);
  view.cancelAnimationFrame(toast.frame);
  toast.exit?.cancel();
  toast.exit = null;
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
        function dismiss() {
          if (bubble.parentNode !== toast.status) return;
          toast.exit = null;
          toast.stopDensity();
          toast.stopDensity = null;
          bubble.remove();
        }

        if (!toast.motion.matches || !bubble.animate) {
          dismiss();
          return;
        }
        const { opacity, transform } = view.getComputedStyle(bubble);
        const exit = bubble.animate([
          { opacity, transform },
          { opacity: 0, transform: 'translateY(6px)' }
        ], { duration: 140, easing: 'ease-in', fill: 'forwards' });
        toast.exit = exit;
        exit.finished.then(dismiss, dismiss);
      }, delay);
    });
  });
}
