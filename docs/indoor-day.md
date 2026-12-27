# 从晨读到静校，观察同一间教室

[更新前后对比](https://flash-4869.github.io/datong-yizhong-online/?updates=model&day=2026-12-27&view=study-review) · [回到校园](https://flash-4869.github.io/datong-yizhong-online/) · [主楼尺寸与依据](classroom.md) · [室内资料核对](interior-evidence.md)

四个链接都从博学楼（1）二层东一教室后门看向黑板，使用同一相机位置、焦距和冬季晴天。进入后可自由走动。按电脑的 T 键或在手机的校园菜单选择「校园一日」可切到其他片段。

| 北京时间 | 同机位漫游 | 观察位置 |
| --- | --- | --- |
| 08:20 | [上课](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=teaching&v=-2.02,-0.171,67,9.41,1.65,61.45&season=winter&weather=clear&moment=lesson) | 讲台有老师，桌面有笔记，黑板上是数学课的抛物线。 |
| 10:05 | [课间](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=teaching&v=-2.02,-0.171,67,9.41,1.65,61.45&season=winter&weather=clear&moment=break) | 走近讲台，可以看到值日生和留有粉笔痕的黑板。 |
| 19:40 | [晚自习](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=teaching&v=-2.02,-0.171,67,9.41,1.65,61.45&season=winter&weather=clear&moment=evening) | 黑板换成自习提示。从过道走近南窗，桌椅和灯管的倒影会随视角移动。 |
| 22:33 | [静校](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=teaching&v=-2.02,-0.171,67,9.41,1.65,61.45&season=winter&hour=22.55&weather=clear&school=sample) | 书包和散放的文具收起，椅子推回桌下。主灯熄灭，窗外天光和走廊照明仍可见。 |

![二层东一教室的晚自习模型渲染](../web/updates/study-review-after.jpg)

## 哪些是已知信息

沿用校友确认的每层东西两翼各四间教室、中央和两端都有楼梯，以及大台阶下可以进入一层的布局。沿用原来五层、每间 36 套课桌椅的复原设定。房间代码仅用于漫游定位。每层给八间教室分配不同的示例内容，每层轮换顺序。二层从东一到东四分别为数学、物理、语文、地理，从西一到西四分别为英语、历史、化学、生物。板书、课本、学习小组卡和座位上的物品全部为示意，没有学生姓名、真实班号或成绩。

本次没有使用新增照片。资料能确认的建筑用途、外观和缺口见[室内核对表](interior-evidence.md)。墙面和木材的色泽、桌套磨损、被褥折法、窗口卷帘、灯具开关和作息时刻均为建模选择。对比的两边均为模型渲染，不能用于判断真实校园现状或开放时间。

## 时间与场景

平时用校园的北京时间和[校历](school-day.md)。选择「校园一日」或用带有 `school=sample` 的实景链接时，改用示例上学日，便于在周末重看。恢复实时后重新应用校历。当前时间和选定场次直接决定状态，可向前或向后调时间，也可直接从分享链接进入。

| 位置 | 变化 |
| --- | --- |
| [食堂窗口](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=canteen&v=-1.95,-0.057,68,-117.83,1.65,-12.37&season=winter&weather=clear&moment=lunch) | 示例午餐和晚餐时段显示菜盆、餐盘和窗口照明。两层同步，收餐后卷帘落下，桌面清空。 |
| [图书馆地方文献区](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=library&v=-2.575,-0.064,70,-132.436,1.65,90.725&season=winter&weather=clear&hour=19.66667&school=sample) | 阅览台灯和顶灯分开调光。静校时收起摊开的图册、纸笔和自习用品，书架保留常设藏书。 |
| 博士楼、演运中心 | 录播教室上课时显示物理投影、题板和讲义，其余时间屏幕待机。场馆计分牌按活动时段切换。 |
| 学生公寓 | 南楼在示例夜间展开被褥，白天叠起。北楼自习室的台灯和学习用品随阅览状态变化。 |

## 维护和复核

- [房间与作息](../web/indoor-routine.js) 调用已有的 [schoolDay](../web/school-day.js)。每个房间用固定种子重新排列 18 对用品组合，保留左右关系、原有座位坐标和通道。复制近景批次时同步更新座位映射，切换时间只改变可见性与椅子偏移。
- [局部光照](../web/indoor-light.js) 从静态几何提取遮挡、玻璃和灯具范围。[表面材质](../web/interior-finish.js) 用实际日照、云量、降水和积雪修正间接光，在近处表现木边、织物、金属和地面细节。这些是实时近似，经过走廊或从室外观察时不会逐窗渲染反射。
- [教室窗玻璃](../web/window-light.js) 只在当前教室南窗进入视野时使用镜像相机。倒影取自该房间的真实三维构件及人物。镜面之外保留透明玻璃。着色器模拟雨滴和冬季边缘结雾，不依赖外部图片。
- 运行 `node --test --test-isolation=none tests/indoor-day.mjs tests/classroom.mjs tests/interiors.mjs`，核对 40 间教室的布局、状态互斥、镜像裁剪、入座、通路与机位。发布前还需执行全套测试与 `npm run preflight`。
- 私有总装的 00 场景中，1–1015 帧保留「校园一日」，1016–1039 帧保留 24 个室内固定机位。1040–1048 帧依次为上课、课间、晚自习、静校、供餐、收餐、公寓夜间、阅览灯和收书熄灯。各帧按网页同一套规则安排陈设和灯组。Blender 使用独立材质节点和灯光，网页的镜面、降水和实时气象保留在浏览器中。
