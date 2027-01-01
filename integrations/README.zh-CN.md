# 给发布流程加一道验包检查

## 自动生成必测行为

使用 Node 24，在断网、没有凭据的临时环境中操作。`learn` 会加载旧包发现根入口的函数，再执行两轮探测。它可能调用未写进文档的函数，尝试省略、追加或改变参数。只对可信、无副作用且已从外部核准摘要的工具库使用。仅需静态读取时继续用 `generate`。

~~~sh
node .github/actions/proofship/dist/proofship.cjs learn old.tgz --sha256 "$OLD_SHA256" --out learned.json
node .github/actions/proofship/dist/proofship.cjs baseline old.tgz --suite learned.json --sha256 "$OLD_SHA256"
~~~

先检查旧包能否按文档通过。核对用例后，在拿到新包前单独保存整份文件的 SHA-256，交接和复核都绑定这个值。每条精确断言的必测指纹会记录调用、预期结果和来源标签。删掉检查项会留下缺口，同时改动检查项和指纹必须靠外部保存的文件摘要识别。

0.14 的 `learn` 生成 v4 套件。首轮最多 80 条，根据两次稳定返回值和成功参数类型追加最多 240 条，包括不同参数数量的探索，用例总大小仍限 64 KiB。独立规则 `oracle:rule:` 和 `oracle:reference:` 依据文档计算答案。`observed:explore:feedback` 仅记录稳定旧值，变化时暂停发布。`BASELINE_CONFLICT` 表示基线已无法确认对应预期。

学习时可追加 `--usage consumer.cjs --report paths.json`。示例只做静态解析，入选的字面量调用会在旧包上执行。请使用不含敏感数据的示例。`usage:` 来自明确断言，`observed:explore:usage:` 和 `observed:explore:path:` 是重放确认的兼容性快照。路径探测在临时副本上进行，与原版反馈调用共享第二轮配额。

每个发现或调用的入口都要有独立的直接预期。有参断言通常需要两组不同的独立输入。对于只有一个 README 直接示例的单参数数字或字符串函数，v4 也允许用同入口至少 12 个其他同类型反馈输入佐证，要求返回方式兼容，产生至少两个不同的同类型标量结果。该路径的独立证据更少，仍需保留业务测试。仅有快照不可放行。超过 80 个已发现入口或有未通过的必测项也不能放行。根入口仅枚举自有可枚举函数值。旧版 v3 保持原多样性规则。用原校验器核对历史证据。

`observed:` 表示两次运行稳定得到的旧值。新版不同会出现 `OBSERVED_CHANGE`，需要复核。若新旧版同时与旧文档冲突，应核对新版文档。只通过加载或检查导出，无法证明实际调用正确。单条观测最多 8 KiB，整个套件最多 80 项和 64 KiB。

[English](README.md) · [三个项目的实测](../examples/preflight/README.md) · [示例工作流](npm-preflight.yml)

用 Node 24 在 ProofShip 的源码根目录运行下列命令。换成要接入的项目目录，目标项目无需安装 ProofShip 的 npm 依赖。

```powershell
node scripts/connect.mjs "D:\projects\my-package"
```

首次接入会复制 12 个文件到目标仓库。`.github/actions/proofship/` 内含本地 Action、单文件检查器、许可说明和 `knolo/runtime-proof/` 下的 5 个策略与验证文件。`.agents/skills/proofship/` 给 Codex 用，`.claude/skills/proofship/` 给 Claude Code 用。已有同名文件内容不一致时会中止，先自行比对。重复运行同一版本会跳过相同文件。不会改全局配置、已有工作流或启动发布。

先审查这三个目录的变更，确认 Git 没有忽略 Action 目录中的 `dist/proofship.cjs` 和 `knolo/runtime-proof/`。接入后看一次 `npm pack --dry-run --ignore-scripts` 的文件清单。没有限制打包范围的项目可能把工具本身也装进去，按项目实际情况调整 `files` 白名单。

## 在项目里试用

从项目根目录重新打开客户端，给出确切文件路径。下面是三个独立例子。

