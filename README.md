# Duolingo Gold - Shadowrocket

多邻国脚本 Shadowrocket 版：注入 Gold 订阅解锁会员 + 数值拉满。基于 Minis 的 Loon 插件移植。

## 功能
- 注入 Gold 订阅（shopItems + subscriptionConfigs + subscriberLevel=GOLD）→ 去广告 / 无限红心
- 能量 9999、时间宝 999、安全盾至 2099、成就全满、XP ×5
- 宝石与连胜天数保持真实数值，不伪造

## 安装

### 1. 导入脚本
Shadowrocket → 我的模块 → 脚本 → ➕ 添加脚本：

| 项目 | 内容 |
| --- | --- |
| 类型 | 响应 (HTTP Response) |
| 名称 | Duolingo Gold |
| 行为 | 修改 |
| URL 正则 | `^https?:\/\/[^\/]+\.duolingo\.(com|cn)\/` |
| 脚本 | `https://cdn.jsdelivr.net/gh/hungle1409/duolingo@main/duolingo_gems_shadowrocket.js` |

### 2. 开启 MITM
设置 → MITM → 安装证书 → 在 iOS 设置 → 通用 → VPN与设备管理 → 信任证书。

主机名添加：