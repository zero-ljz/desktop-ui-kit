# Desktop UI Kit

Desktop UI Kit 是一套为小型桌面应用设计的 UI 组件库，适用于使用 WebView 构建界面的应用，无需依赖前端框架。侧栏、操作栏、分组卡片、设置行、管理列表和表单控件都可单独使用 CSS。自绘下拉框、消息框、工具提示、浮出面板、菜单、内联提示条和轻提示可按需引入原生 JavaScript 模块。

## 构建和预览

在仓库根目录运行 `npm run build`，然后用浏览器打开 `examples/gallery.html`。构建脚本只用 Node.js 内置模块。它把 `src/palette.json` 中的浅色和深色值、排版规则和组件样式合成一个可离线分发的文件 `dist/ui.css`。

示例是一个可离线打开的交互式控件图库。导航栏可直接进入「按钮与操作」「输入控件」「选择控件」「页面组织」「菜单与弹层」「状态与反馈」。顶部「分类」菜单也可跳转到各类示例，「主题」「密度」「导航布局」菜单可调整显示方式。分类与分组地址可直接打开，切换分类时会保留本次试用的控件状态。

导航栏的「设置」包含「通用」和「关于」两个标签页。「通用」按外观、导航和预览分组，可调整主题、主题色、界面密度、内容宽度、导航布局、启动分类、导航红点和按钮预览网格。设置通过浏览器本地存储保留，主题、密度和导航布局与顶部菜单同步。「关于」提供项目介绍和仓库链接。

## 在应用中使用

运行 `npm pack` 会自动构建并生成包含样式、交互模块和示例的本地安装包。通过该包接入的项目可以导入 `desktop-ui-kit/ui.css`。

从旧版迁移时，将包名 `desktop-settings-css` 替换为 `desktop-ui-kit` 即可。原有的 `settings.css` 入口、`ds-settings` 根类名和离线脚本全局变量 `DesktopSettings` 均可继续使用。

将产物放入应用的静态资源目录，用 `<link>` 引入。在应用界面的根元素上加 `ds-settings`。组件默认跟随系统配色，在同一个根元素上设置 `data-theme="light"` 或 `data-theme="dark"` 可固定主题。

```html
<link rel="stylesheet" href="./styles/ui.css">
<main class="ds-settings">
  <div class="section-card">
    <label class="setting-row">
      <span class="setting-info">显示通知</span>
      <input class="toggle-switch" type="checkbox" role="switch" checked>
    </label>
  </div>
</main>
```

开关使用原生 `checked`、`disabled` 和 `change`。表单值保存由宿主应用处理。可在根元素上覆盖 `--ds-accent`、`--ds-font-sans`、`--ds-radius-md` 等变量。宿主可将窗口背景设为 `var(--ds-bg-primary)`，也可以提供系统窗口材质。

菜单、下拉列表、浮出面板、工具提示、轻提示、操作栏和覆盖式导航共用亚克力背景，颜色跟随浅色和深色主题。可用 `--ds-bg-acrylic` 和 `--ds-bg-acrylic-highlight` 调整底色和高光。浏览器不支持背景模糊，或系统要求降低透明度、启用高对比度时，组件会使用实色背景。

`.ds-settings` 范围内的横向和纵向滚动条使用 `#8b8b8b` 滑块和透明轨道。Chromium 和 WebView2 中，平时只显示 2 px 的滑块，悬停时加宽到 6 px。Firefox 使用同色的原生细滚动条。侧栏沿用独立的滚动条样式。

从 `desktop-ui-kit/scrollbars` 导入并调用 `bindScrollbarMotion()`，即可在 Chromium 和 WebView2 中完整启用悬停效果。滑块平滑加宽时，两端的滚动箭头淡入并可点击。鼠标移开时，滑块收回，箭头淡出。离线示例通过 `dist/scrollbars.browser.js` 提供 `DesktopUIKit.bindScrollbarMotion()`。动画跟随系统的减少动态效果偏好。

折叠组使用 `<details class="settings-expander">`。在它的 `<summary>` 中放入空的 `<span class="settings-expander-chevron" aria-hidden="true"></span>` 即可显示 16 × 16 的箭头，方向随原生 `open` 状态切换。

需要双栏窗口时，在 `.ds-settings` 中放置 `.app-container`，其直接子元素 `.sidebar` 和 `.content` 对应导航和内容。可通过 `--ds-sidebar-width` 调整侧栏宽度，窄面板中侧栏最多占 40%。用 `aria-current="page"` 标记当前导航项。同级的 `.action-bar` 占据底部一整行，用 `hidden` 控制显隐。保存、导航和弹层的行为由应用处理。

