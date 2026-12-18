# 中文起飞台 · 10 个最小 MVP

一组在浏览器运行的普通话练习工具，不需要账号或后端。它不是完整课程，而是把海外学习者反复出现的十类失败点做成可点击、可记录、可验证的最小产品。

## 本机试用

从包含 [index.html](index.html) 的仓库根目录运行。预览只需要 Python 3，不用安装 Node 依赖。

```bash
python3 -m http.server --bind 127.0.0.1 4173
```

打开 `http://127.0.0.1:4173/`。先点 **Flow Decoder**，用内置样例试分块、揭示和听写。使用文字练习不需要麦克风，只有进入录音功能并主动开始时才需要授权。若端口已占用，另选端口并同步改访问地址。不要把这个本机预览服务对外开放。

## 验收测试

用 Node.js 24 从仓库根目录运行语法检查和逻辑回归，无需安装依赖。

```bash
npm run check
npm run test:unit
```

逻辑测试使用 Node.js 内置测试工具和事件模拟，覆盖路由清理、表单空格输入、正常保存、汉字释义判断，以及录音授权延迟、连续点击、启动/停止失败、旧回调隔离、切题/离页释放、空录音、回放失败与过期语音取消。所有媒体接口均使用模拟实现，不会访问真实麦克风或外部接口；测试不验证浏览器 DOM、排版或设备兼容性。

浏览器复验还需检查：等待麦克风授权时离开并返回页面、录音时自动切题、录音完成后的连续回放、授权拒绝后重试，以及离开页面后麦克风指示灯和语音播放是否停止。单元测试通过不能代替这些设备检查。

浏览器测试另需 Playwright 与 Chromium，并需先在另一个终端启动上面的 HTTP 服务。默认使用 Playwright 的 Chromium；可通过 `CHROME_PATH` 指定兼容的 Chromium。测试覆盖 11 个路由、10 个产品完成路径、错误输入、数据重载持久化、桌面/移动溢出、控制台与网络失败。

项目已包含依赖锁文件和 Playwright 开发依赖。全新环境先安装固定依赖和对应 Chromium：

```bash
npm ci --registry=https://registry.npmjs.org
npx --registry=https://registry.npmjs.org playwright install chromium
APP_URL=http://127.0.0.1:4173/ npm test
```

若换了端口，改用相同的 `APP_URL`。浏览器测试会写入 [qa/](qa/) 的截图和结果，使用可弃副本或先备份。不要把已有的 [smoke-results.json](qa/smoke-results.json) 当作本轮验收结果。

## 包含的 10 个产品

1. Flow Decoder — 调速、分块、听写与逐层揭示。
2. Tone Mirror — 声调轮廓、辨音、录音和回放。
3. Talk Rehearsal — 真实场景的限时表达排练。
4. Fixbook — 把真实纠错变成可回忆的个人错误库。
5. Sentence Forge — 中文句块重排与结构解释。
6. Hanzi Hooks — 部件、易混字与主动回忆。
7. Content Bridge — 把用户自己的文本切成可读层级。
8. Context Cards — 从真实句子生成完形复习卡。
9. Next 15 — 根据短板生成 15 分钟训练。
10. Proof of Progress — 记录能力证据而不是空 streak。

## 数据与隐私

- 应用将学习记录保存在当前站点的浏览器 `localStorage` 中。更换浏览器配置文件、主机名或端口，不会看到原站点的记录。清除该站点数据会移除本地记录。
- 录音只保留在当前浏览器内存，刷新页面后不会保留。应用代码不向后端上传文本、音频或学习记录。
- 语音播放使用浏览器提供的中文 `speechSynthesis` 语音。代码不限定为离线语音，声音与服务行为取决于浏览器和系统。没有可用中文语音时，应用会提示而不是用其他语言代读。
- 打开引用的外部来源时，浏览器会访问对应网站。

## 证据边界

研究与排序见 [report-source.md](./report-source.md)。Reddit 完整评论树受访问策略限制，本项目只把搜索索引中的公开标题/摘要当作发现信号；Chinese-Forums、Stack Exchange 与应用页面提供可直接读取的补充证据。排序尚未验证支付意愿。

## 目录结构

```text
.
├── index.html         # 静态应用入口
├── app.js             # 10 个练习微工具的路由、逻辑与本地存储
├── styles.css         # 页面样式
├── favicon.svg        # 站点图标
├── package.json       # 检查与测试脚本配置
├── tests/             # 逻辑回归测试 (regression.cjs) 与 Playwright 冒烟测试 (smoke.cjs)
├── qa/                # 历史验收截图、评审记录与测试结果
├── report-source.md   # 需求研究与产品排序依据
├── 索引.md            # 仓库文件索引
└── LICENSE            # MIT 开源许可证
```

## 许可证

本项目采用 [MIT License](LICENSE) 开源。
