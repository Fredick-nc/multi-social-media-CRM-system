# Orbit 独立演示站

[orbit.aurocenix.com](https://orbit.aurocenix.com/) 由单独的 Cloudflare Pages 项目 orbit-aurocenix 提供静态页面。域名只增加 orbit 记录。项目采用直接上传，Git 推送不会自动发布新版本。

## 三个运行环境

|入口|数据源|可执行动作|
|---|---|---|
|公开演示域名|data/demo.ts 的虚构样例和单个标签页的 sessionStorage|本地模板、模拟投递、演示线索和排期。关闭标签页会结束演示调度|
|本机 4310|独立的本机演示数据库|模拟工作流和本机看板入口|
|本机 4312|本机私有笔记快照|只读查看已采集的官方指标|

公开包不包含本机服务、浏览器配置或私有数据目录。编译时去除读写后端、官方后台跳转和本机监控页。页面的连接策略禁止网络数据请求。弹窗使用虚构资料，禁用浏览器存储时退回内存。访客可以体验编辑，不能登录真实平台。域名是公开的，请勿录入真实资料。

## 更新演示版

1. 运行 `npm run check`、`npm run test:ui` 和 `npm run test:xhs`。检查工作树与样例图片。
2. 使用装有 Chrome 和 zip 的开发机运行 `npm run package:demo`。该命令单独构建到 dist/orbit-public，运行无后端浏览器测试，再只打包本次构建清单里的 JS 和 CSS、两页 HTML、图标、七张样例图和响应头。输出路径会打印到终端。不会清空历史构建目录。
3. 复核压缩包清单与本次内容，只将该 ZIP 交给 orbit-aurocenix 的新部署入口。不要上传仓库、web/dist 或整个 dist 文件夹。保留上个已验证版本，便于回退。
4. 核实 HTTPS 首页、带指纹的脚本、移动端主流程和创作助手能打开。核实 /api/workspace、/api/xhs/observations、/xiaohongshu 和 /data/private/xiaohongshu/metrics.jsonl 返回 404，首页的 Content-Security-Policy 包含 connect-src 'none'。