当侧栏内容区宽度为 56px 或更窄时，带图标的当前导航项会将图标居中，并在视觉上隐藏文字。将 `.sidebar-icon` 和 `.sidebar-label` 依次放在导航项中，辅助技术仍可读取名称。应用可自行决定收起侧栏的窗口宽度。

要在导航项上标记更新等待读，在项的末尾放置 `<span class="sidebar-notification-dot" aria-hidden="true" hidden></span>`，移除 `hidden` 即显示红点；收起侧栏后红点自动移到图标右上角。红点只是视觉提示，请把「有更新」之类的信息写入导航项的可访问名称。

要支持手动收起和窄窗覆盖式展开，在 `.sidebar` 中放置 `.sidebar-header`、可独立滚动的 `.sidebar-primary`，以及可选的底部区域 `.sidebar-secondary`。标题区使用原生 `<button type="button" class="sidebar-toggle">`，分类标题用 `.sidebar-group-label`。在导航项上使用原生链接或按钮，页面切换由应用处理。

```js
import { bindSidebar } from 'desktop-ui-kit/sidebar';
import * as tooltips from 'desktop-ui-kit/tooltip';

const navigation = bindSidebar(document.querySelector('.sidebar'), {
  narrowQuery: '(width < 900px)',
  tooltips
});
```

宽窗展开时内容区随侧栏移动。窄窗展开时侧栏覆盖内容区，点击导航项、点击外部、按 Esc 或将焦点移出侧栏都可收起。覆盖侧栏打开时拉宽窗口，跨过 `narrowQuery` 的断点后会直接切为常规展开。Esc 会将焦点送回展开按钮。宽度分别由 `--ds-sidebar-width`（默认 200px）和 `--ds-sidebar-compact-width`（默认 48px）控制，宽度过渡默认 250ms，并跟随系统的减少动态效果偏好。可用 `expandLabel` 和 `collapseLabel` 设置按钮名称。传入 `tooltips` 可显示图标提示；离线示例通过 `DesktopUIKit.bindSidebar` 调用同一接口。侧栏包含 `.sidebar-primary` 时，绑定后会用右缘的自绘滚动条替代原生滚动条：可拖动滑块或点击轨道跳转，不可滚动时自动隐藏。程序切页时可调用 `navigation.closeOverlay()`，卸载侧栏时调用 `navigation.destroy()`。

默认使用侧边导航。通过 `navigation.setMode('top')` 随时切换到顶部，通过 `navigation.setMode('side')` 切回侧边，也可以用 `bindSidebar` 的 `mode` 选项指定初始布局。顶部模式隐藏 `.sidebar-toggle`，在最左边显示原有的 `.sidebar-title`，接着排列 `.sidebar-primary`，并把原来的底部区域 `.sidebar-secondary` 放在右侧。应用图标可用 `.sidebar-title` 内的 `<img>` 或 `.sidebar-icon`，长标题会用省略号收尾。右侧带图标的入口仅显示图标，文字仍可被辅助技术读取。

把 `.sidebar-item`、`.sidebar-group-label` 和 `.sidebar-branch` 直接放在 `.sidebar-primary` 下。顶部空间不足时，末尾放不下的项移入「⋯」菜单，空间足够时按原顺序移回。切换布局和调整宽度都会沿用原有导航项及其选中状态。可用 `moreLabel` 自定义「⋯」按钮的可访问名称。菜单支持 Tab 浏览和 Esc 关闭，也可用 `navigation.closeOverlay()` 主动关闭。

用 `.sidebar-branch` 创建一级分组，在其 `.sidebar-subnav` 中放置二级导航项。按钮的 `aria-controls` 指向同组 `.sidebar-subnav` 的 `id`，`aria-expanded` 和 `hidden` 控制初始状态。侧边导航和「⋯」菜单中的分组就地展开，顶部栏中的分组打开下拉。顶部栏中含有当前子项的分组收起时，下方会显示强调色短线。打开下拉后，选中标记显示在当前子项上。

```html
<div class="sidebar-branch">
  <button type="button" class="sidebar-item sidebar-branch-toggle"
          aria-expanded="false" aria-controls="account-nav">
    <span class="sidebar-label">账户</span>
  </button>
  <div class="sidebar-subnav" id="account-nav" hidden>
    <a class="sidebar-item" href="#profile"><span class="sidebar-label">个人资料</span></a>
  </div>
</div>
```

给每个页面的内容面板加上 `class="ds-page"`。导航时隐藏旧面板、显示新面板（例如切换 `hidden` 属性），新页面就会在 250ms 内从下方 10px 淡入。系统启用“减少动态效果”时直接显示内容。

