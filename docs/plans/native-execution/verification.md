# 重写交付记录

本次只在隔离 Windows profile 验证。没有读取、恢复、运行旧 Auto Team 实现，也没有修改正在运行的 DSH、用户 profile、包版本或 Git 发布状态。完整验收口径仍见[验收矩阵](acceptance.md)；本页只记录实际证据。

## 后续功能：Web 状态栏并行度

Windows DSH `0.2.2-rc.5`：独立临时 Web profile 由官方管理器安装包含 `lib/client.js` 的制品。Chromium 实际加载插件，在本地根会话的原生 Dock 末端呈现并行度按钮；打开后显示开关默认关、两个阈值默认 0/8、当前运行数 0 和独立 O 标记，打开开关请求返回 HTTP 200 并更新界面。两个键盘滑块分别改为 1 和 7，保存并重开弹窗仍为 1/7。原生公开连接为两条精确 owner 路由，未使用兼容豁免或修改宿主；浏览器测试不调用外部模型。宿主逻辑另通过进程内实模块断言验证两个根互不影响、计数排除 idle 和其他根、开启后两侧提示及 Team/Goal 静默条件。未在现有用户 profile 部署，也未重跑 alpha 或其他平台的 Web 矩阵。

## 后续功能：标题栏并行度与贴边弹窗

在隔离的 Windows DSH `0.2.2-rc.5` Web profile 中安装候选包并使用 Chromium 验证：按钮位于原生标题动作列表末端、不在输入区；弹窗左边与按钮对齐、间距 6px、非模态，Esc 可关闭。写入限制开关和上下限保存回归通过。此处不代表已更新实际用户 profile。

## 后续功能：标题栏悬停与滑块布局

隔离 Chromium 对比：旧候选在悬停、关闭叉、两个滑块与轨道同高、开关在滑块下方四项断言失败；新候选四项通过。另验证鼠标从锚点移入小窗不会关闭、移出自动关闭、点击可固定、窗外点击及 Esc 可关闭、写入限制开关切换与设为 1/7 后重开保持。未更新用户 profile。

## 后续功能：根会话设置自动应用与重启恢复

隔离 Windows DSH Web：移除确认按钮后，键盘改为 1–7，再打开小窗仍为 1–7。结束宿主与浏览器，用同一 profile 重新启动并通过原生接口继续同一会话，设置接口返回 `enabled: true, restrictWrites: true, lower: 1, upper: 7, running: 0`。自动化测试覆盖新存储实例读取同一根 ID 和新 fork ID 使用默认值。原生会话日志不作为插件设置存储。

## 后续规则：指导文件不受写入检查约束

以当前会话工作目录为准，顶层 `AGENTS.md` 和 `.agents/` 下的文件不受 Auto Team 检查；官方链接检出存放区 `.agents/worktrees/` 不豁免。Windows rc.5 隔离 profile `instructions` 实测：Lead 可以原生写入和编辑指导文件，Worker 未建树前也可以；普通文件、嵌套的同名文件、`.agents/worktrees/` 和越界 junction 仍被拒绝；两个 Worker 创建自有工作树后正常写入和编辑。实测日志位于本机临时目录 `%LOCALAPPDATA%/Temp/dsh-autoteam-instructions-218b61`，`instructions01.stdout` 返回 `NATIVE_ACCEPTANCE_OK enforced f11`（退出 0）。下述 round3 记录是重写的历史基线，不含此后续例外。

## 宿主与制品

