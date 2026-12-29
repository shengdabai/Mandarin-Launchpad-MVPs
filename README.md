# 中文起飞台 · Mandarin Field Lab

一组在浏览器运行的普通话练习微工具，不需要账号或后端。它不是完整课程，而是把海外成年学习者反复出现的十类失败点做成可点击、可记录、可导出 15 分钟训练卡的本地优先最小产品。

## 本机试用

从包含 [index.html](index.html) 的仓库根目录运行。预览只需要 Python 3，不用安装 Node 依赖。

```bash
python3 -m http.server --bind 127.0.0.1 4173
```

打开 `http://127.0.0.1:4173/`。先点 **Flow Decoder**，用内置 7 句语料试分块、揭示和听写；或直接进入 **Next 15** 选出最近失败的瓶颈生成 15 分钟闭环，并在 **Proof of Progress** 导出 JSON 备份或 Markdown/SVG 学习计划卡。使用文字练习不需要麦克风，只有进入 Tone Mirror 录音并主动开始时才需要授权。若端口已占用，另选端口并同步改访问地址；不要把本机预览服务对外开放。

## 验收测试

从仓库根目录运行语法检查与逻辑回归（无需安装依赖）：

```bash
npm run check
npm run test:unit
```

逻辑测试使用 Node.js 内置测试工具和真实 DOM 树模拟，覆盖安全 DOM 渲染（零 `innerHTML`）、`<dialog>` 证据弹窗焦点回归、CJK 输入法 `isComposing`/`keyCode 229` 保护、10 类 UI 状态（空态、加载、填充、部分完成、错误保留草稿、禁用原因、离线横幅、权限拒绝指引、大数据搜索分页、`sessionStorage` 草稿恢复）、`zturnsgo.com` 瓶颈 UTM 分流与 Markdown/SVG 导出，以及录音/语音竞态清理。

浏览器端到端冒烟测试需 Playwright 与 Chromium，并先启动本地 HTTP 服务：

```bash
npm ci --registry=https://registry.npmjs.org
npx --registry=https://registry.npmjs.org playwright install chromium
APP_URL=http://127.0.0.1:4173/ npm test
```

可通过 `CHROMIUM_EXECUTABLE`（或 `CHROME_PATH`）指定兼容 Chromium 可执行文件。默认执行 `npm test` **不写入** `qa/` 目录，保持工作区干净；如需刷新截图和 `qa/smoke-results.json`，传入 `--write-artifacts`：

```bash
APP_URL=http://127.0.0.1:4173/ node tests/smoke.cjs --write-artifacts
```

冒烟测试覆盖 `1440×1000`、`390×844` 与 `320×568` 全 11 路由零横向溢出、10 产品完成路径、证据弹窗、IME 保护、离线态、草稿恢复与零控制台/页面报错。

## 包含的 10 个产品

1. Flow Decoder — 调速、分块、听写与逐层揭示（7 条职场与日常语料）。
2. Tone Mirror — 声调轮廓、最小对立辨音、本地录音与回放（7 组对立词）。
3. Talk Rehearsal — 真实场景的 30 秒限时表达排练（6 个场景）。
4. Fixbook — 可搜索、可分页的个人纠错复用本（保留来源与原因）。
5. Sentence Forge — 中文句块重排与语序解释（7 道重组题）。
6. Hanzi Hooks — 部件记忆钩、易混字对比与主动回忆（7 组高频易混字）。
7. Content Bridge — 把用户自己的文本切成可读层级并提示低频字代理。
8. Context Cards — 从真实句子生成完形复习卡与本地间隔复习。
9. Next 15 — 根据短板生成 15 分钟闭环，并匹配 `zturnsgo.com` 进阶路径。
10. Proof of Progress — 记录能力证据，支持 JSON 备份及 Markdown / SVG 学习计划卡导出。

## 数据与隐私

- 学习记录保存在当前站点的浏览器 `localStorage`，未提交表单草稿保存在 `sessionStorage`，仅存于本机设备。
- 录音只保留在当前标签页内存，刷新页面后清除；应用不向后端上传文本、音频或学习记录。
- 语音播放使用浏览器提供的中文 `speechSynthesis` 语音；没有可用中文语音时明确提示，不以英文语音冒充。
- 点击外链（参考来源或 `zturnsgo.com`）时浏览器会以 `noopener noreferrer` 打开对应网站；联系邮箱：`tony@zturnsgo.com`。

## 证据边界

研究与排序见 [report-source.md](./report-source.md) 与应用内 **Evidence & limits** 弹窗。Reddit 完整评论树受访问策略限制，仅以公开搜索索引标题/摘要作为发现信号；Chinese-Forums、Stack Exchange 与应用页面提供可直接读取的补充证据。排序表示需求机会形状，尚未验证支付意愿。

## 目录结构

```text
.
├── index.html         # 静态应用入口、SEO/GEO 元数据、JSON-LD 与无障碍弹窗
├── app.js             # 10 个微工具的安全 DOM 渲染、IME 保护、10 类 UI 状态与本地存储
├── styles.css         # Cool Study Bench 设计令牌与 320px/390px/1440px 响应式样式
├── favicon.svg        # 站点图标
├── llms.txt           # GEO / AI 检索摘要
├── robots.txt         # 爬虫与站点地图声明
├── sitemap.xml        # 公开页面站点地图
├── package.json       # 检查与测试脚本配置
├── tests/             # 逻辑回归测试 (regression.cjs) 与 Playwright 多视口冒烟测试 (smoke.cjs)
├── qa/                # 验收截图、评审记录与测试结果
├── report-source.md   # 需求研究与产品排序依据
├── 索引.md            # 仓库文件索引
└── LICENSE            # MIT 开源许可证
```

## 许可证

本项目采用 [MIT License](LICENSE) 开源。
