# Orbit CRM

面向个人创作者的多账号内容运营与线索管理原型。默认打开运营概览，集中查看渠道表现、今日排期和待办。在本地完成一稿多发演练、逐账号确认、异常恢复和线索跟进。

**项目阶段为本地评审。** 单机、单工作空间，无真实 CRM 登录。连接状态、历史报表和投递均为演示。改写采用本地文本规则，封面为样例，未连接大模型、平台账号、媒体上传或第三方数据接口。网页内的官方后台链接只在点击时打开。[小红书监控](http://127.0.0.1:4312/xiaohongshu)另行读取真实笔记的本机快照，工作台原有报表仍为演示。已通过常用 Chrome 读取既有笔记，未提交新笔记。独立的 `npm run xhs` 浏览器助手需要自己的登录状态。请使用虚构资料。

[小红书网页联调](docs/xiaohongshu.md) · [产品规划](docs/product.md) · [七渠道接入矩阵](docs/channels.md) · [架构与状态机](docs/architecture.md) · [设计基线](design/context.md) · [验证记录](design/qa.md) · [工程规范](CONTRIBUTING.md)

![运营概览](design/overview.png)

[查看手机布局](design/mobile.png) · [查看多账号改稿](design/compose.png)

## 小红书实测看板

构建完成后运行 `npm run xhs:desk`。本机看板只读取 data/private/xiaohongshu/metrics.jsonl，采集方式见[小红书网页联调](docs/xiaohongshu.md)。

## 快速启动

使用 Node.js 24.12 或更新版本和 npm。当前环境验证版本为 Node.js 25.6.0、npm 11.8.0。已安装依赖的工作区只需运行 `npm run dev`。新工作区首次运行以下命令。

```sh
npm ci
npm run dev
```

打开 [http://127.0.0.1:4310](http://127.0.0.1:4310)。只有需要改端口时才需要按 [.env.example](.env.example) 建立本机 .env。开发服务不提供自动热更新，改前端后刷新，改服务端后重新启动自己的开发实例。构建版用 `npm run build` 再运行 `npm start`。同一端口只运行一个实例。

### 两分钟体验

1. 选择「新建内容」，输入标题和正文，勾选小红书及抖音。点击「生成渠道版本」，分别修改。
2. 选择「立即处理」并「确认模拟发布」。在同一个详情页查看抖音的模拟回执和小红书的待确认任务。
3. 对小红书点「模拟确认完成」后，从该账号「登记线索」。在「客户线索」里调整跟进阶段，再查看来源。
4. 在「发布日历」选择未来日期试排期，在「Agent 中心」暂停或恢复调度。已排期任务可以按账号取消。定时任务依赖本机服务运行，停机期间的到期任务在重新启动后检查。
5. 要试恢复流程，可先选初始未连接的 TikTok 账号。提交后模拟重连，再重试该目标。TikTok 仍会进入后台确认。

首次运行从 [data/demo.ts](data/demo.ts) 按本机日期生成样例，之后每次读取 `data/private/orbit.sqlite`。打开工作区不会自动重置排期。演示数据是明文，请不要录入真实客户或凭据。需要临时空白演练环境时可用 `PORT=4311 node main.ts --dev --memory` 打开独立的内存样例，退出后不保留修改。

## 目录与验证

项目使用 TypeScript 同构实现 Agent 分层。依赖由 package.json 和 package-lock.json 管理，入口为 main.ts，无额外 Python 服务。

|路径|职责|
|---|---|
|main.ts|唯一应用入口，选择开发/构建静态资源、初始化存储及调度|
|web/src|React 应用、页面、弹窗和分区样式|
|src/shared|前后端共享类型、平台目录和展示状态|
|src/api、src/utils|本机 HTTP 接口、参数校验和错误转换|
|src/agent|agent.ts 处理指令，executor.ts 处理到期任务，state.ts 管理快照，memory.ts 记录事件|
|src/tools、src/models、src/prompts|演示投递工具、规则适配器、未来模型提示词边界|
|data、logs|示例、私有库与日志占位。私有数据和运行日志不入库|
|tests|Agent、工具、API 和浏览器流程|
|design、docs|体验基线、界面截图、验收记录、产品与架构决策|

```sh
npm run check
npm run test:ui
```

第一条运行单元和 API 测试、类型检查、前端构建及格式检查。第二条需要本机安装 Google Chrome，使用刚构建的 web/dist、随机回环端口和内存数据库。两组测试均不访问真实社交平台。
