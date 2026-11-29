'use strict';

DesktopUIKit.bindScrollbarMotion();

const byId = id => document.getElementById(id);
const links = [...document.querySelectorAll('.sidebar a.sidebar-item')];
const destinations = new Map(links.map(link => [link, byId(link.hash.slice(1))]));
const pages = [...document.querySelectorAll('.ds-page')];
const categories = links.filter(link => link.closest('.sidebar-primary') && destinations.get(link).matches('.ds-page'));
const themeOptions = [...byId('theme-options').querySelectorAll('input')];
function applyTheme(option) {
  option.checked = true;
  document.body.dataset.theme = option.value;
}
byId('theme-options').addEventListener('change', event => applyTheme(event.target));
applyTheme(themeOptions.find(option => option.checked));

const sidebar = DesktopUIKit.bindSidebar(document.querySelector('.sidebar'), {
  narrowQuery: '(max-width: 620px)',
  tooltips: DesktopUIKit
});
let navigationMode = 'side';
function radioMenu(label, value, onChange, items) {
  return { type: 'radio-group', label, value, onChange, items };
}
const densityLabels = { default: '默认', compact: '紧凑' };
const densityOptions = Object.entries(densityLabels).map(([value, label]) => ({ label, value }));
function densityMenuItems() {
  return [radioMenu('视图密度', document.body.dataset.density, density => {
    document.body.dataset.density = density;
    updateMenuStatus();
  }, densityOptions)];
}
const menuBar = DesktopUIKit.createMenuBar({
  label: '图库菜单',
  menus: [
    { label: '分类', items: () => [radioMenu('图库分类', categories.find(link => !destinations.get(link).hidden)?.hash,
      hash => categories.find(link => link.hash === hash).click(),
      categories.map(link => ({ label: link.querySelector('.sidebar-label').textContent, value: link.hash })))] },
    { label: '主题', items: () => [radioMenu('图库主题', document.body.dataset.theme,
      value => applyTheme(themeOptions.find(option => option.value === value)),
      themeOptions.map(option => ({ label: option.labels[0].textContent, value: option.value })))] },
    { label: '密度', items: densityMenuItems },
    { label: '导航布局', items: () => [radioMenu('导航布局', navigationMode, mode => {
      sidebar.setMode(mode);
      navigationMode = mode;
    }, [{ label: '侧边导航', value: 'side' }, { label: '顶部导航', value: 'top' }])] }
  ]
});
byId('gallery-menu').replaceWith(menuBar);

const aboutDot = document.querySelector('.sidebar-item[href="#about"] .sidebar-notification-dot');
byId('about-notification-toggle').addEventListener('change', event => {
  aboutDot.hidden = !event.target.checked;
});

const demoButtons = document.querySelectorAll('.button-samples button:enabled');
const buttonResult = byId('button-result');
const initialResult = buttonResult.textContent;
DesktopUIKit.setTooltip(byId('refresh-sample'), '刷新预览');
let clicks = 0;
for (const button of demoButtons) {
  button.addEventListener('click', () => {
    clicks++;
    const name = button.getAttribute('aria-label') || button.textContent.trim();
    buttonResult.textContent = `最近点击「${name}」，共触发 ${clicks} 次。`;
    byId('clear-clicks').disabled = false;
  });
}
byId('disable-buttons').addEventListener('change', event => {
  for (const button of demoButtons) button.disabled = event.target.checked;
});
byId('clear-clicks').addEventListener('click', () => {
  clicks = 0;
  buttonResult.textContent = initialResult;
  byId('clear-clicks').disabled = true;
});

const saveSample = byId('save-sample');
const saveSampleStatus = byId('save-sample-status');
const saveSampleLabel = saveSample.textContent;
let completedSaves = 0;
saveSample.addEventListener('click', () => {
  if (saveSample.getAttribute('aria-busy') === 'true') return;
  saveSample.setAttribute('aria-busy', 'true');
  saveSample.setAttribute('aria-disabled', 'true');
  saveSample.textContent = '保存中…';
  saveSampleStatus.textContent = '正在模拟保存，请稍候。';
  window.setTimeout(() => {
    saveSample.textContent = saveSampleLabel;
    saveSample.removeAttribute('aria-busy');
    saveSample.removeAttribute('aria-disabled');
    completedSaves++;
    saveSampleStatus.textContent = `已完成第 ${completedSaves} 次模拟保存。`;
  }, 1000);
});

function showFieldError(input, hint, error) {
  const invalid = !input.validity.valid;
  input.setAttribute('aria-invalid', String(invalid));
  input.setAttribute('aria-describedby', invalid ? hint + ' ' + error : hint);
  byId(error).hidden = !invalid;
}
byId('sample-text').addEventListener('input', ({ target }) => {
  target.setCustomValidity(target.value.trim() ? '' : byId('text-error').textContent);
  showFieldError(target, 'text-hint', 'text-error');
});
const level = byId('level');
function updateLevel() {
  byId('level-value').value = level.value + '%';
  level.setAttribute('aria-valuetext', level.value + '%');
}
level.addEventListener('input', updateLevel);
DesktopUIKit.bindSlider(level);
updateLevel();
for (const id of ['timeout', 'retry-count']) {
  const input = byId(id);
  DesktopUIKit.bindNumberStepper(input);
  input.addEventListener('input', () => showFieldError(input, id + '-hint', id + '-error'));
}