要让保存提示悬浮在内容区右下角，给同级页脚加上 `class="action-bar action-bar-floating"`。浮条最宽 520px，内容区空间不足时自动缩窄。窗口宽度降到 900px 及以下时，浮条靠右留出 28px。使用悬浮布局时，给滚动内容底部留出浮条的空间，方便操作最后一项设置。

## 视图密度

在 `.ds-settings` 根元素或内部容器上设置 `data-density="compact"`，可启用紧凑档。根元素省略属性时使用默认尺寸。嵌套容器继承上一级密度，可以用 `data-density="default"` 恢复局部区域的默认尺寸。宿主应用可通过更新容器的 `dataset.density` 切换，并按需保存选择。

密度会调整导航、操作栏、表单控件、列表、标签页、菜单和反馈组件的留白与行高。紧凑档下，标准单行控件的最小高度为 `2rem`，管理列表行为 `44px`，折叠组标题为 `48px`。多行内容仍可撑高行，文字沿用组件的字号。独立的 `.settings-expander-compact` 可用于紧凑折叠组标题。

菜单、工具提示和绑定的浮出面板跟随触发区域的密度，浮出面板可用自己的 `data-density` 指定档位。消息框和轻提示跟随调用时的焦点区域。`showModal` 和 `showToast` 也接受 `root`，可指定挂载容器并沿用该容器的密度。切换密度后，打开的弹层会更新尺寸，需要跟随触发元素的弹层会重新定位。

## 按钮

在 `.btn` 上添加 `.btn-subtle` 可显示透明底色的低强调按钮。悬停时出现底色，键盘聚焦时显示焦点框。添加 `.btn-icon` 可将按钮设为方形，两种样式可以组合。纯图标按钮用 `aria-label` 写出操作名称，并给装饰图标加上 `aria-hidden="true"`。可用 `setTooltip` 在悬停和聚焦时提示操作。

图库的「按钮与操作 → 异步保存」演示了模拟保存。等待时按钮显示「保存中…」和 `aria-disabled="true"`，保留键盘焦点。点击处理先检查忙碌状态，拦住重复触发。完成后恢复按钮，并由旁边的状态区域播报结果。

## 桌面输入控件

图库的「文本与数值」提供搜索框、密码、快捷键、标签、滑块、日期和时间输入，「选择控件」提供文件、目录和颜色选择器。日期和时间直接使用带 `.input-text` 的原生 `date`、`time` 输入框，通过 `min` 和 `max` 限定范围。

图库的「文本与数值 → 文本输入」并排展示同一文本框的可编辑、只读和禁用状态。在 `.input-text` 上使用原生 `readonly` 可保留聚焦和复制，使用 `disabled` 会跳过 Tab 焦点，也不会提交该字段。

在 `.search-box` 中放入带 `.input-text` 的原生搜索框，并用 `<label>` 或 `aria-label` 提供可访问名称。图库的「列表与折叠 → 可筛选列表」演示实时筛选。

```html
<label for="item-search">搜索项目</label>
<div class="search-box">
  <input class="input-text" id="item-search" name="q" type="search" placeholder="输入关键词">
</div>
```

从 `desktop-ui-kit/inputs` 导入 `bindSearchInput` 并传入该输入框。绑定后，有内容时显示清除按钮，也可在框内按 Esc 清空。两种操作都会触发 `input` 和 `change` 事件，焦点留在输入框。实时筛选可监听 `input`，表单搜索可直接使用原生提交。

滑块直接使用带 `.slider` 的原生 `range` 输入框，配合同级行内的 `.slider-value` 显示数值。滑轨已过部分填充主题色，滑块圆环颜色跟随主题。

图库的「文本与数值 → 请求超时」演示带内联按钮的数值步进框，「选择控件 → 图库主题」演示通过底色和边框标记当前选项的分段选择器。

将原生数字框放在 `.number-stepper` 中。用户可以直接输入、点击微调箭头或使用上下方向键。`min`、`max` 和 `step` 控制范围及步长，可用 `valueAsNumber` 读取数值。要在数值旁显示单位，在输入框后添加 `.number-stepper-unit`。单位也写入字段标签或通过 `aria-describedby` 关联的说明，视觉后缀可用 `aria-hidden="true"` 避免重复朗读。

```html
<label for="timeout">请求超时（秒）</label>
<span class="number-stepper">
  <input type="number" id="timeout" name="timeout" min="0.5" max="60" step="0.5"
         value="5">
  <span class="number-stepper-unit" aria-hidden="true">秒</span>
</span>
```