- **宿主：**安装版 DSH Next 2.0.24-next 的无界面 CLI 实际报告 `0.2.2-rc.5`，对应官方发行标签 `9c2670d3bce5275e0d1610272958121af87787bb`。由 Electron 的 Node 模式执行官方桌面 CLI，未打开另一套 GUI。载体 EXE SHA256 `37B45397EEC580D32C8BE1355E2065E01A83FA4C946749CB1D0ACEFCA94CF3D8`；ASAR SHA256 `3BCCF05A97AEB6BED3C3CC7EBE958533C0E6E4AFA6C902D274776B572411AEFA`。
- **隔离：**临时 DSH home 下的 `rc5pack` headless profile，用确定性 LLM 夹具、临时 Git 检出和原生 Team/Goal/工作树 provider。关闭默认外部模型；没有使用实际用户凭证或发付费请求。Windows 测试使用宿主默认 workspace-write，不请求权限放宽。
- **制品：**现行包版本 `@oh-my-dsh/auto-team@0.1.5`；最终候选 tarball SHA256 `6233BDD1CBC9C46D5E169D672B5514F22D456EE832F8693F48233792ECC521EC`。从该 tarball 用宿主插件管理命令安装成功；有效配置按 `worktree → tool-worktree → auto-team` 排列，保留 `message: auto-team loaded`。
- **工具链：**公开 registry 提供本次引用的 DSH `0.2.2-rc.5` packages。它们要求 Cordis `~4.1.0`，因此原有的 Cordis 和开发用 Loader 分别对齐到 `4.1.0` / `1.1.0`，不升级通用 CI。仅改动依赖字段和锁文件；与基线比较确认其它清单字段、原 bundle、Lint 例外及工作流不变。隔离安装的 npm peer 诊断仍有宿主提供的传递依赖警告；实际 Loader 解析和注入通过，不以安装日志代替组合实证。

## 隔离 profile 实测

在本机临时夹具目录（`%LOCALAPPDATA%/Temp/dsh-rc5-host-ff095d5f`），使用 `Manage-FixturePlugin.ps1` 的 `add`、`dump`，然后运行 `Run-NativeFixture.ps1 -Profile rc5pack -Mode enforced -Slug f02`。这里的两个脚本是本次临时复现产物，不是源码仓发布入口。等价的宿主 CLI 启动参数为 `--profile rc5pack --patch <isolated-fixture-patch> 'FIXTURE enforced f02 root'`；安装使用 `plugin --profile rc5pack add <tgz> --ignore-scripts`。两步均以退出码 0 完成，主场景输出 `NATIVE_ACCEPTANCE_OK enforced f02`。卸下前一候选包的对照输出为 `NATIVE_ACCEPTANCE_OK unloaded u01`。

- Lead 在 team 已开启、goal 有效但还没有成员时收到本轮规则；不适用的原生条件不触发规则。没有评分、reset 或汇报 Agent 挂载。
- 两个原生本地执行 Agent 在同轮并发创建**各自**的官方 worktree。创建前写入被拒绝；进入各自 worktree 后，以绝对路径调用原生 `write`、`edit` 成功。Lead 的写入被拒绝；源仓／兄弟 worktree、相对路径和 Windows junction 越界均拒绝。临时移开已登记工作树的 `.git` 指针，或把已登记的目录本身用 junction 重新指向兄弟检出时，写入被拒且没有落盘。
- 原生 Team / Goal 状态变化影响后续调用；卸载对照不再阻止原生写入。日志中的历史提示由 DSH 保留，不视为卸载失败。最终制品另验证了真实 PTC 的 `tools.write` 嵌套调用也被 Lead 规则拒绝；前一候选额外验证：同一 Session 冷恢复时 team 仍开启、Goal 为 active/disarmed，规则不触发且普通写入成功；未挂 `worktree` 的执行 Agent 不能借用主仓写入。没有观察到插件发起提交、合并、推送或回收。

## 补充：独立根、目标替换与 fork

同一 Windows rc.5 进程用原生 AgentRegistry/Loop 跑两个同时在途的根会话；一个受策略保护时，另一个可普通写入，交换原生 Team/Goal 资格后结果对调。原目标完成并创建新 ID 后，旧 CAS 失败且另一根不受影响。普通 fork 初始是独立根：原生清除 team、保留 active/disarmed goal；仅开启 team 后仍可写，显式原生 resume 后才出现 Lead 规则。官方 `subagent_fork` 也实际跑过：从拥有 worktree 的 worker 继承同一 cwd 与历史，投影为 `owned: false`，具体写入被拒，原 worker 仍能写。两条命令和隔离配置 dump 均退出 0。

复现根 `%LOCALAPPDATA%/Temp/dsh-rc5-task3-isolated-roots-cdd721`：`Run-Task3.ps1 -Scenario roots -Run 02`、`Run-Task3.ps1 -Scenario fork -Run 04`；同目录相应 stdout、JSONL 和 `git-evidence.txt` 保存断言。使用原生 API／官方工具，不涉及浏览器 fork RPC，也未用于验证自动 goal round driver。

