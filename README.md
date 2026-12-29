# AgentStudio · Playground

一个像素风格（pixel / 8-bit 街机）的 Agent 交互演示界面。在浏览器中直接打开即可使用，无需构建，也无需联网。

## 这是什么

AgentStudio Playground 是一个复古街机 CRT 终端风格的交互原型：

- 左侧 **Roster** 挑选 Agent；
- 中间 **Console** 是对话控制台；
- 右侧 **Telemetry** 实时查看 tokens、延迟、温度等遥测。

所有「Agent 回复」均为前端本地模拟，用于演示界面与交互，不调用真实模型。

## 功能

- 四名像素精灵 Agent：PIXEL（通用）、CRT（代码）、ECHO（文案）、SPRITE（设计）
- 控制台对话：输入提问，回车或点击 **Send** 运行，带打字机效果与闪烁光标
- 遥测面板：token 计数、延迟、温度滑杆、模型名
- 街机细节：扫描线、CRT 光晕、像素边框、16×16 精灵、状态 LED
- 键盘操作：`↑` `↓` 选择 Agent，回车运行，`Esc` 清空输入
- 无障碍：支持键盘焦点、`prefers-reduced-motion`

## 运行

直接双击 `index.html`，或用任意静态服务器：

```bash
python3 -m http.server 8000
```

然后访问 <http://localhost:8000>。

## 文件结构

- `index.html` — 页面结构
- `style.css` — 像素设计系统与样式
- `app.js` — 精灵渲染、对话与遥测逻辑

## 技术说明

- 纯原生 HTML / CSS / JS，零依赖
- 精灵使用 16×16 像素画布 + `image-rendering: pixelated` 渲染
- 全部为本地模拟数据，不请求任何网络资源
