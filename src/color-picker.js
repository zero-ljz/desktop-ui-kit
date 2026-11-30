const accentPresets = [
  { label: '蓝色', value: '#2563eb' },
  { label: '青色', value: '#0891b2' },
  { label: '青绿色', value: '#0f766e' },
  { label: '绿色', value: '#15803d' },
  { label: '橙色', value: '#c2410c' },
  { label: '红色', value: '#dc2626' },
  { label: '玫红色', value: '#be185d' },
  { label: '紫色', value: '#7c3aed' }
];

function normalizeHex(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (/^#[0-9a-f]{6}$/i.test(text)) return text.toLowerCase();
}

function createColorPicker({ id, label = '主题色', value = null, presets = accentPresets, onPreview, onChange } = {}) {
  const root = document.createElement('div');
  root.className = 'ds-color-picker';
  root.innerHTML = `
    <button type="button" class="btn ds-color-picker-trigger">
      <span class="ds-color-picker-swatch" aria-hidden="true"></span>
      <span class="ds-color-picker-value" dir="ltr"></span>
      <span class="ds-color-picker-chevron" aria-hidden="true"></span>
    </button>
    <div class="ds-color-picker-panel" hidden>
      <h2 class="ds-flyout-title"></h2>
      <div class="ds-color-picker-palette" role="group" aria-label="预设颜色"></div>
      <div class="ds-color-picker-fields">
        <label class="ds-color-picker-field">
          <span>HEX</span>
          <input class="input-text" type="text" placeholder="#RRGGBB" dir="ltr"
                 autocomplete="off" spellcheck="false" enterkeyhint="done">
        </label>
        <label class="ds-color-picker-field">
          <span>更多颜色</span>
          <input class="color-swatch" type="color">
        </label>
      </div>
      <div class="field-error ds-color-picker-error" role="alert" hidden>请输入 # 加六位十六进制数字。</div>
      <div class="ds-flyout-actions ds-color-picker-actions">
        <button type="button" class="btn btn-subtle ds-color-picker-default">使用默认色</button>
        <button type="button" class="btn" data-flyout-close>取消</button>
        <button type="button" class="btn btn-primary ds-color-picker-apply">应用</button>
      </div>
    </div>`;
  const trigger = root.querySelector('.ds-color-picker-trigger');
  const sample = trigger.querySelector('.ds-color-picker-swatch');
  const display = trigger.querySelector('.ds-color-picker-value');
  const panel = root.querySelector('.ds-color-picker-panel');
  const palette = panel.querySelector('.ds-color-picker-palette');
  const hex = panel.querySelector('input[type="text"]');
  const nativeColor = panel.querySelector('input[type="color"]');
  const error = panel.querySelector('.ds-color-picker-error');
  const reset = panel.querySelector('.ds-color-picker-default');
  const apply = panel.querySelector('.ds-color-picker-apply');
  const events = new AbortController();
  const { signal } = events;
  let committed = normalizeHex(value) ?? null;
  let draft = committed;

  if (id) trigger.id = id;
  panel.setAttribute('aria-label', label);
  panel.querySelector('.ds-flyout-title').textContent = label;

  const choices = new Map();
  for (const preset of presets) {
    const color = normalizeHex(preset.value);
    if (!color || choices.has(color)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-subtle ds-color-picker-choice';
    button.title = preset.label ? `${preset.label} ${color.toUpperCase()}` : color.toUpperCase();
    button.setAttribute('aria-label', button.title);
    const swatch = document.createElement('span');
    swatch.className = 'ds-color-picker-swatch';
    swatch.style.setProperty('--ds-color-picker-swatch', color);
    swatch.setAttribute('aria-hidden', 'true');
    button.append(swatch);
    button.addEventListener('click', () => updateDraft(color), { signal });
    choices.set(color, button);
    palette.append(button);
  }
  palette.hidden = choices.size === 0;
  (palette.firstElementChild ?? hex).autofocus = true;

  function renderTrigger() {
    const text = draft?.toUpperCase() ?? '默认';
    display.textContent = text;
    trigger.setAttribute('aria-label', `${label} ${text}`);
    if (draft) sample.style.setProperty('--ds-color-picker-swatch', draft);
    else sample.style.removeProperty('--ds-color-picker-swatch');
  }

  function syncNativeColor() {
    nativeColor.value = draft ?? normalizeHex(getComputedStyle(trigger).getPropertyValue('--ds-accent')) ?? '#2563eb';
  }

  function showError(visible) {
    error.hidden = !visible;
    if (visible) {
      hex.setAttribute('aria-invalid', 'true');
      hex.setAttribute('aria-describedby', error.id);
    } else {
      hex.removeAttribute('aria-invalid');
      hex.removeAttribute('aria-describedby');
    }
  }

  function updateDraft(next, syncHex = true) {
    const changed = draft !== next;
    draft = next;
    if (syncHex) hex.value = draft?.toUpperCase() ?? '';
    renderTrigger();
    showError(false);
    for (const [color, button] of choices) button.setAttribute('aria-pressed', String(color === draft));
    reset.setAttribute('aria-pressed', String(draft === null));
    if (changed) onPreview?.(draft);
    syncNativeColor();
  }

  function commit() {
    const next = draft === null && !hex.value.trim() ? null : normalizeHex(hex.value);
    if (next === undefined) {
      showError(true);
      hex.focus();
      return;
    }
    const changed = committed !== next;
    committed = next;
    flyout.close();
    if (changed) onChange?.(committed);
  }

  trigger.addEventListener('click', () => {
    if (panel.hidden) syncNativeColor();
  }, { signal });
  const flyout = bindFlyout(trigger, panel);
  error.id = `${panel.id}-hex-error`;
  panel.addEventListener('ds-flyout-close', () => updateDraft(committed), { signal });
  hex.addEventListener('input', () => {
    const next = normalizeHex(hex.value);
    if (next) updateDraft(next, false);
    else showError(false);
  }, { signal });
  hex.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    commit();
  }, { signal });
  function chooseNativeColor() {
    const next = normalizeHex(nativeColor.value);
    if (next) updateDraft(next);
  }
  nativeColor.addEventListener('input', chooseNativeColor, { signal });
  nativeColor.addEventListener('change', chooseNativeColor, { signal });
  reset.addEventListener('click', () => updateDraft(null), { signal });
  apply.addEventListener('click', commit, { signal });

  root.trigger = trigger;
  root.getValue = () => committed;
  root.setValue = newValue => {
    const next = newValue === null ? null : normalizeHex(newValue);
    if (next === undefined) return;
    committed = draft = next;
    updateDraft(next);
  };
  root.close = flyout.close;
  root.destroy = () => {
    flyout.destroy();
    events.abort();
    root.remove();
  };
  updateDraft(committed);
  return root;
}