从 `desktop-ui-kit/inputs` 导入并调用 `bindNumberStepper(document.querySelector('#timeout'))` 后，宽度随内容调整，按住箭头可连续步进。离线页面使用 `DesktopUIKit.bindNumberStepper(...)`。直接通过脚本设置 `input.value` 后可调用返回对象的 `refresh()` 更新宽度和按钮状态。`destroy()` 恢复原生数字框。

在 `.segmented-control` 中用同名的原生单选框组成一组，每项用 `<label>` 包住输入框和文字。Tab 进入控件，方向键切换选项。宿主可监听 `change`，或通过表单读取选中的 `value`。

```html
<div class="segmented-control" role="radiogroup" aria-label="主题">
  <label><input type="radio" name="theme" value="system" checked><span>跟随系统</span></label>
  <label><input type="radio" name="theme" value="light"><span>浅色</span></label>
  <label><input type="radio" name="theme" value="dark"><span>深色</span></label>
</div>
```

需要脚本绑定的输入控件从 `desktop-ui-kit/inputs` 导入。离线 HTML 加载 `dist/inputs.browser.js` 后，可通过 `DesktopUIKit` 调用同名方法。

| 方法 | 用法 |
| --- | --- |
| `bindSearchInput(input, { clearLabel } = {})` | `clearLabel` 设置清除按钮的可访问名称，默认是「清空搜索」。直接修改 `input.value` 后调用返回对象的 `refresh()`，`destroy()` 移除自定义清除按钮并恢复原生行为。 |
| `bindSegmentedControl(root)` | 为 `.segmented-control` 加上选中底板的滑动动画。直接修改单选框的 `checked` 后调用返回对象的 `refresh()`，`destroy()` 解除绑定。系统启用减少动态效果或强制配色时直接显示选中项。 |
| `bindPathPicker(input, button, options)` | `kind` 可选 `file` 或 `directory`。浏览器预览显示所选名称，也可手动输入路径。桌面宿主可传入 `choose({ kind, value })` 返回完整路径，支持 Promise。返回 `null` 或取消选择时保留原值。打开失败可通过 `onError(error)` 处理。 |
| `bindShortcutInput(input, record, clear)` | 点击输入框或录入按钮开始，也可聚焦输入框后按 Enter。Esc 或移开焦点取消，清除按钮移除当前组合。宿主读取文本框中的值，自行注册快捷键。 |
| `bindPasswordInput(input, button)` | 将 `type="password"` 输入框与「显示密码」按钮绑定。切换显隐时保留输入值。 |
| `bindColorInput(hex, swatch)` | 将文本框与 `type="color"` 色块双向绑定。文本框接受 `#RRGGBB`，可用 `required pattern="#[0-9a-fA-F]{6}"` 启用原生校验。 |
| `bindSlider(input)` | 为带 `.slider` 的原生 `range` 输入框着色：滑轨已过部分填充主题色，圆环颜色跟随主题。脚本修改 `input.value` 后调用返回对象的 `refresh()` 更新填充，`destroy()` 还原。 |
| `createTagInput({ id, values, placeholder, onChange })` | 标签与输入光标在框内排成一行，可横向滚动查看已有标签。添加后自动滚动到输入位置。标签忽略首尾空白和大小写去重，通过 `getValues()` 或 `onChange(values)` 取得当前数组。用 `<label for="…">` 关联编辑框的 `id`。 |

以上绑定方法均返回带 `destroy()` 的对象。文件选择和快捷键录入在值变更时触发输入框的 `input` 和 `change` 事件。在支持目录选择 API 的浏览器中可以选择空目录，使用 `webkitdirectory` 回退时通过所选文件的相对路径取得目录名。

## 主题色面板

在图库的「设置 → 通用 → 外观」中，点击「主题色」可以展开预设色板、输入六位 HEX 色值，或通过「更多颜色」打开原生色盘。选色时会预览图库的强调色。点击「应用」或在 HEX 框内按 Enter 保存。取消、按 Esc 或点击面板外部会恢复已保存的颜色。「使用默认色」可恢复随浅色和深色主题切换的默认强调色。

```html
<label for="accent-trigger">主题色</label>
<div id="accent-picker"></div>
```

```js
import { createColorPicker } from 'desktop-ui-kit/color-picker';

const root = document.querySelector('.ds-settings');
function applyAccent(value) {
  if (value === null) root.style.removeProperty('--ds-accent');
  else root.style.setProperty('--ds-accent', value);
}
const picker = createColorPicker({
  id: 'accent-trigger',
  value: localStorage.getItem('accent'),
  onPreview: applyAccent,
  onChange(value) {
    if (value === null) localStorage.removeItem('accent');
    else localStorage.setItem('accent', value);
  }
});
document.querySelector('#accent-picker').append(picker);
applyAccent(picker.getValue());
```

