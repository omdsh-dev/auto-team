# 设计索引

1. [架构与宿主契约](architecture.md)：模块、原生状态、依赖及版本取舍；先读，作为实现 W1 的入口。
2. [执行分工与 Git](execution.md)：提示和写检查如何共享同一判定、官方 worktree 怎么接、失败时停在哪里；供 W2 使用。
3. [官方 Git 调研](../research-git.md)：官方仓库证据与版本差异；先验证所选 profile，再使用文中对应发行版的入口。

本计划沿用原生 team、goal、Lead、执行 Agent 与 Git worktree 的历史和官方含义；改变的是职责归属，不引入新领域名词或重新定义原生名词，故不新增项目级术语表或 ADR。没有新 UI、持久化模式或数据迁移；卸载和部署升级见 [W3](../tasks/03-delivery.md)。实施与验收导航回[路线图](../README.md)。
