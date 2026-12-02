# 架构与宿主契约

## 已核对的基础

- Auto Team 是空壳；只检查 [现行清单](../../../../package.json) 和 [bundle](../../../../cordis.patch.yml)，以及 v0.1.5 的 [历史中文说明](https://github.com/omdsh-dev/auto-team/blob/v0.1.5/README.zh.md#任务怎么跑)／[设计说明](https://github.com/omdsh-dev/auto-team/blob/v0.1.5/docs/auto-team-design.md#迭代)；旧实现不作为输入。交接的旧实测没有覆盖新的执行路径。
- 官方 checkout 静态核证时为 `841f76d3c51966375ebed9b25512ebce4ac02079`（`dsh-v0.2.3-alpha.3`）；真实 `dsh-v0.2.2-rc.5` tag 为 `9c2670d3bce5275e0d1610272958121af87787bb`。两者不是同一部署目标。记录来自用户指定官方仓库，不代表已启动或验证任一发行包。Git 细节及逐版差异在[官方 Git 调研](../research-git.md)。

## 所有权与模块

| Module | 对外 Interface / 职责 | 不负责 |
| --- | --- | --- |
| DSH 原生 team、subagents、goal | 决定是否开启 team、当前根和成员、当前 goal 与推进权限；用户和原生工具对其变更 | 插件专属 Lead/worker 执行规则 |
| Auto Team 执行 module（新 `src/execution.ts`，名为建议） | 同一实时执行判定驱动角色提示和受支持写工具的可观察结果。调用方无需管理启停事件、计数或阶段投影。 | 启动/恢复 team 或 goal、编排子 Agent、通知和汇报、维护另一个 Git 状态 |
| DSH 官方 Git/worktree | 通过目标版原生入口管理检出、工作目录、归属和宿主清理政策 | Auto Team 角色策略；仅移动 cwd 不等于一切写入均受隔离 |

`src/index.ts` 只装配 Loader、配置和受 fiber 管理的注册；执行 module 集中原生状态、角色与同会话工作区的判定。内部可以分出一个小的工作区读取 adapter，但仅当两个真实版本的差异需要它（或生产与组成测试都能在同一 seam 上证明行为）；不要先造通用 Git adapter、事件路由、状态仓库或插件专属 Tool Registry。删除重复的 Git 代码不会丢业务能力；删除执行 module 则会让一条角色／工作区规则分散到提示和写工具两处，集中能增加 locality 并给调用方同一 Interface 的 leverage。

### 可用的原生事实

1. **Team:** `ctx.agentTeams.isEnabled(exactLiveRoot)`（`@deepseek-ai/dsh-agent-team`）读根 Session 的 Team 投影。`team/mode` 与任务、成员数无关。看 [official Team:89–118](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/team/agent-team/src/index.ts#L89-L118)。同一路径在 rc.5 tag 已静态比较。profile 提供者存在、工具可见与 team 已开启是三件事。
2. **根和成员:** `ctx.subagents.rootOf(exactLiveAgent)`（`@deepseek-ai/dsh-subagent`），根与调用者对象相同则是 Lead；只有已能被宿主证明属于同一 live root 的本地成员才是执行 Agent。看 [official subagents:303–331](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/subagent/subagent/src/index.ts#L303-L331)。不凭显示名字、会话标题、fork 谱系或 team roster；`agent/created` 早于托管激活关系发布，不据此永久标注成员。跨进程的远程分支不在本地 worktree 保护承诺内；Lead 不把需要本地隔离的实现任务派往无法核实工作区的执行者。
3. **Goal:** `ctx.goals.get(exactLiveRoot)`（`@deepseek-ai/dsh-goal`）读当前 `GoalView`，而不是从 prompt 或记录文字推断。阶段和进程内 activation 分开；重启后可以保留目标但 disarm。取 `phase === 'active' && activation === 'armed'` 作为执行辅助的资格：普通首次布置生效即可，不要求插件另行激活；暂停、阻塞、完成或未获原生继续权限不触发，仍允许用户继续原生操作。插件不再判断轮次上限，避免拦住已获原生准入的最后一轮。看 [Goal get 与恢复:256–283](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/goal/goal/src/index.ts#L256-L283)、[Goal 类型:45–94](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/goal/goal/src/types.ts#L45-L94)、[activation:485–514](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/goal/goal/src/index.ts#L485-L514)。rc.5 tag 状态读取及生效语义已静态比较；恢复以本次调用实证，不自动 rearm。
4. **生命周期与权限:** 通过宿主公开的动态系统提示和工具 guard 读取相同实时判定，不因事件到达顺序固化决定，不读取或缓存首轮历史。`ctx.tools.guard` 运行在已验证工具的执行路径（不是隐藏工具 schema、不是审批代用品），在工具 body 前可拒绝，使用显式 `exec.agent`，不得把隐式 initiator 当身份。宿主当前实现见 [tool guard:528–549](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/tools/src/index.ts#L528-L549)、[执行顺序:261–300](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/tools/src/pipeline.ts#L261-L300)，rc.5 用 [pipeline:190–229](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/core/tools/src/pipeline.ts#L190-L229) 单独证明。规则注册随插件 fiber 释放；异步路径检查挂在 [tools/execute:19–29](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/tools/src/events.ts#L19-L29)，不更改可见入参或批准结果，遇取消或授权事实变更不调用原 body。插件不拥有持久化状态或独立消息；原生 prompt 组装可写入原生日志。按[执行行为](execution.md)验证不影响其它根或原生权限。
5. **提示与撤回：**使用 `ctx.systemPrompt.section({ name, order, text })`（见 [rc.5 system prompt:54–72](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/core/system-prompt/README.md#L54-L72)、[当前版:56–88](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/system-prompt/README.md#L56-L88)）。从 assembling Agent 取当前事实；否则返回空文本。rc.5 下一次准入用不含该 section 的完整组装，旧 system 消息有时仍在历史；看 [rc.5 Team 自身实现:112–115](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/team/tool-agent-team/src/index.ts#L112-L115) 与 [组装更新:99–119](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/core/agent-loop/src/runtime-context.ts#L99-L119)。当前版显式空文本撤回及 fiber retirement，不靠遗漏旧 section；进程冷启动不承诺删除历史提示。提示用语始终写明生效前提，写许可不依赖模型记住或忘记它。

### 包和版本交付决定

- **形式与角色：**宿主侧函数插件、宿主契约消费者。命名导出 `name` / `inject` / `Config` / `apply`，无 default，无浏览器 face、新命令、新模型工具或独立通信。保留 `@oh-my-dsh/auto-team`、`auto-team` 和 bundle `message: auto-team loaded`。配置仅 `message`（字符串、启动诊断；无 Team、Goal、Git 开关或隐式阈值）；用英文／中文 locale 和新编图标显示新定位，来源和许可记在新文档。预构建 tarball 用于本地隔离验证；现有 npm 元数据不代表授权发布。
- **Provider 顺序：**现有基础 profile → 原生 team / subagents / goal 及提示、执行工具 → 官方 Git/worktree 组合 → Auto Team。需要的 live provider 按真实 Cordis service 名声明；Git/工作区不满足时确定性停用代码执行辅助，不暗中启动官方组合。使用额外宿主声明时，以官方包的可获取版本作为 peer 和 dev 副本：`@deepseek-ai/dsh-agent-team`、`@deepseek-ai/dsh-subagent`、`@deepseek-ai/dsh-goal`，以及 `@deepseek-ai/dsh-system-prompt`（`systemPrompt`）、`@deepseek-ai/dsh-tools`（`tools`）、`@deepseek-ai/dsh-session-projection`（`sessionProjections`）、`@deepseek-ai/dsh-working-directory`（`workingDirectory`）、`@deepseek-ai/dsh-fs`（`fs`）。后四种工作区/工具依赖的装配粒度由 W1 证明；如果仅为引用官方工作树投影类型需导入 `@deepseek-ai/dsh-experimental-worktree`，使用已发布的导出，不动态启动该模块。已有 Cordis/Schemastery peer 及 dev Loader 保留。不假设官方 checkout 路径或任何当前 alpha 包已安装在 Auto Team。本计划中的源码链接只用于研究和验收定位，不进入编译。
- **先在 rc.5 交付基准。**保留 [engines.dsh](../../../../package.json#L27-L30)；优先证明 rc.5 原生 team/goal、官方 Git 和角色写检查共同可用。不能拿当前 alpha 的工具名、权限或包导出给旧版兜底。声明范围内若出现不同 provider，只有在公开接口可区分、各发行实测且共用同一执行 module 时才支持少量版本差异；若任何目标版本的核心能力缺口不可满足，不标记交付完成，向用户提出精准的兼容范围调整或宿主限制选项，不自行改范围、不用 exact-version 豁免假装兼容。
