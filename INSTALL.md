# 安装 GPT Brief

本指南供用户和终端 Agent 安装当前用户的全局插件。唯一来源是 `https://github.com/TeasOfficial/opencode-gpt-brief.git` 的 `main` 分支。安装需要 Git、OpenCode v2 和当前用户的配置目录写权限，无需管理员权限或 GitHub 登录。

## 检查环境

```sh
git --version
opencode --version
opencode debug paths config
opencode plugin list
```

取第三条命令返回的绝对目录为配置根目录，目标为其下的 `plugins/gpt-brief`。检查命令失败、版本不是 v2、路径为空或无法确定时，停止并说明原因。请勿猜测路径、输出配置内容或修改全局 Git 设置。

## 安装或复用

- 如果 `gpt-brief` 已从其他位置加载，或目标是符号链接、目录联接、普通文件，停止并报告冲突。
- 如果目标目录已存在，确认它本身是 Git 工作区根目录，且 `git remote get-url origin` 指向上述仓库。确认后保留现状，直接验证。来源不同、没有 Git 元数据或无法确认时停止。安装过程不自动更新、覆盖或删除已有文件。
- 如果目标不存在，执行下面的克隆命令。PowerShell、Bash、Zsh 均支持此写法。失败时停止，不要重复注册插件或修改 `opencode.json(c)`。

```sh
git clone --branch main https://github.com/TeasOfficial/opencode-gpt-brief.git "$(opencode debug paths config)/plugins/gpt-brief"
```

## 验证

```sh
git -C "$(opencode debug paths config)/plugins/gpt-brief" rev-parse --short HEAD
opencode plugin list
opencode api GET /api/plugin
```

确认列表中只有一项 `gpt-brief`，并检查 API 响应的 `data` 数组。目标条目须满足 `id` 为 `gpt-brief`、`source.path` 对应安装目录、`state.status` 为 `active`。比较路径时使用当前系统的路径规则。

OpenCode 首次启动时会异步加载插件，列表可能短暂为空。若命令成功但尚未发现插件，每隔 1 秒复查一次，最多等待 10 秒。仍为空时运行一次 `opencode reload`，再按上述方式复查。若出现 `failed`、路径冲突或服务错误，停止并说明原因。不要为此结束已有服务、改端口或反复克隆。

只报告本插件的安装或复用结果、路径、提交短号与状态。验证失败时说明具体阻碍，不要把克隆成功当作加载成功。无需调用模型或展示其他插件信息。

## 更新与卸载

仅在用户明确要求更新时，确认来源、当前分支为 `main` 且工作区干净后执行快进更新。遇到本地改动或分支分叉时停止，保留用户文件。

```sh
git -C "$(opencode debug paths config)/plugins/gpt-brief" pull --ff-only origin main
opencode reload
```

卸载时将整个 `gpt-brief` 目录移到 `plugins` 目录之外保存，再次运行 `opencode reload` 和 `opencode plugin list` 确认插件已移除。仅在 `plugins` 内重命名仍可能被自动加载。
