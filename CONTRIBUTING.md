# 贡献指南

建议在 OpenCode 自动加载目录外克隆开发副本，避免本地调试影响日常会话。开发和测试使用 Node.js 24。测试只依赖 Node.js 内置模块。

```sh
git clone https://github.com/TeasOfficial/opencode-gpt-brief.git
cd opencode-gpt-brief
npm test
```

## 修改插件

- [index.js](index.js) 注册 OpenCode 的 `context` 钩子。[policy.js](policy.js) 负责模型匹配、回复规范去重和详细度选择。
- 修改策略时请更新 [测试](test/policy.test.js)，覆盖目标型号和至少一个不应受影响的模型。保留请求原有设置，避免记录用户对话或配置内容。
- 提交前执行 `npm test` 和 `git diff --check`。在 PR 中说明行为变化、测试结果和兼容性影响。

## 更新 Codex 快照

`npm run sync:codex` 联网获取[脚本](scripts/sync-codex.mjs)中固定的上游文件，校验 Git 对象 ID 后生成 `codex/` 内容。日常安装和测试均不需要此步骤。

升级上游时同时核对提交号、四个文件的 Git 对象 ID、章节标题和 [模型匹配](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/models-manager/src/manager.rs) 与 [请求逻辑](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/core/src/client.rs)。检查生成的差异，确保只包含回复相关章节，并保留上游许可和归属声明。同步更新测试与 README 的型号说明。

## 报告问题

请提供系统、OpenCode 版本、插件提交短号、模型 ID、适配器、最小复现步骤以及预期和实际结果。公开前请移除密钥、个人路径、私有端点和对话原文。
