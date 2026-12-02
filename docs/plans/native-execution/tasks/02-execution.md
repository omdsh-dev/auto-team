# W2 · 执行分工和 Git 集成

**覆盖：**R2–R5。**依赖：**W1 验证过的目标版本和 seam。按[架构](../design/architecture.md)集中状态和 fiber 生命周期，按[执行设计](../design/execution.md)实现用户路径及拒绝规则；参照[官方 Git 版本对照](../research-git.md)选用原生入口。

- 新的执行 module 对同一 Agent 在用提示或写工具时读取当前原生事实，并区分未适用、Lead、执行 Agent 及工作区未就绪。两种调用共享判定；不为每个条件建立独立 module。射程是当前本地根及其成员；空队伍的 Lead 可以先收到规则，不在 membership 事件之前抢判定。
- 装配可撤回的角色提示及受生命周期管理的 `ctx.tools.guard`。对 Lead 不直接实现、worker 先用官方 worktree 后才能写的规则，在公开的工具执行上验证；使正常读取与用户授权的原生协调保持可用。不生成任务板、子 Agent、额外消息、Git 操作或 goal 事件。
- 官方工作区只识别成功后可读的 current facts；按实际版本核对有效 cwd、投影归属和已声明写路径。实现安全拒绝及最小可操作诊断，不阻止用户在插件以外使用原生 DSH。关闭、goal 状态变化、resume、跨树、Git 权限失败及再次加载不能留下插件持有的资源。

**局部接受：**隔离测试确认同一根开启 team + 布置 goal 后开始辅助，两个本地执行 Agent 各自使用其原生 worktree；匹配路径可改动，不匹配被拒绝，无重复生命周期。不满足条件的根保留原生路径。用户可见拒绝范围、指引和 Git 责任符合执行设计。

**保留测试：**优先保留一个小型公开 seam 成功复现：Loader 载入 → 原生条件就绪 → 执行 Agent 的同 Session 合法 worktree 写工具完成；只允许为该成功路径保留必要夹具。其余依[整体验收](../acceptance.md)用临时复现，不把内部 helper 当测试 surface。