`value` 接受 `#RRGGBB` 或表示默认色的 `null`。可用 `presets` 传入自己的 `{ label, value }` 数组。`onPreview(value)` 接收有效的预览色值，取消时会收到已应用的值。用户应用不同颜色时触发 `onChange(value)`。`getValue()` 读取已应用的值，`setValue(value)` 可回显已保存的设置且不触发回调。自定义色值统一返回为小写。切页时可调用 `close()` 取消预览并收起面板，卸载时可调用 `destroy()`。

离线 HTML 依次加载 `dist/flyout.browser.js` 和 `dist/color-picker.browser.js` 后，可调用 `DesktopUIKit.createColorPicker(...)`。

## 自绘下拉框

在 `.ds-settings` 内准备可见标签和挂载点，例如 `<label for="font-trigger">字体</label><div id="font-control"></div>`。使用构建工具时，导入组件并传入选项和当前值。

```js
import 'desktop-ui-kit/ui.css';
import { createSelect } from 'desktop-ui-kit/select';

const font = createSelect({
  id: 'font-trigger',
  options: [
    { value: 'serif', label: '衬线字体' },
    { value: 'sans', label: '系统字体' }
  ],
  value: 'serif',
  onChange: value => console.log(value)
});
document.querySelector('#font-control').append(font);
```

`getValue()` 读取选中值，`getSelectedOption()` 返回对应选项。`setValue(value)` 和 `setOptions(options, value)` 用于回显或刷新选项，只有用户确认选择时才触发 `onChange`。可通过异步 `onOpen` 在展开前刷新数据，通过 `close()` 在切页时收起菜单。

直接打开本地 HTML 时，可先加载 `dist/ui.css` 和普通脚本 `dist/select.browser.js`，再调用 `DesktopUIKit.createSelect(...)`。两种 JS 入口由同一份 `src/select.js` 生成。

### 可编辑下拉框

在「选择控件」的可编辑下拉框中，点击箭头可查看全部颜色预设，输入“蓝”可筛出“天蓝”和“深蓝”。也可以直接填写自定义颜色名称。

```js
import { bindEditableSelect } from 'desktop-ui-kit/select';

const input = document.querySelector('#color-input');
const picker = bindEditableSelect(input, {
  label: '颜色预设',
  options: ['天蓝', '深蓝', '草绿', '石墨灰']
});
```

将组件绑定到已有标签的单行文本框，`name`、`required`、`maxlength` 和表单提交均由原生输入框处理。`options` 是字符串数组。输入时按包含关系筛选，英文忽略大小写。上下方向键浏览候选，Enter 选中高亮项，Esc 或 Tab 收起并保留已输入的文字。选择不同的预设立即触发 `input`。离开文本框时，值有变化会触发 `change`。

`picker.setOptions([...])` 刷新候选并保留输入值，`picker.close()` 收起列表，`picker.destroy()` 解除绑定。离线 HTML 使用已有的 `dist/select.browser.js`，通过 `DesktopUIKit.bindEditableSelect` 调用。

### WinUI 3 风格的可搜索多选框

在图库「选择控件」的「多项选择」中可以试用。展开后按名称搜索，英文忽略大小写。点击选项即可勾选或取消，面板会保持展开。也可用上下方向键移动高亮，按 Enter 切换选中状态，按 Esc 收起。再次展开时会显示全部选项并保留勾选。

```js
import { createMultiSelect } from 'desktop-ui-kit/select';

const formats = createMultiSelect({
  placeholder: '选择文件格式',
  options: [
    { value: 'pdf', label: 'PDF' },
    { value: 'md', label: 'Markdown' },
    { value: 'txt', label: '纯文本' }
  ],
  values: ['pdf'],
  onChange: values => console.log(values)
});
document.querySelector('#formats-picker').append(formats);
```

每个选项使用唯一的 `value`。`getValues()` 按选项顺序返回选中值数组，`setValues(values)` 设置选中项，`setOptions(options)` 刷新选项并保留仍存在的选中值。也可用 `setOptions(options, values)` 同时更新两者。只有用户勾选或取消时才触发 `onChange`。通过 `id` 和 `labelledBy` 关联页面标签，通过 `close()` 收起面板。离线 HTML 加载 `dist/select.browser.js` 后可调用 `DesktopUIKit.createMultiSelect`。

## Pivot 标签页

在图库的「标签页」中可试用「常规」「通知」「启动与退出」。切换时，选中线平滑移到新标题下方并随标题宽度伸缩，面板内容轻微淡入。开启系统“减少动态效果”时直接切换。点击标题或在面板空白处左右滑动可切换页面。键盘聚焦标题时，左右方向键切换页面，Home 和 End 跳到首尾可用标签，Tab 进入当前页的控件。切换页面时保留表单值。