DesktopUIKit.bindSearchInput(byId('sample-search'));
DesktopUIKit.bindPasswordInput(byId('proxy-password'), byId('toggle-password'));
DesktopUIKit.bindShortcutInput(byId('shortcut'), byId('record-shortcut'), byId('clear-shortcut'));
byId('extension-tags').append(DesktopUIKit.createTagInput({
  id: 'extension', values: ['.log', '.tmp'], placeholder: '例如 .bak'
}));
const date = byId('effective-date');
const today = new Date();
date.min = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
date.value = date.min;
date.addEventListener('input', () => showFieldError(date, 'date-hint', 'date-error'));
byId('reminder-time').addEventListener('input', ({ target }) => showFieldError(target, 'time-hint', 'time-error'));

function reportPickerError() {
  DesktopUIKit.showAlert('无法打开选择器，可以在文本框中直接输入路径。', '选择路径');
}
DesktopUIKit.bindPathPicker(byId('config-file'), byId('browse-file'), { onError: reportPickerError });
DesktopUIKit.bindPathPicker(byId('download-folder'), byId('browse-folder'), {
  kind: 'directory', onError: reportPickerError
});
const hex = byId('color-hex');
DesktopUIKit.bindColorInput(hex, byId('color-swatch'));
hex.addEventListener('input', () => showFieldError(hex, 'hex-hint', 'hex-error'));

const sizePicker = DesktopUIKit.createSelect({
  id: 'size-trigger', labelledBy: 'size-label', value: 'medium',
  options: [
    { value: 'small', label: '小号' },
    { value: 'medium', label: '中号' },
    { value: 'large', label: '大号' }
  ]
});
byId('size-picker').append(sizePicker);
const colorPicker = DesktopUIKit.bindEditableSelect(byId('color-input'), {
  label: '颜色预设', options: ['天蓝', '深蓝', '草绿', '石墨灰']
});
const formatsPicker = DesktopUIKit.createMultiSelect({
  id: 'formats-trigger', labelledBy: 'formats-label', placeholder: '选择文件格式',
  options: ['PDF', 'Word (.docx)', 'Markdown (.md)', '纯文本 (.txt)', 'PNG', 'JPEG'].map(label => ({ value: label, label })),
  values: ['PDF', 'Markdown (.md)']
});
byId('formats-picker').append(formatsPicker);

const options = [...document.querySelectorAll('.child-option input')];
const selectAll = byId('select-all');
function updateCheckboxes() {
  const count = options.filter(option => option.checked).length;
  selectAll.checked = count === options.length;
  selectAll.indeterminate = count > 0 && count < options.length;
  byId('selected-count').textContent = `已选择 ${count} 项，共 ${options.length} 项`;
  for (const input of [selectAll, ...options]) {
    input.disabled = !byId('enable-options').checked;
    input.closest('label').classList.toggle('disabled', input.disabled);
  }
}
byId('checkbox-group').addEventListener('change', event => {
  if (event.target === selectAll) {
    for (const option of options) option.checked = selectAll.checked;
  }
  updateCheckboxes();
});
byId('enable-options').addEventListener('change', updateCheckboxes);
updateCheckboxes();

DesktopUIKit.bindPivot(byId('settings-pivot'));

const search = byId('list-search');
DesktopUIKit.bindSearchInput(search);
const rows = [...byId('component-list').children];
function filterRows() {
  const query = search.value.trim().toLowerCase();
  for (const row of rows) {
    row.hidden = !row.querySelector('.manage-main').textContent.toLowerCase().includes(query);
  }
  byId('list-empty').hidden = rows.some(row => !row.hidden);
}
search.addEventListener('input', filterRows);

