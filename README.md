# dsh-close-restart · 重启与退出

![dsh-close-restart icon](https://raw.githubusercontent.com/codelearnerlu/dsh-close-restart/main/assets/market-icon.png)

为 **DeepSeek Harness（DSH）Windows 桌面端** 标题栏加上两个带防误触保护的按钮：**重启 Harness** 和 **完全退出 Harness**。

Restart or fully exit the DeepSeek Harness desktop app on Windows from two guarded titlebar buttons. A button only accepts a click after it has been hovered for a configurable time.

## 功能 / Features

- **一键重启**：关闭当前 Harness 并重新打开。`Restart Harness`.
- **完全退出**：真正结束 Harness，不留在系统托盘。`Exit Harness`.
- **悬停保护**：按钮默认需要连续悬停 **1 秒** 才会启用；启用后高亮、显示名称和说明，这时点击才生效。移开指针会取消。
- **可调阈值**：在 **设置 → 重启与退出** 中把悬停时间调到 `0–10` 秒，步进 `0.1` 秒；`0` 表示悬停后立即可点。修改立即生效，并保存在当前浏览器。
- **中英双语**：按钮、提示和设置页随 DSH 界面语言切换。
- **仅在本机工作**：没有外部网络请求、遥测或后台常驻服务。

仅支持 **Windows 上的 DSH 桌面端（Electron）**。在网页版或其他系统上插件不会挂载按钮。

## 安装 / Install

要求：DSH `>=0.3.0-rc.5 <0.5.0-0`，Windows 桌面端。

插件上架后，可以在 DSH 的插件市场里搜索 `dsh-close-restart` 安装。

也可以直接从 GitHub 安装到你的 profile（把 `<profile>` 换成 `desktop` 或你的 profile 名）：

```sh
dsh plugin --profile <profile> add github:codelearnerlu/dsh-close-restart
```

或者下载本仓库 [Releases](https://github.com/codelearnerlu/dsh-close-restart/releases) 里的预构建 `dsh-close-restart.tgz`，按 DSH 的本地插件安装方式安装。装好后重新打开 Harness，标题栏右侧、窗口控制按钮左侧会出现两个小图标：左边是退出，右边是重启。

## 使用 / Usage

1. 把鼠标移到标题栏的重启或退出图标上，保持不动。
2. 达到设定的悬停时间后，按钮会高亮并弹出说明；此时点击才执行。
3. 提前点击或中途移开鼠标都不会触发动作。
4. 想改等待时间：打开 **设置 → 重启与退出**，拖动滑块或点「恢复默认 1.0 秒」。

> 这两个按钮等同于真正关闭应用：请先处理当前正在编辑或提交的内容。重启会启动新的 Harness 进程；退出则不会保留托盘入口。

点击后会显示「正在重启…」或「正在退出…」。如果操作已发出但应用 12 秒内仍未退出，提示会改为建议稍后重试。

## 工作原理 / How it works

```
client.js (仅 Windows DSH 桌面端加载)
  ├─ shell.overlay → 标题栏上方的重启 / 退出按钮与悬停计时
  └─ settings.section → 「重启与退出」设置页（localStorage）
             │ 仅当按钮已启用且被点击
             ▼
GET  /dsh-close-restart/token   获取本次激活随机生成的 32 字节令牌
POST /dsh-close-restart/action  {"action":"restart"|"quit"} + x-dsh-close-restart-token
             ▼
index.js (Host)
  └─ 拉起脱离宿主的短生命周期 helper
       └─ 结束当前 Harness；若为 restart，等待退出后重新启动同一可执行文件
```

### 安全边界

- 两条路由都显式声明 `auth: 'required'`，由 DSH 的 Web 路由准入校验请求；未获准入的请求在进入处理函数前就会被拒绝。
- 处理函数只接受环回地址（`127.0.0.1`、`::1`、`::ffff:127.0.0.1`）。
- 动作接口要求与本次插件激活绑定的随机令牌；令牌仅通过 GET 接口发给已通过 DSH 准入且来自环回地址的客户端。
- 动作仅允许 `restart` 或 `quit`，请求体上限 2 KiB；一次激活只接受一次动作，重复请求返回 `409`。
- 令牌仅保存在 Host 进程内存中，不写入磁盘；没有任何第三方依赖或安装脚本。

## 设置保存

悬停阈值保存在 DSH 客户端的 `localStorage`，键名为 `dsh.close-restart.hold-ms.v1`；修改立即对标题栏按钮和设置页生效。它属于当前浏览器配置，不会写入 profile 文件。

## 兼容性

| 项目 | 说明 |
|---|---|
| DSH | `>=0.3.0-rc.5 <0.5.0-0`（`engines.dsh`） |
| 系统 | Windows（`os: ["win32"]`） |
| 运行环境 | 仅 DSH Desktop / Electron；Web 版不显示按钮 |
| 运行时依赖 | 无 |
| 许可证 | MIT |

DSH 的兼容性检查会纳入预发布版本，所以上面的范围覆盖 `0.3.0-rc.5` 起的 `0.3.x`、DSH `0.4.0` 的各个预发布版与 `0.4.x`，不包含 `0.5.0` 及以后版本。

## 文件 / Files

| 文件 | 作用 |
|---|---|
| `index.js` | Host 插件：注册准入路由、校验请求、调度重启/退出 helper |
| `client.js` | 客户端：标题栏按钮、悬停保护、状态提示、设置页 |
| `cordis.patch.yml` | DSH bundle 挂载声明 |
| `locale/en.json`、`locale/zh.json` | 插件管理器显示用的标题与说明 |
| `icon.svg`、`assets/market-icon.png` | 重绘的矢量图标（白色重启箭头 + 暖金色电源符号）与由它直接渲染的 180px 商店图标 |
| `test/*.test.mjs` | Host 路由校验、清理与包元数据测试 |
| `CHANGELOG.md` | 版本记录 |
| `LICENSE` | MIT 许可证 |

## 开发与验证 / Development

需要 Node.js 24+（仅用于运行测试，插件本身没有构建步骤或 npm 依赖）。

```sh
npm test
npm run check
```

测试不会点击重启或退出按钮：Host 测试只覆盖路由注册、准入声明、参数校验与清理。界面动作依赖真实的 DSH Desktop 窗口；本仓库不包含自动化 GUI 冒烟测试。

## 许可证 / License

[MIT](LICENSE) © 2026 codelearnerlu