## 补充：在途调用

- 隔离 `racefixture` 使用同一 round3 tarball 和 Windows rc.5。夹具在原生 `write` 调入插件异步路径核验时，经原生 Goal API 暂停并恢复目标，使修订由 3 变为 5、最终仍为 active/armed。原调用收到状态改变提示且不落盘；新调用重新通过准入后可写自己的工作树。`race-f05.stdout` 返回 `NATIVE_INFLIGHT_ACCEPTANCE_OK f05`，退出 0。
- 单独运行 `f09`：在真正执行 `insideWorktree` 的 `fs.resolve` 路径内，用原生 `workingDirectory.set` 把 worker 的有效 cwd 从自有 worktree 改回源仓。原写入被插件拒绝、未落盘；原生恢复 cwd 后重新发起的新写入成功。`race-f09.stdout` 返回 `NATIVE_INFLIGHT_ACCEPTANCE_OK f09`，退出 0。
- `f10` 经原生 `tools.execute` 调用同一 worker 的实际 `write`；进入插件异步 `fs.resolve` 后触发调用方 AbortController。原生返回 `tool call aborted before dispatch`，没有落盘。随后启动的新写入成功。`race-f10.stdout` 返回 `NATIVE_INFLIGHT_ACCEPTANCE_OK f10`，退出 0。
- 复现保留在本机临时目录 `%LOCALAPPDATA%/Temp/dsh-auto-inflight-6dd1ff2d`，使用 `Invoke-Isolated.ps1`、独立 profile `racefixture` 与 `native-race.patch.yml`；传入 `FIXTURE enforced <新标识> root`，`g` 前缀复现 Goal（`g02` 再次退出 0）、`c` 前缀复现取消，其余复现 cwd。不要重复使用已经创建过分支的标识。这是文件检查阶段的准入复核，不主张抵御核验之后的并发换链，或保证任意审批、Shell／PTC 程序的原子性。

## 补充：官方 Git 失败和退出

以同一 round3 tarball 在六个独立 Windows rc.5 profile 实跑；宿主及前后状态核验均退出 0。非 Git（Git 退出 128）、同名分支及只读创建（`mkdir EPERM`）不会授权共享目录写入，原生读仍可用。冲突后换唯一名称可恢复；源仓暂存、未暂存、未跟踪和忽略内容未复制，官方检出以明确指定的提交为准。默认权限下离开自己的 worktree 后，原生 `write`／`edit` 不会落到源仓或已经离开的 worktree；重入后恢复。已经拥有工作树时，宿主的只读文件沙箱仍可拒绝受保护写入。逐场景对比源仓 HEAD、索引、差异和文件散列，仅保留预期的官方分支／worktree 增量。

精确命令和证据见本机临时目录 `%LOCALAPPDATA%/Temp/dsh-rc5-git-task5-8c3fa1` 中的 `task-5-evidence.md`。另外两次长路径初测因 Git for Windows `Filename too long` 失败；宿主留下部分登记或分支但未授予归属，不能把非零退出理解为自动回滚。

## 补充：热停用／重载、合成升级、回退和归档

- 同一 rc.5 进程、同一会话和 active/armed goal，用真实 Loader 更新 entry：原 fiber 停用，重开后挂不同 fiber。动态提示数 1→0→1；原生 write/edit 拒绝→成功→拒绝，无重复策略。这里是同一制品的 fiber 生命周期，不是带代码变更的 GUI HMR。
- 只按历史 README 配置文档构造旧字段和一条合成历史评分记录；不装旧包。冷加载新包后原评分记录仅保留一份，不启用 team/goal，不注册旧 reset／评分工具、投影或汇报 Agent。随后由原生 API 开 team、布置 goal 时只启动一份新规则；旧配置的轮数和 Lead 开关不生效。
- 停用新包、冷恢复同一根会话后，原生 team/goal 仍在；继续的授权由宿主完成。切换前后的 Session 日志、带未提交内容的工作树、HEAD 和分支按哈希比对。回退证实的是停用后继续原生 DSH；复制来的 profile 上 pnpm remove 另有跨 store 拒绝，没有用原 store 修复。前序同一隔离 profile 的正式 package-manager remove 对照已独立保留。
- goal 完成不清理工作树，显式调用官方 Workspace 归档 API 才处理。`retainOnArchive: false` 时干净 worktree 移除但分支保留，脏 worktree 及未跟踪内容保留；`true` 时不安排清理。未测试其它权限或活跃祖先归档。