```html
<div class="pivot" id="preferences">
  <div role="tablist" aria-label="偏好设置">
    <button type="button" role="tab" id="general-tab" aria-controls="general" aria-selected="true">常规</button>
    <button type="button" role="tab" id="alerts-tab" aria-controls="alerts" tabindex="-1">通知</button>
  </div>
  <div role="tabpanel" id="general" aria-labelledby="general-tab">
    <label>配置名称 <input class="input-text" value="个人配置"></label>
  </div>
  <div role="tabpanel" id="alerts" aria-labelledby="alerts-tab" hidden>
    <label><input type="checkbox" class="toggle-switch" role="switch"> 显示通知</label>
  </div>
</div>
```

```js
import { bindPivot } from 'desktop-ui-kit/pivot';
const pivot = bindPivot(document.querySelector('#preferences'));
pivot.setValue('alerts');
```

在 `.ds-settings` 内放置组件。每个标签和面板各有唯一 ID，`aria-controls` 指向对应面板。纯文字面板可加 `tabindex="0"` 以便键盘聚焦。`getValue()` 返回当前面板 ID，`onChange(id)` 响应用户切换，`destroy()` 解除绑定。离线 HTML 加载 `dist/pivot.browser.js` 后可调用 `DesktopUIKit.bindPivot(...)`。

## WinUI 3 风格菜单

图库顶部的「分类」菜单可跳转到各组示例。在图库主内容区右键单击或按 Shift+F10，可打开示例菜单。文本输入框保留原生编辑菜单。「菜单与弹层」展示勾选和单选的当前状态。

菜单栏和上下文菜单共用菜单项格式。每一级的 `items` 可传数组，也可传每次展开时返回数组的函数。

- 普通命令使用 `{ label, onSelect }`。可用 `icon` 传入文字符号或装饰用的 DOM 元素，例如 SVG 图标。组件会克隆图标元素。
- `shortcut` 显示快捷键提示，如 `'Ctrl+S'`。实际的快捷键由应用绑定。
- `{ type: 'separator' }` 添加分隔线。任何普通命令、勾选项、单选项或子菜单入口均可用 `disabled: true` 禁用。
- `{ type: 'checkbox', label, checked, onSelect }` 创建独立开关，外观与图库的复选框一致。`onSelect(nextChecked)` 接收切换后的值。已有的 `{ label, checked, onSelect }` 写法也可显示复选框，回调不带参数。
- `{ type: 'radio-group', label, value, items, onChange }` 创建互斥单选组。组名 `label` 可选，`items` 是各自带唯一 `value` 的选项数组。当前所选项前显示勾号，用户改选时调用 `onChange(value)`。
- `{ label, items }` 创建子菜单，子菜单可继续嵌套。鼠标悬停或点击均可展开。键盘用上下方向键移动，向右进入子菜单，向左或按 Esc 返回上一级，Enter 或空格执行。根菜单按 Esc 返回触发位置，Tab 关闭整组菜单并继续浏览。

自定义图标、复选框和单选勾号共用菜单左侧的一列。复选项和单选项优先显示各自的状态。勾选和单选状态由应用保存，可在回调中更新应用数据，并用 `items` 函数在每次打开时读取当前值。

```js
import { createMenuBar, bindContextMenu } from 'desktop-ui-kit/menu';

let showGrid = true;
const densityScope = document.querySelector('.ds-settings');
const items = () => [
  { label: '保存', icon: '↓', shortcut: 'Ctrl+S', onSelect: () => console.log('保存') },
  { type: 'separator' },
  { type: 'checkbox', label: '显示网格', checked: showGrid,
    onSelect: checked => { showGrid = checked; } },
  { label: '视图密度', items: () => [
    { type: 'radio-group', value: densityScope.dataset.density ?? 'default',
      onChange: value => { densityScope.dataset.density = value; },
      items: [{ label: '默认', value: 'default' }, { label: '紧凑', value: 'compact' }] }
  ] },
  { label: '重命名', shortcut: 'F2', disabled: true }
];
const bar = createMenuBar({ menus: [{ label: '操作', items }] });
document.querySelector('#gallery-menu').replaceWith(bar);

const context = bindContextMenu(document.querySelector('.content'), {
  label: '操作', items
});
```

