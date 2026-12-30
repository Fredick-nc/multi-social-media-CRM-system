# 七渠道能力与编辑策略

面向运营者的逐项步骤和异常处理见[七渠道运营手册](operations.md)。2026-12-30 补充核对了[抖音投稿审核](https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/video-management/douyin/create-video/video-create)、[TikTok 自用限制](https://developers.tiktok.com/docs/en/content-sharing-guidelines)、[Facebook 主页排期](https://business-auth.facebook.com/business/learn/lessons/introduction-meta-business-suite)与 [X 自动化规则](https://help.x.com/en/rules-and-policies/x-automation)。X 网页只供本人操作，不以浏览器脚本代替官方接口。公众号和视频号未能从公开入口取得完整官方说明，手册引用操作示例，实际账号仍待核验。

调研于 2026-12-28。这里区分公开文档、拟议接入和真实账号授权。已通过小红书官方页面完成一次获准的私密图文发布和指标回读。未提交应用审核，未验证其余平台权限。页面里的「模拟直发」只表示演示路径。

|渠道|本地演练|真实接入与验证项|创作和复盘重点|
|---|---|---|---|
|小红书|后台确认|[分享开放平台](https://agora.xiaohongshu.com/doc/)介绍客户端分享与唤起发布工具。先交付素材和文案，通过[创作服务平台](https://creator.xiaohongshu.com/)核对后提交。[网页联调](xiaohongshu.md)已验证一篇新稿的私密权限与指标回读。商家工具授权不能推定有通用笔记直发权限。|标题给出场景与结果，竖版首图、分步清单。能拿到数据时比较收藏和有效咨询。|
|抖音|模拟直发|[创建视频](https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/video-management/douyin/create-video/video-create)需要申请对应发布能力并取得绑定授权，核对 `video.create.bind`。先上传素材再创建作品，审核中的作品不可直接计为公开成功。[特定视频数据](https://developer.open-douyin.com/docs/resource/zh-CN/mini-app/develop/server/basic-abilities/video-id-convert/user-video-data/video-data)是小程序场景示例，需单独核实目标应用的读权限。|先展示结果，再拍过程，短字幕、单一提问。查看公开状态、播放、评论与完播，按实际可读字段展示。|
|微信公众号|后台确认|先走[公众号后台](https://mp.weixin.qq.com/)。按主体、认证状态、订阅号或服务号核对草稿、发布、群发和统计权限。候选流程为草稿 → 提交 → 查询状态。访问[微信发布说明](https://developers.weixin.qq.com/doc/service/guide/product/publish.html)及[状态查询](https://developers.weixin.qq.com/doc/subscription/api/public/api_freepublish_get.html)未取得可读原文，候选流程仅参考[服务号文档镜像](https://api.catndroid.cn/developers.weixin.qq.com/doc/service/guide/product/publish.html)，须在后台复核。|标题、摘要、封面、图文排版分开维护。发布与向订阅者群发分开审批，关注阅读和表单线索。|
|微信视频号|后台确认|[视频号助手](https://channels.weixin.qq.com/)可作为官方网页入口。本次未核实适用于此项目的通用后台发布 API。视频号与公众号单独绑定、单独验权。|竖屏口播、原生字幕、明确封面主题。完成后人工登记链接和观察时间，核对转发和咨询。|
|TikTok|后台确认|[Content Sharing Guidelines](https://developers.tiktok.com/doc/content-sharing-guidelines/) 对 Direct Post 明确列出自用和内部团队管理账号上传工具不适用。当前用途走 [TikTok Studio](https://www.tiktok.com/tiktokstudio) 手动操作。若未来面向创作者开放服务，再评估[草稿上传或直发](https://developers.tiktok.com/docs/en/content-posting-api-overview)、审核、显式同意、可见性选择等条件。|按地区重写开头、字幕和标签，逐项核实音乐权利和互动设置。比较同语言受众的观看与咨询。|
|Facebook|模拟直发|面向 Page，使用 [Pages API](https://developers.facebook.com/docs/pages-api/posts/) 和对应 Page 令牌，核对管理任务、`pages_manage_posts` 等权限和访问级别。[Insights](https://developers.facebook.com/docs/graph-api/reference/insights/) 另验权限和指标，不承诺个人动态代发。|主页社群提问、主图及带来源标识的链接。优先比较点击与有效线索。|
|X|模拟直发|[创建帖子](https://docs.x.com/x-api/posts/create-post)要有用户上下文及发帖权限。核实开发者方案、额度与费用，媒体和文本按各自要求处理。按作品 ID 读取[可用指标](https://docs.x.com/x-api/fundamentals/metrics)。|先给结论，再给证据或链接，校验字符计算规则。按允许字段看回复、转发与点击。|

## 每接一个真实账号，先填这张卡

|检查项|应留下的记录|
|---|---|
|主体|平台、账号类型、实际授权 ID、脱敏显示名、所属工作空间、验证时间|
|应用|应用类型、审核状态、回调地址、测试与生产区分、审核证据位置|
|权限|分别验证身份读取、媒体上传、草稿、提交、状态查询、指标、互动。记录允许、拒绝或未核实|
|限制|媒体类型、尺寸时长、声明、隐私选项、频次和费用。保留来源链接和验证日期|
|恢复|撤销入口、过期重连、对账方式、人工接手入口、责任人|
|验收|经批准的测试任务、真实回执、可见性或拒绝证据、指标样本、重复回调测试结果|

不保存真实令牌到这张卡或代码仓库。规则会变化，运行时以平台返回和本账号的有效授权为准。未获准的能力维持关闭。