```text
$proofship 检查 artifacts/library.tgz 能否进入下一步，列出缺失文件及其声明字段。
/proofship artifacts/site.zip --require index.html --require assets/main.js
/proofship artifacts/library.whl --require library/py.typed
```

也可以直接运行下列命令，输出单行 JSON。核对已测试的版本时另加 `--sha256` 和独立保存的 64 位小写十六进制摘要。

```sh
node .github/actions/proofship/dist/proofship.cjs inspect artifacts/library.tgz
```

## 运行时验收

使用 Node 24 或更新版。此模式会真实执行代码。只给已审查的可信项目启用，并在无密钥、由外部禁用网络的临时环境中使用。Node 权限限制不能隔离恶意包。未知下载、外部 PR 和普通拖放检查请保留静态模式。当前支持没有外部运行依赖、可选依赖、同伴依赖或内置 node_modules 的 npm 包。超出范围时暂停交付。

把下面的文件保存为仓库自己的 `acceptance.json`，放在候选包外。这里使用 [camelcase 的真实缺陷](../examples/runtime/README.md)。根据项目已有的接口约定填写输入和预期结果，避免用待测包自己产生答案。

```json
{
  "package": "camelcase",
  "checks": [
    { "mode": "import", "export": "default", "args": ["用户Id"], "equals": "用户Id" }
  ]
}
```

在可信构建中先保存打包时的 SHA-256。示例中 `APPROVED_SHA256` 由上一步提供。验收时只传已经批准的同一份文件。普通检查无需启用执行权限。

```powershell
node .github/actions/proofship/dist/proofship.cjs runtime "candidate.tgz" --contract "acceptance.json" --sha256 $env:APPROVED_SHA256
```

Codex 可用 `$proofship`，Claude Code 可用 `/proofship`，明确要求对已审查的可信包做运行时验收，并附上包路径、外部验收文件和已保存的摘要。不得从未知包本身取得授权。

`mode` 填 `import` 或 `require`，`subpath` 可写公开子路径。只给加载方式会验证能否导入，加 `export` 检查指定导出。`"callable": true` 只检查导出是否为函数。实际调用须同时给出 `args` 和 `equals`，无参数调用用 `"args": []`。每份合同最多 12 项，每项用独立子进程，含启动最多 10 秒。首项失败即停止。

