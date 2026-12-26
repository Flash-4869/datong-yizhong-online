# 向阳街校本部 · 两处室内示意复原

> 本页记录首次开放时的范围。新版本已增加食堂二层和图书馆北侧书库，另有连廊、录播教室、公寓等空间。详见[室内导览与资料核对](interior-evidence.md)。

[图书馆二层圆厅](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=library&v=-2.735,-0.077,68,-121.162,1.65,126.465) · [食堂一层用餐区](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=canteen&v=-1.204,-0.114,68,-107.695,1.65,-15.577) · [实景更新对比](https://flash-4869.github.io/datong-yizhong-online/?updates=model&day=2026-12-26&view=detail-room) · [项目台账](../PROJECT_CONTEXT.md)

2026 年 12 月 26 日开放。下图均为实景模式渲染。两处室内与原建筑使用同一套空间坐标，可以从校道走入。室内用途与陈设依据楼名和模型可容纳的空间设计，尚未取得足以核对房间分布的本部实拍资料。不要据此推断现实通行路线、房间数量或座位容量。

## 图书馆

| [借阅台](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=library&v=-1.12,-0.084,71,-120.784,1.65,111.64) | [圆厅阅览区](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=library&v=-2.735,-0.077,68,-121.162,1.65,126.465) |
| --- | --- |
| ![站在玻璃门内望向借阅台和书架](../web/thumb/library-inside-0.jpg) | ![从窗边连廊看向圆厅长桌](../web/thumb/library-inside-1.jpg) |

[署名近照](https://q7.itc.cn/q_70/images03/20260710/f4d785bd79664ee78b12a7cc3b332cf3.png)能辨认金色楼名、弧形玻璃幕墙、实墙基座和一侧外阶。沿用原模型的外阶与约 4.4 米高的平台，保持圆厅下方实墙完整。

模型中，从[校道](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=library)登上任一侧外阶，穿过平台玻璃门就能看到借阅台。面向借阅台左转，顺着书架和五个窗边座位前进，进入弧窗下的圆厅。圆厅设一张长桌、十把椅子和阅读灯，环形过道可走通。二层其他区域与一层暂未开放。

优先核对平台玻璃门与金字墙的相对位置、门内到圆厅的真实连接方式，以及书架和阅览桌的形制。圆厅用途本身也待确认。

## 学生食堂

| [用餐区](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=canteen&v=-1.204,-0.114,68,-107.695,1.65,-15.577) | [打饭窗口](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=canteen&v=-1.95,-0.057,68,-117.83,1.65,-12.37) |
| --- | --- |
| ![用餐区的四人餐桌、餐盘与吊灯](../web/thumb/canteen-inside-0.jpg) | ![窗口上方的示意招牌与排队栏杆](../web/thumb/canteen-inside-1.jpg) |

校友确认食堂在图书馆以北、宿舍以南。[2022 年报道](https://daydaynews.cc/zh-cn/hotcomm/3156581.html)提到上下两层。原有东门雨棚继续沿用，尚无照片证明其具体形制。只模拟了一层东侧一段用餐空间。

从[东侧校道](https://flash-4869.github.io/datong-yizhong-online/?mode=real&start=canteen)上短阶，经中间敞开的门进入。中央通道两边各有九张四人桌，共 72 个示意座位。尽头有四个打饭窗口，招牌和餐盘内容均为示例。未划定厨房、楼梯和二楼的格局。

优先核对带楼名的入口全貌、入口朝向窗口的空场全景和桌椅近照。不要拍摄或提交含有可识别个人信息的照片。按原有审核和授权流程收图，后续由负责人手动发起复核。

## 交互与复核

- 电脑按 F 或手机点下方地点名，可选择同一建筑的两个室内机位或回到楼外。按 E 或点当前动作进入、切换位置或就近入座。再次操作或移动起身。分享链接保留座位，打开分享链接后起身回到可走的相邻过道。
- [坐标与通行区域](../web/commons-layout.js)、[门及门槛](../web/commons.js)、[图书馆](../web/library.js)与[食堂](../web/dining-room.js)使用同一组入口基准。沿用建筑外壳，实景加载时开洞。简约沙盘、原始模型和全景图不做室内开洞。
- 在仓库根目录运行 `node --test --test-isolation=none tests/commons.mjs tests/classroom.mjs tests/lighting.mjs`。检查楼外台阶与室内地面相接、门洞和走廊没有旧墙、所有座位可达且能起身，以及更新日志的同机位对比。
- 复拍时保留相同画幅、机位、季节、时间与天气。额外检查雨雪留在窗外，夜晚能看清室内灯具与地面。普通漫游跟随大同实况，对比回放锁定相应的预览条件。