把菜单栏和触发元素放在 `.ds-settings` 内以继承主题。`trigger` 可选，传入按钮即可用单击打开同一菜单。省略时，目标元素本身可通过键盘打开菜单。可用 `shouldOpen(event)` 筛选右键和键盘事件，返回 `false` 时保留原来的行为。用 `bar.close()` 或 `context.close()` 主动收起，用 `context.destroy()` 解除绑定。离线 HTML 加载 `dist/menu.browser.js` 后可通过 `DesktopUIKit` 调用这两个组件。

## 进度条与进度环

在 `.ds-settings` 中给原生 `<progress>` 加上 `.progress-bar` 即可使用。省略 `value` 时，进度条显示移动的色块，系统开启“减少动态效果”时色块静止。总量已知后，设置 `max` 和 `value` 即可显示完成比例。

```html
<label for="download">下载更新</label>
<div class="progress-bar-display">
  <span class="progress-percentage" aria-hidden="true">40%</span>
  <progress class="progress-bar" id="download" max="80" value="32"></progress>
</div>
```

给原生 `<progress>` 加上 `.progress-ring` 可以显示环形进度。设置 `max` 和 `value` 会显示对应的弧长，省略 `value` 时环会旋转。对于不支持 CSS 数值型 `attr()` 的浏览器，可以用 `--ds-progress-ring-percent` 提供同一百分比。环的默认直径为 20px，可以通过 `--ds-progress-ring-size` 调整。

```html
<label for="sync-progress">同步文件</label>
<div class="progress-ring-display" style="--ds-progress-ring-size: 56px">
  <progress class="progress-ring" id="sync-progress" max="100" value="64" style="--ds-progress-ring-percent: 64%"></progress>
  <span class="progress-percentage" aria-hidden="true">64%</span>
</div>
```

确定态的百分比文字可以用 `.progress-percentage` 显示。进度条左上方用小字号显示百分比，进度环在圆心显示百分比，可用直径不足 3rem 时自动隐藏。更新进度值时，同时更新这段文字。

两个组件都可以用 `aria-disabled="true"` 显示灰色静止的禁用状态，并支持系统高对比度和“减少动态效果”。在图库的「状态与反馈」页中可比较进度条与进度环的三种状态，并用滑块调整进度环尺寸。

## 徽章

在 `.ds-settings` 内给 `<span>` 添加 `.ds-badge`，即可显示状态文字或计数。徽章使用 `ui.css` 中的主题样式，无需加载脚本。用 `data-tone` 选择 `accent`（强调）、`success`（成功）、`warning`（警告）或 `error`（错误），省略时使用中性色。

```html
<span class="ds-badge" data-tone="success">已同步</span>
收件箱 <span class="ds-badge" data-tone="accent">3</span>
<span class="ds-badge ds-badge-dot" data-tone="success" aria-hidden="true"></span> 服务在线
```

将 `.ds-badge-dot` 与 `.ds-badge` 一起使用可显示圆点。圆点是装饰，请在旁边提供状态文字，并给圆点加上 `aria-hidden="true"`。可用 `hidden` 属性控制徽章显隐。图库的「反馈与弹层 → 徽章」展示了三种用法。

## 消息框

加载 `desktop-ui-kit/ui.css` 后，按需从 `desktop-ui-kit/dialog` 导入消息框。组件使用原生 `<dialog>`，从当前焦点所在的 `.ds-settings` 继承主题。多个组件根节点共存时，可通过 `showModal({ root, type, title, message, okLabel, cancelLabel })` 指定挂载点和按钮文字。

```js
import { showAlert, showConfirm, showPrompt } from 'desktop-ui-kit/dialog';

await showAlert('更改已保存。');
const confirmed = await showConfirm('恢复默认设置？');
const name = await showPrompt('输入书架名称。', '我的书架', '重命名');
```

`showAlert` 关闭后返回 `true`。`showConfirm` 返回确认结果。`showPrompt` 确认后返回输入字符串（包括空字符串），取消或按 Esc 时返回 `null`。这些结果均通过 Promise 返回，调用方用 `await` 取得结果后执行业务操作。

离线 HTML 可加载 `dist/dialog.browser.js`，通过 `DesktopUIKit.showConfirm(...)` 等同名接口调用。在图库的「菜单与弹层」中可试用三种消息框并查看返回结果。

## 工具提示

从 `desktop-ui-kit/tooltip` 导入 `setTooltip` 和 `clearTooltip`。例如 `setTooltip(button, '展开导航', { placement: 'right' })`。文字也可以是回调函数。键盘聚焦和鼠标悬停都能显示提示，按 Esc 可收起。用 `clearTooltip(button)` 解除绑定。离线 HTML 加载 `dist/tooltip.browser.js` 后可调用 `DesktopUIKit.setTooltip`。缩窄示例窗口后，在侧栏导航项上试用。