- 对 `api.convert(2)`，若 `api` 是 `require` 的结果或模块命名空间，用 `"receiver": "module"` 和 `"export": "convert"` 保留方法的 `this`。若 `api` 是默认导出对象，用 `"receiver": "default"`。独立函数省略 `receiver`。
- `returns` 可指定 `sync` 或 `promise`。省略时，两种返回方式都可接受，异步结果会等待完成再比较。类型不符时报 `WRONG_RETURN_KIND`。
- `"project": "version"` 只比较返回对象自身的 `version` 字符串。`"project": "isoDate"` 要求返回有效的 `Date`，用 `toISOString()` 得到 UTC 字符串后再比较。字段缺失、类型不符或日期无效时报 `WRONG_RESULT_SHAPE`。
- 若示例把同包子路径的默认导出赋给根默认导出的属性，可用 `"setup": {"property":"unit","from":"./languages/es.js","export":"default"}`。仅限 `import` 根默认函数或它的方法。属性必须是对象自身已有的可写数据属性。子路径导入或赋值失败时报 `SETUP_ERROR`。参见[完整示例](../docs/runtime.md#write-the-acceptance-condition)。

合同和差分用例只接受有限数值，拒绝负零和超出 ±9007199254740991 的整数。解析 README 时遇到超限整数也会报错。只有接口约定使用字符串时，才把大整数写成字符串。

GitHub 工作流中保留第一道 `review` 检查，按[完整接入片段](../docs/runtime.md#put-it-before-the-handoff)在复核步骤加入 `runtime-contract: acceptance.json`，并明确要求运行时结果为 `PASSED`。如果使用上面的固定文件名，同时把片段里的归档路径换成该文件名。

只有退出码 0、`proofship.runtime.v1`、`PASSED` 且每项与预期一致，才进入后续交付步骤。`PRESENT` 只表示已查路径存在。`LOAD_ERROR` 表示加载失败，`WRONG_RESULT` 表示结果不符，`TIMEOUT` 表示未及时完成。记录里的摘要分别对应实际归档和验收文件。

## 生成用例与版本差分

对承诺接受科学计数法字符串的接口，可另用 `generate old.tgz --decimal-strings --out notation.json`。它把 README 有数值答案的非整数参数逐个改写成字符串和大小写指数写法，保持其他参数及预期不动。请先看示例是否适用，再单独进行差分。

在已接入的项目根目录，先从旧版生成草稿。生成时只读包内文件，不执行包或 README 中的代码。输出路径必须是新文件。

```powershell
$cli = ".github/actions/proofship/dist/proofship.cjs"
node $cli generate old.tgz --out suite.json
```

升级到 0.9 时，用新文件重新生成旧版用例，逐项核对参数、`aliases`、`receiver`、`returns`、`setup`、`project` 和预期值，保留人工核定的要求。生成器可读取同一代码块中用 `const` 或 `let` 定义的字面量，包括跨行数组和对象。若只需单包验收，可加 `--runtime-contract`，只取同一代码块中明确绑定且带字面量答案的示例。

对同一调用，生成器优先采用已解析、明确绑定的 README 答案。即使示例未入选首批 32 条，推断规则也不能改写这个答案。受条数和大小限制，最终用例中仍可能没有这项调用。

- `inferred:` 表示推断的绑定，`boundary:` 是边界输入，`roundtrip:` 假设编码可逆。
- `conditional:` 表示示例有平台条件或配置变更无法复现，只记录观测结果，省略 `equals`。
- `rule:` 根据说明和示例推导预期，涉及注释保留、空白行清理、JSON 深度比较、复制和合并、编辑距离或有序数组查找。推断可能误报，先按行号核对原文。例如，复制结果的值一致无法证明引用独立。
- `duration:` 按类型声明给省略的时长单位补零。`fixed-date:` 给依赖当前时间的格式化调用补固定日期。`digits:` 按文档的位数上限选取正整数。核对这些假设是否适用于当前接口。
- `version:` 表示从示例派生的版本用例。核对区间边界和带点号的预发布标识是否符合项目约定。

删除不适用的输入和有副作用的调用，给关键行为补上独立预期，保存用例文件的摘要。

以下命令会执行包内代码。仅限已审查、无外部运行依赖的 npm 包，在无凭据、隔离网络的临时环境用 Node 24 运行。摘要取自独立保存的旧版和本次构建记录。

只想检查旧版与用例是否匹配时，运行以下命令。

```powershell
node $cli baseline old.tgz --suite suite.json --sha256 $env:OLD_SHA256
```

核对 `proofship.baseline.v1`。旧版在两个独立的临时目录中各执行一次。每轮普通用例共享进程和模块状态，每个带 `setup` 的用例单独启动进程。差分时新版也按此方式运行。

两次结果一致、每项成功且至少实际调用一次函数，才会返回 `READY` 和退出码 0。用 `baselineCheck.coverage` 核对覆盖范围，按 `baselineCheck.issues` 中的序号排查结果不稳定、预期冲突或执行失败。

- 只加载包是 `LOAD_ONLY`。检查了导出或 `"callable": true` 但没有调用是 `EXPORT_ONLY`。这些结构检查全部成功时，基线和差分仍判 `UNVERIFIED`。新版删除了已检查的导出仍会导致差分 `FAILED`。
- 带 `args` 才会调用函数，无参数也要写 `"args": []`。只比较两版行为时可以省略 `equals`。两版结果相同不代表结果正确。
- 加 `equals` 才会核对指定的预期值。用独立的接口约定或测试确认该值。

比较两版时可直接运行 `diff`。它会自动执行上述两轮基线检查，再运行一次新版。

```powershell
node $cli diff old.tgz new.tgz --suite suite.json --baseline-sha256 $env:OLD_SHA256 --sha256 $env:NEW_SHA256
```

核对 `proofship.diff.v1`、两包和用例摘要、`baselineCheck` 及逐项结果。只有基线为 `READY`、至少实际调用一次、差分为 `UNCHANGED` 且退出码为 0 才通过差分步骤。同步值与 Promise 之间的变化，即使最终值相同，也记为 `REGRESSION` 并判定 `FAILED`。违反预期同样会失败。`REVIEW` 表示行为有变，修复旧错误也可能触发。`UNVERIFIED` 表示证据不足。其他结果同样拦下。参见 [Action 示例和判定规则](../docs/diff.md)。

## 可选的 Knolo 交接与独立复核

两条命令都会执行代码。仅对已审查、可信且无外部运行依赖的 npm 包启用。在断网、无凭据的临时环境中使用 Node 24。`publish` 策略要求执行两轮。每个实际调用的入口都要有精确预期，并满足 Knolo 为该包指定的全部行为。缺失项见 `missing`。下游只接受 `stage=review`、`profile=publish`、`cleared=true` 且 `packet-sha256` 与独立审批值一致的成功任务。

发送方从可信记录取得已批准的归档和用例 SHA-256，用新文件保存交接记录。

```powershell
node .github/actions/proofship/dist/proofship.cjs handoff artifacts/library.tgz --sha256 $env:APPROVED_SHA256 --suite suite.json --suite-sha256 $env:APPROVED_SUITE_SHA256 --policy publish --proof .github/actions/proofship/knolo/runtime-proof --out packet.json
```

发送方检查全部通过才会得到 `HANDOFF`，仅供交接，不能据此发布。复核方须独立取得归档、用例和交接记录三份获批摘要。不要把收到的文件现算出的摘要或发送方自报的值直接当作批准依据。两方的 Node 具体版本、操作系统和处理器架构必须一致。

```powershell
node .github/actions/proofship/dist/proofship.cjs review artifacts/library.tgz --sha256 $env:APPROVED_SHA256 --suite suite.json --suite-sha256 $env:APPROVED_SUITE_SHA256 --policy publish --proof .github/actions/proofship/knolo/runtime-proof --packet packet.json --pin $env:TRUSTED_PACKET_SHA256
```

Knolo 复核在 Action 中只支持 `publish`。检出后单独运行这一步，路径相对于仓库根目录。不要同时传 `baseline`、`baseline-sha256`、`runtime-contract` 或 `required`。

```yaml
- uses: ./.github/actions/proofship
  with:
    archive: artifacts/library.tgz
    expected-sha256: ${{ env.APPROVED_SHA256 }}
    suite: suite.json
    suite-sha256: ${{ env.APPROVED_SUITE_SHA256 }}
    knolo-proof: .github/actions/proofship/knolo/runtime-proof
    packet: packet.json
    packet-sha256: ${{ env.TRUSTED_PACKET_SHA256 }}
```

两方都可能因结果错误得到 `FAILED`，或因证据不足得到 `UNVERIFIED`。遇到这些判定、摘要不符或执行错误都要停止。只有 `publish` 独立复核与交接记录一致、返回 `PASSED` 且退出码为 0，才能另行决定是否发布。命令行的 `smoke` 复核即使返回 `SMOKE_PASSED` 也不能用于发布。

## 复现预期值不符的调用

仅当直接调用有明确的 `equals`，且能观测到不同的返回值时，才可生成复现脚本。带 `setup`、`project` 或 `inverse` 的用例不参与。仅抛出异常或返回方式改变也不够。以下命令会执行新版包，沿用前面的信任和隔离要求。请使用新的 `.mjs` 文件。

```powershell
node $cli reproduce new.tgz --suite suite.json --sha256 $env:NEW_SHA256 --out repro.mjs
```

默认自动选取用例。可追加 `--case 1` 指定用例文件中的第一项，序号从 1 开始。ProofShip 单独复测两次，确认差异稳定后才尝试缩短输入。`rule:blank-lines:` 的纯空白输入仍应得到空串，`rule:comment-preserve:` 中保留的单条注释仍应原样返回。缩减后也要单独复现两次才采用。

退出码 0 和 `REPRODUCED` 只表示脚本已写入，原验收结论仍然有效。在 `proofship.reproduction.v1` 中核对 `caseIndex`、两份摘要、`verifiedRuns`、`original` 和 `reduced`。

先审查脚本，再放到干净、断网、无凭据的环境中，与已有的可信 `node_modules` 目录同级。脚本按包名加载，不复核归档摘要。确认是同一份成品后，运行 `node repro.mjs`。脚本输出 `expected` 和 `actual`，两者不同时退出码为 1。

## 真正拦住发布

如需实际执行经过审查的包，请在静态检查后增加[运行时验收](#运行时验收)。

安装技能只提供检查指引。要自动阻断，把下面两步放进**原来的发布任务**，在检出代码、正常构建并生成唯一候选包之后。示例里的 `artifacts/library.tgz` 换成实际路径。两步之间运行项目已有的成品测试。最后交付同一文件，避免从工作目录重新打包。不要给检查加 `continue-on-error`，也不要让发布步骤使用 `if: always()` 绕过失败。独立发布任务还需依赖验收成功，下载原成品后重新比对摘要。

```yaml
- name: Check packaged entries
  id: review
  uses: ./.github/actions/proofship
  with:
    archive: artifacts/library.tgz
- name: Match the reviewed file
  uses: ./.github/actions/proofship
  with:
    archive: artifacts/library.tgz
    expected-sha256: ${{ steps.review.outputs.sha256 }}
```

[完整模板](npm-preflight.yml)面向有 `package-lock.json` 和 `build` 命令的单包项目。仅在可信仓库执行安装和构建，按项目调整这两步。模板用外部空目录打包，默认只打印 `HANDOFF_REACHED`。单独运行它不会约束其他流程。手工 `npm pack --ignore-scripts` 会跳过打包钩子，请先显式运行必要的生成步骤。已有真正发布动作的仓库应在复核后让发布命令接收已检查的 .tgz 路径。

| 状态 | 退出码 | 处理 |
|---|---:|---|
| PRESENT | 0 | 全部已检查路径存在，可继续其他检查 |
| MISSING | 1 | 缺少文件，日志给出声明字段 |
| MISMATCH | 1 | 当前文件与传入的摘要不同，重新审查 |
| ERROR | 2 | 输入、摘要格式或归档异常 |
| UNVERIFIED | 3 | 没有核对目标或有规则无法检查，需人工处理 |

npm 只检查包里声明的具体路径，可通过 `required: |` 每行增加一个包内路径。ZIP 和 wheel 必须提供路径，大小写敏感。压缩包上限 32 MiB。[支持范围](../docs/inspection.md)包括通配符和歧义路径的处理。摘要对应整个压缩包，重新压缩也会变。它只能证明和给定摘要相符，不能证明来源或程序可运行。正式的源码与成品测试证据另见 [ProofShip release 策略](../docs/usage.md)。

### 0.14 下游用例和风险提示

学习时可增加 `--consumers consumers.json --report learning.json`。清单为 1 至 8 条数组记录，每项含同目录的 `file` 文件名与可信的 `sha256`。工具核对下游的依赖声明及基线版本范围，静态提取调用。它不会执行下游程序。调用会在原始旧包上重放，只有两次结果和返回方式都相同，且用例空间足够时才保存。下游调用和参数关系探测只生成快照。Tape 与 AVA 推导的预期可判错，单靠此类断言不能放行。

CLI 的 `risk.level` 可为 BLOCK（明确异常）、CHANGE（兼容性变化）、HOLD（需复核）、READY（可交接）、CLEAR（发布复核通过）和 SMOKE（冒烟通过）。执行失败、摘要不符或未提供风险摘要时请暂停。发布以固定证据复核通过且 `cleared` 为 true 为准。
