# Auto Team

[English](README.md)

Auto Team 是 DeepSeek Harness（DSH）的宿主插件。**用户开启原生 Agent Teams 并
布置正在生效的 goal 后**，插件才辅助并行执行。Lead 维护主检出，本地执行 Agent
在各自通过 DSH 创建的 Git 工作树里实现。委派、沟通、进度和 goal 生命周期仍由
DSH 管理；插件不增加独立界面、工具或调度器。

## 准备隔离 profile

- 使用本地 Git 仓库，选择提供原生 Agent Teams、子 Agent 和 goal 的 DSH profile。
  先为该 profile 装配 DSH 官方工作树服务和工具，再装配 Auto Team。安装 Auto Team
  不会替你开启这些能力；官方工作树组合只装一套，避免重复配置行。
- 清单声明的 DSH 范围是 `>=0.2.2-rc.5 <0.3.0`，**验收基线为 `0.2.2-rc.5`**，
  不代表范围内所有版本已经验证。下文工具名和沙箱差异来自
  [版本对照](docs/plans/native-execution/research-git.md)；本文不声称任何发行版与
  平台组合已通过运行时验收。
- 使用 Node.js `>=24.9.0` 与 pnpm `11.28.5` 构建本地 tarball：

  ```sh
  pnpm install --frozen-lockfile
  pnpm run build
  pnpm pack --pack-destination "<已有的临时目录>"
  ```

使用目标宿主的插件管理器，将**本地 tarball** 安装至临时 DSH home 下的独立开发
profile。先查看该宿主的命令帮助；若支持以下 profile 命令，把 `--profile` 放在
转发给包管理器的参数之前：

```sh
dsh plugin --profile "<隔离 profile>" add "<tarball 的绝对路径>"
dsh --profile "<隔离 profile>" --dump-config
```

在生效配置里核对原生能力以及加载 `@oh-my-dsh/auto-team` 的 `auto-team` 行。
唯一配置 `message`（字符串）只用于启动诊断，随包组合提供 `auto-team loaded`。
这条消息不是 team 开关，也不证明写入检查已生效。宿主或 provider 不兼容时应停止，
而不是绕过版本检查。以上步骤不用于现有实际 profile，也不代表 npm 已有新版。

## 执行一个 goal

1. **先在本地根会话开启原生 team，再使用 DSH 布置 goal。** 不需要先有成员。
   goal 必须同时处于活跃状态且获得原生执行准入。恢复或 fork 后若 DSH 保留了
   活跃 goal、但未授权继续，需通过 DSH 明确继续；插件不替你重新授权。暂停、
   阻塞、结束 goal 或关闭 team 后，下一次判定不再辅助执行；不保证撤回已经
   组装或在途的请求。
2. **Lead：** 保留主检出，通过 DSH 委派独立任务，说明交付物、本地基底提交与
   验收标准。规则生效期间负责协调、审查和集成，不直接实现；不能独立拆分的
   工作不必强行派工。
3. **执行 Agent：** 在自己的本地会话里调用官方工具新建工作树。`0.2.2-rc.5`
   使用 `create_worktree`，指定唯一 `name` 和商定的本地 `from` 提交。采用
   `enter_worktree` 的后续宿主要走**新建**路径（指定新名称和明确的本地
   `from`）；仅进入他人的检出不合格。修改前核对当前工作目录和分支。工作树
   从选定提交检出，不会复制主检出中的未提交改动。原生 `write` / `edit` 的
   `file_path` 必须是绝对路径。
4. **交付与回收：** 通过 DSH 汇报分支、提交或差异、测试结果和剩余问题。Lead
   审查、验收，仅在获得授权后集成。Auto Team 不创建或删除工作树，也不提交、
   合并、推送或归档。若获准手工回收或执行原生会话归档，先停妥使用该检出的
   进程，核对要保留的文件（包括未跟踪和被忽略的文件）。若需保留检出，先核对
   官方归档策略（包括 `retainOnArchive`）。

## 写入检查的范围

以**当前会话的工作目录**为准，顶层 `AGENTS.md` 和 `.agents/` 下的文件不受
Auto Team 写入检查约束。Lead 和执行 Agent 无需先创建工作树，也可用原生
`write` / `edit` 修改这些文件，但仍须遵守 DSH 原生权限。`.agents/worktrees/`
和借链接指向例外范围之外的路径不豁免。

对于其他文件，规则生效时，插件拒绝 Lead 的原生 `write` / `edit`。执行 Agent 使用这两个工具
时，必须有由其自身会话创建的工作树，当前工作目录须与该检出匹配，目标也必须
确认在其中。普通 Git 目录、继承来的记录、仅进入他人工作树或无法核实的路径都
不合格。DSH 的原生权限和审批仍然适用。不同根会话独立判定；不满足生效条件的
会话保持 DSH 原生行为。

**这不是安全沙箱。** 插件只承诺检查原生 `write` 和 `edit` 的受支持执行路径。
不保护 Shell、终端、任意 `run_code` 或 `pwsh` 操作、其他写工具、Git 元数据，
也不保证防止核验后并发换链。不要切换工具绕过拒绝。`0.2.2-rc.5` 的会话工作
目录改变后，原有 `workspace-write` 权限根不会随之收窄。Windows 的文件工具检查
不等于进程或 Git 拥有写共享工作树元数据的权限。若要求全入口硬隔离，需分别配置
独立、强制执行的可写根，并核证宿主沙箱。

若工作树无法创建或核验（例如缺少官方模块、目录不是 Git 仓库、分支冲突、权限被
拒绝，或恢复后工作目录退回项目目录），受影响的执行 Agent 只能以只读方式处理实现任务，不能
回落到共享检出写实现文件。修复原生环境后重新核对归属和工作目录。必要时由人准备并
验证独立原生 Workspace，手工接续；它不会成为已有执行会话的自建工作树。

## 升级与回退

1. 备份部署配置并记录已安装的包版本。在新版配置里只移除废弃的 Auto Team 参数
   和集成：评分/阈值、汇报 Agent 名称、插件专属 goal 轮次配置，以及对退役工具的
   依赖。单独审查旧宿主补丁；本次重写不需要宿主补丁，也不要盲目回退其他插件
   仍依赖的修改。
2. 先在隔离 profile 用本地 tarball 替换旧包，核对生效行和原生 provider。保留原生
   team/goal 的配置和状态、历史会话、工作树、分支与未提交内容。旧评分记录仅是
   历史：新版忽略它们，不导入、不重放，也不要求删除旧会话。
3. 只想退回原生 DSH 时，仅停用或移除 Auto Team bundle 及它的 profile 覆盖项，
   保留原生能力和用户数据。如需退回旧插件，仅使用明确获准且与宿主兼容的旧包
   及备份配置；不要给重写版加回旧参数。再次核对生效配置，工作树回收与插件
   卸载分开处理。

provider、打包和真实 profile 验证见 [宿主契约](docs/dsh-plugin-contracts.md)与
[验收清单](docs/plans/native-execution/acceptance.md)。构建和打包通过不证明宿主
激活、工作树归属或隔离。原创 Auto Team 图标适用仓库的
[BSD 3-Clause 许可](LICENSE)。