const dialogResult = byId('dialog-result');
byId('preview-alert').addEventListener('click', async () => {
  await DesktopUIKit.showAlert('点击确定或按 Esc 关闭。', '提示框');
  dialogResult.textContent = '已关闭提示框。';
});
byId('preview-confirm').addEventListener('click', async () => {
  const accepted = await DesktopUIKit.showConfirm('确认此次示例操作？', '确认框');
  dialogResult.textContent = accepted ? '已确认。' : '已取消。';
});
byId('preview-prompt').addEventListener('click', async () => {
  const text = await DesktopUIKit.showPrompt('请输入示例文本。', '示例', '输入框');
  dialogResult.textContent = text === null ? '已取消。' : `返回文本：“${text}”`;
});
const alertIcon = document.createElement('span');
alertIcon.textContent = 'ⓘ';
const menuStatus = byId('menu-result');
let showGrid = true;
function updateMenuStatus(action) {
  menuStatus.textContent = `网格${showGrid ? '已开启' : '已关闭'} · 视图密度为${densityLabels[document.body.dataset.density]}${action ? ' · ' + action : ''}`;
  if (action && menuStatus.closest('[hidden]')) DesktopUIKit.showToast(action);
}
updateMenuStatus();
const textInputTypes = ['text', 'search', 'password', 'number', 'url', 'email', 'tel'];
const previewMenu = DesktopUIKit.bindContextMenu(document.querySelector('.content'), {
  label: '预览操作',
  shouldOpen: ({ target }) => {
    if (target.isContentEditable || target instanceof HTMLTextAreaElement) return false;
    return !(target instanceof HTMLInputElement && textInputTypes.includes(target.type));
  },
  items: () => [
    { label: '打开提示框', icon: alertIcon, shortcut: 'Ctrl+I', onSelect: () => byId('preview-alert').click() },
    { label: '打开确认框', icon: '✓', onSelect: () => byId('preview-confirm').click() },
    { type: 'separator' },
    { label: '显示网格', type: 'checkbox', checked: showGrid, onSelect: checked => {
      showGrid = checked;
      updateMenuStatus();
    } },
    { label: '视图密度', items: densityMenuItems },
    { type: 'separator' },
    { label: '更多操作', items: [
      { label: '导出预览', items: [
        { label: '纯文本', onSelect: () => updateMenuStatus('已选择纯文本导出') },
        { label: 'JSON', onSelect: () => updateMenuStatus('已选择 JSON 导出') },
        { type: 'separator' },
        { label: '导出为 PDF', disabled: true }
      ] },
      { label: '从模板新建', disabled: true, items: [{ label: '空白模板' }] }
    ] },
    { label: '重命名', shortcut: 'F2', disabled: true }
  ]
});

const progressRingSamples = byId('progress-ring-samples');
const progressRingSize = byId('progress-ring-size');
const progressRingSizeValue = byId('progress-ring-size-value');
function updateProgressRingSize() {
  const size = progressRingSize.value;
  progressRingSamples.style.setProperty('--ds-progress-ring-size', size + 'px');
  progressRingSizeValue.value = size + ' px';
  progressRingSize.setAttribute('aria-valuetext', size + ' 像素');
}
DesktopUIKit.bindSlider(progressRingSize);
progressRingSize.addEventListener('input', updateProgressRingSize);
updateProgressRingSize();

const sampleFlyouts = [...document.querySelectorAll('.flyout-samples [data-flyout-placement]')].map(trigger =>
  DesktopUIKit.bindFlyout(trigger, byId(trigger.getAttribute('aria-controls')), { placement: trigger.dataset.flyoutPlacement })
);

const infoMessages = {
  info: '可以切换提示类型，比较颜色和图标。',
  success: '示例操作已完成。',
  warning: '请在继续前检查输入内容。',
  error: '输入值超出允许范围。'
};
function showInfo() {
  const select = byId('severity');
  byId('info-preview').replaceChildren(DesktopUIKit.createInfoBar({
    severity: select.value, title: select.selectedOptions[0].textContent,
    message: infoMessages[select.value], closable: true,
    onClose: () => byId('show-info').focus()
  }));
}
byId('severity').addEventListener('change', showInfo);
byId('show-info').addEventListener('click', showInfo);
showInfo();

byId('toast-copy').addEventListener('click', () => DesktopUIKit.showToast('已复制到剪贴板'));
byId('toast-save').addEventListener('click', () => DesktopUIKit.showToast('设置已保存'));

function showPanel(focusHeading = false) {
  sidebar.closeOverlay();
  sizePicker.close();
  colorPicker.close();
  formatsPicker.close();
  menuBar.close();
  previewMenu.close();
  for (const flyout of sampleFlyouts) flyout.close();
  const current = links.find(link => link.hash === location.hash) || links[0];
  const destination = destinations.get(current);
  const page = destination.closest('.ds-page');
  const index = categories.findIndex(link => destinations.get(link) === page);
  for (const panel of pages) panel.hidden = panel !== page;
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  byId('category-navigation').hidden = index < 0;
  if (index >= 0) {
    byId('previous').disabled = index === 0;
    byId('next').disabled = index === categories.length - 1;
    byId('page-status').textContent = `第 ${index + 1} 类，共 ${categories.length} 类`;
  }
  document.querySelector('.content').scrollTop = 0;
  const heading = destination === page ? page.querySelector('h1') : destination;
  if (destination !== page) heading.scrollIntoView({ block: 'start' });
  if (focusHeading) heading.focus({ preventScroll: true });
}
function moveCategory(offset) {
  const index = categories.findIndex(link => !destinations.get(link).hidden);
  categories[index + offset]?.click();
}
byId('previous').addEventListener('click', () => moveCategory(-1));
byId('next').addEventListener('click', () => moveCategory(1));
window.addEventListener('hashchange', () => showPanel(true));
showPanel();
