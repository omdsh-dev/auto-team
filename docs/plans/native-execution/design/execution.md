# 执行分工与 Git

## 主路径

1. 用户在本地根 Session **开启原生 team、布置 goal**。这两项满足时，Lead 即使尚无成员，也收到属于当前执行模式的提示：拆出独立工作，给出交付物、分支基底和验收标准；用原生委派，自己协调、审查和集成，不充当实现者。无独立可拆动作时不强制凑子 Agent。
2. 本地执行 Agent 在同一原生根组内，从 **自己的 Session** 走目标版的官方工作区创建入口（rc.5 为 `create_worktree`；已核证的 alpha 实现是 `enter_worktree` 的新建路径，明确指定本地 `from` 和唯一新名字，而不是进入别人已有的目录）。先确认基于哪次提交；未提交的主仓内容不会变成基底。Auto Team 不调用 Git 或替 Agent 创建、不切 cwd，也不注册第二套 Git 工具。
3. 官方能力就绪并验证工作区归属后，执行 Agent 改动其 worktree、在其中验证；通过原生沟通交付分支、提交/差异、测试结果与未完成事项。Lead 根据用户授权处理集成和冲突。插件不自动提交、合并、推送、删除或归档；官方保存及归档的默认与保护见[Git 调研](../research-git.md)，使用前由部署维护者检查其回收选项。掉线或关闭插件时不尝试撤销已经获准完成的写入。

## 一个实时执行判定，两种表现

- **事实输入：**显式本地调用 Agent，宿主确认的根和模式，根的当前 GoalView，执行 Agent 自己的工作区现态。[宿主契约](architecture.md)规定读法；不要把听到子 Agent 消息、进度或某个工具成功当作事实。只在快照确认为当前 tree 时施加角色策略；读不到根或前提时不注入执行提示，不替 DSH 改权限。
- **动态提示：**使用插件 fiber 的稳定命名 section，按 assembling Agent 求值。未激活的会话不产生执行指示；进入时 Lead 表明主仓/协调职责、执行 Agent 告知先定位隔离工作区；退出或卸载使用目标版支持的撤回/停用表现，不在每轮写自定义事件或评论。提示是当前执行建议，不是权限；内容必须限定在满足当前 team + goal 时适用。原生组装的消息可以进历史，不删、不改 session 日志；下一次求值反映状态，已组装/正在重试的请求不承诺被撤回。撤回细节与实证见[宿主契约](architecture.md)。
- **受保护写工具：**`ctx.tools.guard` 同步从 `exec.agent` 重算资格，除指导文件的候选路径外，先拒绝 Lead 的原生 `write` / `edit`，或拒绝缺少官方工作区证据的执行 Agent；该拒绝不能被后续监听器反转。worker 允许进入原生流水线的调用，再用 `tools/execute` 正式异步 seam 在调用 `next()` 前核对实际路径。二者共用同一执行判定，不缓存上次成功；不替宿主审批，不用异步 guard 或 `pre-execute` 允许结果伪造授权。其它工具、其它根和不满足前提的会话由 DSH 原样处理；维护者只对公开证实的写入口及路径参数作承诺。
- **指导文件例外：**当前会话工作目录顶层的 `AGENTS.md` 及 `.agents/` 下的文件不受 Auto Team 写入检查约束，但不包括 `.agents/worktrees/`。异步执行须核对原始路径实际解析为预期目标、工作目录未变化；借链接指向其他路径不豁免，不绕过宿主权限。
- **工作区证据：**`ctx.sessionProjections.snapshot(exec.agent.session, ["worktree"]).values.worktree` 与 `ctx.workingDirectory.get(exec.agent.session)` 是两版已核证的公开读法；只接收此 Session 自己创建的条目（`owned: true`）且 cwd 唯一匹配该检出。缺键、只继承父创建记录、普通 Git 目录或只进入他人 worktree 均不合格。不注册第二份定义、不解析 tool result。对例外范围之外的 `write` / `edit` 要求绝对 `file_path`；在异步执行阶段用同一 `ctx.fs` 的 `resolve`、`stat` 和 `contains` 证明当前检出存在且目标在其中，见 [rc.5 文件接口:140–195](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/fs/fs/src/index.ts#L140-L195)。Local provider 会解析真实路径，新文件用最近存在的父目录（[rc.5 fs-local:170–214](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/fs/fs-local/src/fsio.ts#L170-L214)）；不自行解析 opaque targetKey 或比较展示字符串前缀。如果 cwd/归属在等待 I/O 或审批时变化，重新读事实，当前调用未获原证明则拒绝；独立后续调用按实时状态决策。不能验证的 provider 或路径不放行，不加自建 Git 查询器或轮询。
- **失败与恢复：**非 Git、没启用官方组件、创建失败、不同路径、或恢复后当前链接／归属不明，均不给该执行 Agent 放行受保护写工具；原生只读工作及独立其他会话仍可继续。拒绝指向官方模块及实际下一步；不替用户更改 sandbox。若官方能力或权限在该平台不具备，用独立原生 Workspace 在外部人工接续（见[调研](../research-git.md#权限与能力缺失时的选择)），不把人工工作区伪装成此子 Session 的 owned worktree，不以人工路径宣称主路径验收通过。不只依赖重放的 worktree 条目，也重新核对有效 cwd 和文件形态。插件卸载取消自身注册；不清理原生 worktree 或子 Agent。

### 权限承诺的上限

只是 **对明确列出的写工具的执行策略**，不是新的安全沙箱。rc.5 的 workspace-write 以原始 Session cwd 为根，移动到 worktree 不会收窄；当前 alpha 的有效 cwd 策略也不证明 Windows、任意路径提供者、任意 PTC／Shell 程序和 Git 元数据都被隔离。禁止以绕过受保护写工具的方式写代码；恶意或任意 `run_code`、`pwsh`、Shell、其它写工具不在插件保证中，尤其不承诺消除路径检查后的并发换链。真正需要全入口硬隔离时，用按 Agent 分配的独立宿主可写根及可证沙箱，另作权限设计；不能将普通工具 guard、提示或官方 Git 本身称为硬隔离。发生不确定时不让受保护工具在共享工作区继续写。
