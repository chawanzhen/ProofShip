# ProofShip · 交付包验收

**[在线验收 Knolo 自己](https://chawanzhen.github.io/ProofShip/)**　三个版本都能读取各自写出的记录。换成同一条 6.2.6 的 V4 Cortex 记录后，6.2.6 通过、6.2.7 拦截、6.2.8 再次通过。浏览器会实际运行这三个 npm 包。选择 Fresh example 可现场生成新记录，改动问题后再点 Restore 就能做对照。此实验复现 [revfactory 在 Knolo #2700 记录和修复的历史问题](https://github.com/HiveForensics-AI/knolo-core/pull/2700)。[本地复现和接入说明](lab/README.md)

**本地参赛预览**　双击 [index.html](index.html) 查看英文演示。在项目根目录使用 Node.js 24.15.0 和 npm，按[两条复现命令](README.md#verify-locally)核对四份回执、七个已保存场景，并重新挂载运行时知识包。演示中的真实包交接记录来自 0.9.0。复核程序使用 0.15.1，不执行两个目标包，也不直接授权发布。

**0.15 · 自动发现下游项目和追踪跨函数参数**　运行 `learn` 时加上 `--discover archives --report learning.json`，可从本地 npm 归档中选出依赖基线版本的项目。追踪器会沿局部函数传递字面量，独立参考实现可按文档计算部分数学与文本操作的答案。[查看联网收集、离线学习和证据边界](docs/diff.md#discover-downstream-archives)。

**0.14 · 从真实下游调用生成验收用例**　[通过已核验的 npm 包学习用法](docs/diff.md#learn-from-pinned-downstream-projects)，同时尝试参数之间的边界关系。[复核结果](docs/handoff.md#read-the-risk-summary)会区分加载失败、明确判错、兼容性变化和证据不足。

独立预期可以用来判错，旧值快照只能用来检查兼容性。新版对只有一个文档示例的简单函数增加了有条件的放行路径。请保留业务专用测试，动态学习仅限可信且没有副作用的工具包。[查看放行条件与限制](integrations/README.zh-CN.md#自动生成必测行为)

**0.10 · 自动生成必测行为**　用 `learn` 从旧包文档和两次独立运行中生成可冻结的用例。旧版返回值发生变化会提示复核，文档本身也可能已经过时。[用法和限制](integrations/README.zh-CN.md#自动生成必测行为)

在同一批 50 个新项目上，至少有一个可比较精确用例的项目从 12 个增至 21 个。其中有独立预期的仍为 12 个。72 个经独立调用证实的注入故障中检出 17 个，单个输入才触发的 36 个只检出 1 个。关键边界仍需专门验收。

**0.9 · 漏测也要拦下**　[打开中英文交互演示](examples/handoff/index.html) · [证据核验](docs/handoff.md) · [重新执行目标包](examples/handoff/README.md) · [中文接入](integrations/README.zh-CN.md)

打开演示后可切换中文。依次比较遗漏关键用例、真实原包和同一套件下的本地修复版。使用 Node 24 运行 `npm --prefix knolo ci --ignore-scripts --no-audit --no-fund`，再运行 `node examples/handoff/verify.mjs` 可核对七个保存的情景。原包出现 FAILED 符合预期。程序核对通过后退出 0，不会执行目标包。

发送方执行冻结用例并封存证据，复核方重新验证 Knolo 发布策略、独立执行并核对整份结果。两个真实 npm 原包都被拦截，本地修复副本均获放行。只有导出检查的套件现在返回 `EXPORT_ONLY`，行为仍未验证。已解析的显式预期优先于推导规则。

**0.7 自动推导验收规则**　旧版文档说“关闭这个选项后只删行注释”，那么块注释就应该保留。`generate` 会为这类明确承诺生成有预期值、能追溯到原文的用例。审阅后用 `baseline` 和 `diff` 验收。遇到可独立复现的返回值错误，`reproduce` 会用两个干净环境确认，尝试缩短适用的输入，并导出独立 Node 脚本。只有生成环节不运行被测包，执行验收和复现时请使用可信归档。[规则与限制](docs/diff.md) · [中文接入](integrations/README.zh-CN.md#生成用例与版本差分)

**0.6 基线自检**　先让同一份用例在两个干净的消费项目里跑旧包，查出不稳定、文档冲突和只测加载等情况。差分会自动复查基线，保留对象方法的调用方式，识别同步函数改为返回 Promise。升级后请重新生成并审阅旧用例。[使用方法](docs/diff.md) · [复跑四组历史故障](examples/runtime/README.md)

**0.5 生成用例与版本差分**　从旧版 README、类型声明和入口生成可审阅的用例，同一份输入分别跑两个归档。能区分旧调用失效、返回值变化、两版都违反文档和证据不足。[中文接入](integrations/README.zh-CN.md#生成用例与版本差分) · [20 组盲测与复跑方法](examples/blind/README.md)

**0.4 运行时验收**　文件齐全，装进别人的项目能用吗？用 Node 24 从干净目录按包名加载已审查的成品，检查公开导出、调用和返回值。默认关闭，只适用于可信且不依赖其他运行包的 npm 归档。[中文接入方法](integrations/README.zh-CN.md#运行时验收) · [8 份真实发行包](examples/runtime/README.md)

**0.3 发布前验收**　在 ProofShip 目录执行 `node scripts/connect.mjs "项目目录"`。这会加入项目级 GitHub Action、Codex 和 Claude Code 技能，不会修改发布流程。参照[接入指南](integrations/README.zh-CN.md)把检查放进发布任务。[三个源码实测](examples/preflight/README.md) · [39 份开源包回放](examples/field/README.md)

**拖放验包**　安装根目录依赖后，双击 Windows 的 [Open-ProofShip.cmd](Open-ProofShip.cmd)，或运行 `npm start`。把 npm 的 .tgz 拖到本机页面，它会按包内声明检查入口文件。ZIP 和 Python wheel 需要填写预期路径。可导出 JSON，按 Ctrl+C 关闭服务。[检查器说明](docs/inspection.md)

装好根目录和 knolo 的依赖后，运行 `npm run --silent gate`。它测试并打包 ProofShip，自查包内必需文件，再用 Knolo 的 release 规则核对交付物。没有发布动作。只检查文件存在的 `PRESENT` 不能替代正式验收的 `PASS`。

本地测试全过，发出去的 ZIP 里却装着上周的网页。ProofShip 可以在交付前拦下这类错误，列出装错、漏装和多装的文件。还可以区分“内容确实不一致”和“缺少足够的测试记录”。

**先看演示**　下载后双击 [showcase/index.html](showcase/index.html)，无需联网或安装。先看“错装旧版”，再选“缺少测试”，在右侧切换“预览”和“发布”。页面回放本地实测记录。要验自己的文件，请用命令行。

| 样例 | 实际情况 | 预览 | 发布 |
|---|---|---|---|
| 错装旧版 | 12 项源码测试通过，旧网页把字幕提前了 450 毫秒 | 不符 | 不符 |
| 缺少测试 | 文件正确，缺少运行成品的测试记录 | 可预览 | 证据不足 |
| 已验证版本 | 同一份 ZIP，具备成品测试记录 | 通过 | 通过 |
| 重新压缩 | ZIP 整体摘要改变，内部文件路径和内容一致 | 通过 | 通过 |

## 在本机复现

推荐 Node.js 24 和 npm。在项目根目录执行。首次安装需要获取依赖，安装后可离线运行。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run demo
```

默认规则直接要求源码和成品测试。需要回放 Knolo 规则时，再执行以下命令。

```sh
npm --prefix knolo ci --ignore-scripts --no-audit --no-fund
npm --prefix knolo test
npm --prefix knolo run --silent verify
npm run demo -- --knolo --keep
```

最后一条会输出样例目录，里面有四个真实 ZIP 和两次独立构建的记录。演示脚本会核对所有预期结果，所以看到预期的 `MISMATCH` 属于演示成功。单独验收时，不通过会返回非零退出码。

## 接入日常交付

- **能从源码重复生成相同文件**　参考 [示例配置](proofship.json)，声明输入文件、测试命令、构建命令和成品测试命令。`{out}` 代表本次新建的输出目录。
- **只能保留当时那一版**　先用 `record` 构建，把返回的 `pin` 另存到可信位置。对外打包 `payload` 目录里的内容。验收方用 `check` 读取证据、核对输入和交付包。不可只从收到的证据文件现算一个摘要来信任它。
- **想直接试其他项目**　[Python 菜单示例](examples/python-site/README.md) 会模拟菜单错价和资源缺失，包含中文文件名。用 `python -B examples/python-site/verify.py` 可复现十次命令行调用。

```sh
node bin/proofship.mjs rebuild delivery.zip --recipe proofship.json --json
node bin/proofship.mjs record review-run
node bin/proofship.mjs check delivery.zip --evidence review-run/evidence.json --pin SAVED_PIN --json
```

把示意文件和 `SAVED_PIN` 换成实际路径与独立保存的摘要。退出码 0 表示检查通过或记录成功，1 表示有差异，2 表示执行或格式错误，3 表示证据不足。自动发布时还需核实返回的 `verdict` 为 `PASS`，且使用了预定规则。

`record` 和 `rebuild` 会以当前用户权限执行配置里的命令，只能用于可信项目。`check` 不运行配置命令或压缩包中的代码。验收范围限于声明的输入、所执行的测试和文件路径及内容。它不能证明作者身份、保证测试覆盖率，也不比较权限位。

## 让 ProofShip 验收自己

安装好两组依赖和 Chrome 后，运行 `node scripts/showcase.mjs --verify` 重新生成四种情况并对照浏览器测量结果，再运行 `npm run selfcheck`。后者在空目录生成新网页，在六种宽度下用中英文检查交互，最后按发布规则核对原网页。使用 Edge 时可在 PowerShell 先执行 `$env:PROOFSHIP_BROWSER='msedge'`。

[完整命令和信任边界](docs/usage.md) · [支持的 ZIP 类型](docs/payload.md) · [Knolo 规则、回执和复现方法](knolo/README.md) · [英文首页](README.md)

项目由 AI 辅助开发，字幕演示使用合成数据，开源包实测使用公开发行版。源码和自编规则采用 [Apache-2.0](LICENSE)。[打包依赖的许可说明](dist/THIRD-PARTY.txt)
