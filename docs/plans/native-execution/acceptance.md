# 整体验收：完成条件与证据

由 [W3](tasks/03-delivery.md) 对预构建 tarball 与真实 DSH 组合负责，不用只加载函数或模拟路径替代。核心复现用小型临时 Git 仓库、两段互不依赖的改动、独立 DSH profile；观测根和成员的运行时归属、有效工作目录、分支/HEAD、Git 状态、工具可见性及退出结果。保留最小脱敏证据，清理临时夹具，不修改任何实际仓库或用户 profile。

| 要求 | 工作包 | 必须有的接受证据 |
| --- | --- | --- |
| R1 | [W1](tasks/01-host-contract.md)、[W3](tasks/03-delivery.md) | 从当前树验证新文件和依赖图；无历史实现、宿主 checkout 依赖或补丁。新包能独立从本仓依赖构建。 |
| R2 | [W1](tasks/01-host-contract.md)、[W2](tasks/02-execution.md) | team 关闭 / 无 goal / 任一状态不可证明均不适用；原生 team 已开启但尚无成员 + 有效 goal，Lead 在第一次派工前就得到执行规则。随后切换 team 或暂停、恢复、替换、终结 goal，下一次规则评估与原生状态一致；验证两个根会话互不影响。恢复或 fork 时不继承旧执行身份，不替原生 goal rearm；暂停和终态无新增插件执行副作用。 |
| R3 | [W2](tasks/02-execution.md)、[W3](tasks/03-delivery.md) | 安装、首次 turn、续跑、取消、重启、卸载都不会新增评分工具、reset、评分投影或汇报 Agent；不出现插件创建、替换、重启或完成原生 team/goal 的操作，无独立调度，普通 DSH 的委派、进度、对话仍可使用。 |
| R4 | [W2](tasks/02-execution.md)、[W3](tasks/03-delivery.md) | 有效时 Lead 在其主工作区组织、审查并验收；两个可并行任务在同期运行的执行 Agent 各自使用不同的官方 worktree。验证实际文件、Git 归属及 Lead 仓库未被执行 Agent 的实现直接修改。验证已声明的写入覆盖范围：尚未就绪、错根/错角色、另一个 Agent 的工作区、绝对或相对走出路径、Windows 连接点/重解析路径及在途会话变化；测试已声明的拒绝或不提供隔离辅助，不把提示效果当安全证据。 |
| R5 | [W1](tasks/01-host-contract.md)、[W2](tasks/02-execution.md)、[W3](tasks/03-delivery.md) | 证据表明用的是目标版本的官方 Git/工作区流程，不解析工具结果字符串。不具有官方能力、非 Git 仓、权限拒绝、脏树、分支冲突、无法确认归属及切换/恢复失败均不会回落到共享目录执行；不自动提交、合并、推送、回收或重写用户数据。验证宿主自身行为另有明确说明。 |
| R6 | [W1](tasks/01-host-contract.md)、[W3](tasks/03-delivery.md) | 对照基线保留字段/规则不变，隔离 profile 中有效 bundle 行、语言与图标、实际版本匹配、卸载与再加载无残留/重复策略、升级旧配置不触碰会话和 worktree；没有安装至用户实际 profile 或进行发布。 |

## 验证顺序

1. **静态与制品。** [现行 CI](../../../.github/workflows/check.yml#L33-L50) 定义了 `pnpm install --frozen-lockfile`、`pnpm run fmt:check`、`pnpm run lint`、`pnpm run build`、`pnpm test`；[现行打包工作流](../../../.github/workflows/test-build.yml#L62-L71) 定义了构建后 `pnpm pack --pack-destination <临时目录>`。实际命令结果和制品见[交付记录](verification.md)；用 pack 文件清单检查清单承诺、中文/英文描述和图标。测试代码比率按[入口中的预算](README.md#验证政策)复核。
2. **宿主预检。** 从 W1 记录得到目标二进制、CLI/help、精确版本与隔离 profile 创建方式；现行仓库的 CI 不能证明任一官方版本的真实组合。保存原生 team/goal/官方 Git 及本插件的有效行、注册清理的证据。在所有声称支持的版本/平台上分别运行主路径；不要用不同发行版的 API 混测。
3. **真实主路径。** 先在空队伍布置简单 goal，Lead 能获得执行分工；让两个执行 Agent 以不同工作区做修改，可重现彼此文件没有串入。之后由 Lead 验证并按用户权限手工协调集成，用户通过原生交互看到过程，goal 仍由原生流程推进。当以下用例不能安全自动化，用隔离测试场景逐个复现并记录结果：前提不满足或变化、恢复、工具拒绝、工作区不可用、未经许可的 Git 变更、卸载与重载。
4. **不存在暗降级。** 只加载官方模块、后停用 Auto Team，对比原生工作流，不存在插件私有状态必须迁移。当声明的原生能力或旧版兼容做不到，记录实际缺失，按[版本决策](design/architecture.md)处理；不把“能安装”或“发出分工提示”标为完整完成。