## 浮出面板（Flyout）

在 `.ds-settings` 内把面板放在触发按钮后面，为面板添加 `aria-labelledby` 或 `aria-label`。面板可以包含文字、表单和操作按钮。

```html
<button class="btn" id="open-options" type="button">预览选项</button>
<div id="preview-options" aria-labelledby="options-title" hidden>
  <h2 class="ds-flyout-title" id="options-title">预览选项</h2>
  <p class="ds-flyout-content">调整当前预览的显示方式。</p>
  <div class="ds-flyout-actions">
    <button class="btn" type="button" data-flyout-close>关闭</button>
  </div>
</div>
```

```js
import { bindFlyout } from 'desktop-ui-kit/flyout';

const flyout = bindFlyout(document.querySelector('#open-options'),
  document.querySelector('#preview-options'), { placement: 'right' });
```

`placement` 可取 `top`、`right`、`bottom`（默认）或 `left`。空间不足时会尝试换边，必要时缩小面板并让内容在内部滚动。触发按钮滚出可见区域时，面板会自动关闭。

打开时焦点进入面板，可用 `autofocus` 指定初始控件。再次点击触发按钮、点击外部、把焦点移出面板和触发按钮、按 Esc 或点击带 `data-flyout-close` 的按钮即可关闭。面板内的上下文菜单打开时，按 Esc 会先关闭菜单，再按一次才关闭面板。按 Esc 或从面板内关闭时，焦点会回到触发按钮。

可调用 `flyout.open()`、`flyout.close()` 和 `flyout.destroy()`。离线 HTML 加载 `dist/flyout.browser.js` 后可调用 `DesktopUIKit.bindFlyout`。图库「菜单与弹层」页的浮出面板演示上、右、下、左四个方向。

## WinUI 3 风格的内联提示条（InfoBar）

在图库的「状态与反馈」中切换提示类型，可比较信息、成功、警告和错误四种提示条。关闭提示条后，点击「显示提示」可再次预览。

```js
import { createInfoBar } from 'desktop-ui-kit/info-bar';

const bar = createInfoBar({
  severity: 'info',
  title: '查找控件',
  message: '可以按名称或 CSS 类名筛选。',
  action: { label: '搜索控件', onClick: () => document.querySelector('#list-search').focus() },
  closable: true
});
document.querySelector('#lists').append(bar);
```

`severity` 可取 `info`（默认）、`success`、`warning` 或 `error`。标题、操作按钮和关闭按钮均可省略。用 `bar.setMessage(text)` 更新正文，用 `bar.hidden` 控制显隐。设置 `closable: true` 后，点击关闭按钮会隐藏提示条，并调用可选的 `onClose`，宿主可在这里恢复焦点。离线 HTML 加载 `dist/info-bar.browser.js` 后，通过 `DesktopUIKit.createInfoBar(...)` 创建组件并挂载到 `.ds-settings` 内。

## 轻提示（Toast）

轻提示适合「已复制」或「设置已保存」这类简短的操作反馈。它在窗口底部居中显示，随主题切换配色，播报消息时保持当前键盘焦点。同一窗口内的新消息会替换上一条，并重新计时。

轻提示从下方轻微上移并淡入。系统要求减少动态效果时直接显示。

```js
import { showToast } from 'desktop-ui-kit/toast';

showToast('已复制到剪贴板');
```

离线 HTML 加载 `dist/toast.browser.js` 后可调用 `DesktopUIKit.showToast(...)`。默认从当前焦点所在的 `.ds-settings` 继承主题，也可以传入 `{ root }` 指定组件根节点。提示默认显示 3 秒，可用 `{ duration: 5000 }` 指定毫秒数。如果窗口底部有操作栏，可在根节点设置 `--ds-toast-bottom` 调整距底部的距离。

在图库的「反馈与弹层 → 轻提示」里，可点击「模拟复制」或「模拟保存」试用。

## 表单错误与管理列表

字段校验失败时设置 `aria-invalid="true"`，显示带有 `field-error` 类的文字，并把它的 ID 加入输入控件的 `aria-describedby`。校验通过后隐藏错误文字，并从描述中移除它的 ID，保留日常填写提示。

列表使用 `.manage-list`，每个 `.manage-row` 中的 `.manage-main` 可以包含 `.manage-title` 和 `.manage-subtitle`，行末可以放操作按钮。用 `.manage-empty` 显示无数据或无匹配时的说明。搜索、筛选及批量操作由页面组合已有控件并安排布局。图库「页面组织」页的可筛选列表展示了按控件名称或类名搜索、无匹配结果的空状态，以及跳转到对应示例分组的行末操作。
