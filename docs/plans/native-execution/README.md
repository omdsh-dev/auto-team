# Auto Team 重写：在原生 team + goal 下辅助执行

**用途：**实施计划，非已实现功能。目标仓库为 Auto Team，不修改 DSH 官方仓库、安装中的应用或当前运行的 profile。以本页为唯一实施入口。

## 目标与要求

用户先开启 DSH 原生 team，再布置 goal。两项就绪时，Auto Team 只辅助并行执行：Lead 负责分工、整合及验收，执行 Agent 在各自的 Git worktree 中改动。团队委派、人与 Agent 的沟通、goal 的推进和结束仍由 DSH 原生功能处理。

| ID | 原始要求或需保留的意图 | 来源 |
| --- | --- | --- |
| R1 | 从空壳重写；禁止查看或复用 Auto Team 的旧代码，历史文档可读。计划不得恢复历史实现。 | 本次用户指令 |
| R2 | 仅在当前根会话原生 team **已开启**且有已布置、正在生效的 goal 时辅助执行；team 开启即可，不用先建队或拥有子 Agent。 | 本次用户指令；“正在生效”的映射见[架构](design/architecture.md) |
| R3 | 废弃评分、team/solo 决策、自动开启 team 或布置、替换 goal、评分恢复/reset、专职汇报 Agent。不接管原生沟通、进度、goal 续跑和终态。 | 本次用户指令；历史退役范围见[旧版说明](https://github.com/omdsh-dev/auto-team/blob/v0.1.5/README.zh.md#任务怎么跑) |
| R4 | 保留执行意图：Lead 协调队伍并维护主仓，执行 Agent 并行处理独立任务且不共享改动工作区。不承诺全入口沙箱；旧工具名闸门不是权限模型，替换方式见设计。 | [旧设计](https://github.com/omdsh-dev/auto-team/blob/v0.1.5/docs/auto-team-design.md#迭代)；[旧保护说明](https://github.com/omdsh-dev/auto-team/blob/v0.1.5/README.zh.md#闸门与限制) |
| R5 | 重新设计 Git 执行路径，优先复用 DSH 官方 Git 模块以及宿主公开的工作区能力，不重复实现 Git；不自动提交、合并、推送、删除 worktree。 | 本次用户指令；历史只要求执行隔离、Lead 维护主仓 |
| R6 | 保留交接约定的包身份、原样的 bundle 插入项、保护字段、工具链及工作流；不安装到现有 profile，不发布。 | [历史交接](<C:/Users/Raum/AppData/Local/Temp/auto-team-handoff-253b2c5331fa.md#L11-L22>)；[现行清单](../../../package.json)、[bundle 插入项](../../../cordis.patch.yml#L6-L10) |

R4 是历史正式文档中在本次未被废弃的产品意图，不等于复刻旧工具名。R5 的 Git 变更只在用户授权及宿主权限内由原生流程完成。任务板、自动派工、并行度阈值、自有调度/整合循环、单独 UI 和旧会话数据导入不属于本次交付。

R6 的保留项：包名、description、keywords、repository/homepage/bugs 及从 `engines` 到 `files` 的完整区间按 [现行清单](../../../package.json#L2-L44) 原样保留，不加 `private`；[bundle 插入项](../../../cordis.patch.yml#L6-L10) 原样保留；不改通用工作流及 [.oxlintrc.json 的 no-magic-numbers 与注释](../../../.oxlintrc.json#L39-L42)。不擅自清理旧入口引用。

## 实施顺序

| 阶段 | 工作包 | 依赖与完成结果 |
| --- | --- | --- |
| 1 | [W1 宿主契约与加载骨架](tasks/01-host-contract.md) | 先证明目标版本的生命周期、根会话、工作区归属和加载方式；确认哪些契约允许独立插件调用。 |
| 2 | [W2 执行分工和 Git 集成](tasks/02-execution.md) | 依赖 W1 的契约证据；交付适用性判断、Lead/执行 Agent 路径与无安全路径时的行为。 |
| 3 | [W3 兼容、打包与整体验收](tasks/03-delivery.md) | 依赖 W1/W2；可提前起草文档和准备隔离夹具；最终证明干净安装、升级说明以及真实原生组合。 |

先看[设计索引](design/README.md)及所需工作包，再按[整体验收](acceptance.md)取证。官方源码只用于独立调研；实际构建不引用官方 checkout、宿主补丁、绝对路径或私有包文件。

实现后的静态、制品和隔离宿主取证见[交付记录](verification.md)；没有实验记录的环境不视为已验证。

## 验证政策

开发阶段：**不稳定**。保留自动化只覆盖公开的插件加载/可观察执行 Interface 的代表性成功路径，优先合并到一个薄夹具。真实 profile 组合、状态缺失、恢复、拒绝、跨路径与用户数据保护均须完整验证；但不在不稳定阶段为每个异常保留测试，改用隔离 profile 的直接检查和临时复现。插件全仓按有效源码行计 `T/(P+T)`（测试辅助计入 T）；理想 ≤15%，上限 30%。