所有通过场景退出 0，精确命令与日志见本机临时目录 `%LOCALAPPDATA%/Temp/dsh-rc5-task4-lifecycle-e81226` 中的 `TASK-4-EVIDENCE.md`。没有读取、安装或运行旧实现。

## 本仓检查

- `pnpm install --frozen-lockfile`、`pnpm run fmt:check`、`pnpm run lint`、`pnpm exec tsc --noEmit`、`pnpm test`、`pnpm run build` 以及 `pnpm pack --pack-destination <临时目录>` 均通过。保留一个 Loader 成功测试；有效测试源码占比约 5.2%。
- 制品包含 ESM 入口、类型声明、bundle、英中 README、英中 locale 和 SVG。已读取并检查实际 tarball 文件清单；真实 rc.5 的 `readPluginMeta` 和 `resolvePluginResource` 从隔离 profile 读到了英中标题／描述、SVG data URL 及正确入口。没有在 GUI 点开 Plugin Manager / Settings，因此不声称可视渲染已实测。

## 补充：预发行版本的准入与实际组合

npm 公共发布中，`latest` 和 `next` 为 `0.2.2-rc.5`，`alpha` 为 `0.2.3-alpha.3`；另有 `0.2.3-alpha.1`、`0.2.3-alpha.2`。四版官方 app-boot 的实际兼容判定均以 `includePrerelease: true` 检查清单；将同一个 round3 清单交给各版 evaluator，不添加豁免，四版均放行。这个结果只证明允许装配，不证明运行 API 或 npm peers 匹配。

在隔离 Windows 上用官方 Node `24.22.3` 完整安装 `0.2.3-alpha.3` npm CLI 后，真实插件管理器安装官方 worktree 组合与 round3 tarball，生效顺序仍是 `worktree → tool-worktree → auto-team`。官方 `runProfile` / Loader 实测：team + goal 资格出现前没有规则；生效后 Lead 出现规则，原生 `write` 由 Auto Team 拒绝且未落盘；官方 `enter_worktree({name, from})` 创建并登记为 owned，`exit_worktree` 正常回源目录。使用独立官方 Runtime，未编辑宿主、未启用豁免或外部模型。精确安装、组合和行为命令见本机临时目录 `%LOCALAPPDATA%/Temp/dsh-alpha3-compat-29582b62` 的 `alpha3-evidence.md`。

另由官方 `spawn` 原生 provider 启动真正的子 Agent，证实 alpha.3 的 Worker 提示指向 `enter_worktree`，未建树时拒写；通过显式提交创建为 `owned: true` 后可写和编辑自己的工作树，拒绝源仓及兄弟 worktree，原生退出后再次拒写。`worker-smoke.ps1` 退出 0，日志同时确认无模型请求。仅在该夹具停用自动 goal round driver，避免空闲 Lead 的原生自动 disarm；未接管原生 Team／Goal。alpha.3 主路径冒烟不等于 rc.5 的完整生命周期、竞态或权限矩阵。alpha.2/.3 宿主使用更新预发布版 Cordis／Schemastery，安装保留 peer 诊断；不修改或绕过宿主的版本判定。

## 未验证的范围

主验收针对 Windows `0.2.2-rc.5`；alpha 的有限实证见下文。本仓未在其他平台运行。受保护的只是在已验证官方工具路径中的 `write` / `edit`，不是对 Shell、任意 PTC/Node 程序或 Git 元数据的安全隔离。没有修改或运行实际用户 profile。

隔离 rc.5 已覆盖主路径、同一进程的独立根与两种 fork、合成旧配置和停用回退、真实 Loader 热停用／重载、原生 Git 失败与归档以及在途 Goal／cwd 变化与取消。未实跑 alpha.1/.2 的完整宿主；未测试 GUI 渲染、旧包替换、其它权限组合或核验后并发换链；这些不属于已证实的工具路径。所有临时 profile 已停止，保留 `round3` 制品、确定性夹具和证据供复核。
