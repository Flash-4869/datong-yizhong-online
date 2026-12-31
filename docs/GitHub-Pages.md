# 发布与维护

按[项目台账的发布决策](../PROJECT_CONTEXT.md#发布决策)，校园网页只发布到 GitHub Pages。常规建模、漫游、界面和日志更新到此完成。ChatGPT Sites 仅作为照片后台，旧版漫游页不再同步，也不作为发布验收依据。

[线上校园](https://flash-4869.github.io/datong-yizhong-online/) 使用 GitHub Pages 的分支发布方式。仓库的 **Settings → Pages → Deploy from a branch** 选择 `gh-pages` 和 `/ (root)`。`main` 保存全部源码，`gh-pages` 只保存 `web/` 内容。照片、Blender 原件和管理凭证都在仓库以外。

## 在本项目更新网页

1. 克隆 `main` 分支，在 `web/` 修改。推荐 Node.js 22.13 或更新版本。用 `npm run dev` 检查三维与全景，用 `npm test` 测试照片流程。
2. 如修改楼层、静态构件或通行路径，执行 `npm run build:routes`，一并提交生成的 `web/fixture-runs.js` 和 `web/drawings/paths.json`。实景导航改动另用 `npm run check:navigation` 核对各图纸示例点之间的往返路线。运行 `npm test`，再用 `npm run preflight` 核对文件名单、图纸、行走和查路数据。运行 `git status` 和 `git diff` 检查修改，确认所有提交均可公开，没有原始投稿、个人身份信息和密钥。把需要发布的更改提交至本地 `main`。
3. 使用有推送权限的 GitHub 账户并设置 Git 提交身份。运行 `node scripts/publish.mjs --publish`。该命令只支持原项目 HTTPS 远程地址，不强推。它把 `main` 的源码及 `web/` 对应的静态网页一起推送。若远端主分支已变化，请先拉取核对并合并。
4. 在 [Actions](https://github.com/Flash-4869/datong-yizhong-online/actions) 核对 Pages 构建，确认线上首页、模型、全景及照片接口均正常。核对 [Pages 更新日志](https://flash-4869.github.io/datong-yizhong-online/?updates)与本次提交的 `web/updates.json`。

## 维护更新日志

同步检查[项目台账](../PROJECT_CONTEXT.md)。修改相应正文、依据和待核事项，将页首独立一行写成 `**最近核对** YYYY-MM-DD HH:mm · 最新日志标题`，时间取日志原值。预检和正式发布都会比较时间与标题。正文是否反映实际变化由维护者复核。私有建模仓库引用本页所在仓库的台账，并记录本次公开提交及模型是否变化。

每次涉及校园页面、建模、服务或数据结构的迭代都要补充日志。先执行 `npm run record -- 建模 "更新标题" "访客在哪能看到什么变化"`，或直接在 `web/updates.json` 开头增加记录。分类可选建模、功能、交互、环境或问题修复。按北京时间从新到旧排列，保留旧记录和时间。补录历史时可选填已经公开的完整 Git 提交编号。一次发布中的多个改动可以分条记录。

共建成果可参照向阳街南门条目的 `community`，填写地点、公开说明和对比机位。每个机位在 `web/updates/` 添加同一镜头的 `名称-before.jpg` 与 `名称-after.jpg` 两张模型渲染图。不得写入私有原图、投稿标识、个人信息或审核备注。

实景光影对比用 `lighting`。每组沿用 `fieldwork` 的机位字段，再写入 `season`、`weather`、`hour`（北京时间小数小时），雪景可加 `snowHour`（雪停后的小时数）。主楼教室机位在 `place` 为 `teaching` 时可填 `floor`（1 至 5 的整数），旧链接默认二层。图书馆或后楼一层入口可填 `floor=1`。食堂室内机位区分 `floor=1` 和 `floor=2`，室外不填。两个版本用同样的画幅、视场角、动画时间和天气渲染，存为 `web/updates/<image>-before.jpg` 和 `-after.jpg`。机位可用 `?updates=environment&day=2026-12-24&view=light-melt` 直接打开。普通漫游链接保留自动时间和天气。

公开资料建模用 `fieldwork`，与投稿的 `community` 分开。每组机位填写 `name`、`image`、`place`、`text` 和 `camera`。相机参数按水平角、俯仰角、视场角、X、Y、Z 排列，前两项为弧度，视场角为度，坐标为米。同步补充[图文出处与未确认项](fieldwork.md)。

在本地查看 `?updates`，测试按日期和分类筛选、拖动对比与返回漫游。将日志和本次代码一起提交。`npm run preflight` 使用本地跟踪分支检查记录，正式发布脚本还会获取远端主分支和 Pages 分支，检查新增记录、历史留存和对比资源。纯文档或测试维护无需新增记录。

## 照片服务

仅在照片服务本身变更时单独维护原 Sites 项目。保留原域名、登录与[审核入口](https://datong-campus-archive.misty-pika-6829.chatgpt.site/?review)、投稿中转页、备用上传页、修模队列和 `/mcp` 授权取图服务。保留 `dist/client/` 中这些功能所依赖的资源，按需更新，避免用整个 `web/` 覆盖。若网页依赖新的后台接口，先核实后台已支持，再发布 Pages。

更新 Worker 时将 `server/worker.js` 打包为 ESM，放入 `dist/server/index.js`。归档根保留 `drizzle/` 迁移和站点自己的 `.openai/hosting.json`。存储绑定为 D1 的 `DB` 和 R2 的 `BUCKET`。已应用的 SQL 文件应保留，新的表结构调整追加迁移。

校模功能需要先发布带有 `drizzle/0002_worksheets.sql` 的照片服务，再发布 Pages。该迁移为原表新增两个可空字段，旧记录仍可访问。打包 Worker 时保留 `web/worksheet.js` 和 `web/inspection.js` 的相对路径和依赖。检查授权、标记隔离及撤回行为可运行 `node --test server/api.test.mjs tests/workbench.mjs tests/evidence.mjs`。

- `PAGES_ORIGIN` 为允许的网页来源，本项目为 `https://flash-4869.github.io`。公开前端在 `web/config.js` 设置照片服务的完整 HTTPS 来源，无路径。Pages 网页跨域请求此服务，开发环境和 Sites 照片工具访问各自的同源接口。
- 审核人员在照片服务网站完成 ChatGPT 登录，再进入「影像档案 → 照片审核」。仅在 Sites 注入可信身份的环境中配置 `MODERATOR_EMAIL`。该值仅存于服务端。其他部署平台不能信任用户传入的同名头，需自行接入身份认证。独立维护工具可选用服务端机密 `ADMIN_KEY`，网页中不保存此值。
- 投稿限制为单设备每日最多 20 张、全站每日 200 张、相册总数 2000 张。公开相册只展示单独授权且审核通过的照片。处理已撤回投稿时也要清理曾导出的内部副本。
- 私有或离线服务不可达时请检查页面是否提示「本机草稿模式」。草稿只存在当前浏览器，恢复后需手动提交。

## 修模队列

先部署带有 `drizzle/0003_studio.sql` 的审核站点和照片服务。将 `server/studio.js` 及 `web/panel.js` 纳入 Worker 打包，保留既有数据库与对象存储。再发布 GitHub Pages。服务端存储配对码摘要和任务，生成的两张渲染图仅允许管理员读取。公开接口 `GET /api/studio/active` 只提供已审核的窗格参数。未应用修订时返回空值。原模型是断网回退版本。

在本机运行 `npm run dev -- --owner` 后，可以用 `python3 model/studio.py --worker --out ~/dt-test --site http://127.0.0.1:3917` 连接本机临时审核服务。配对码在本机审核页生成，与线上相互独立。用有权测试的主楼照片验证，不要转发本机端口。队列和授权测试见 `tests/studio.mjs`。

另建分支或派生项目请调整发布脚本中的仓库名、页面地址及前后端来源，使用自己的存储和服务账号。参考 [GitHub Pages 发布设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
