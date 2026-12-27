# 校园一日

[实景入口](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=lesson) · [看 42 秒无声短片](https://flash-4869.github.io/datong-yizhong-online/updates/campus-day.mp4) · [12 组同机位对比](https://flash-4869.github.io/datong-yizhong-online/?updates=model&day=2026-12-26&view=day-lesson) · [项目台账](../PROJECT_CONTEXT.md)

在实景里按 **T** 打开「校园一日」，按 **G** 在同一片段内换机位。手机点右上角菜单，再点「校园一日」。选好片段后，重新打开面板，底部会出现另一处机位。点「回到现在」保留当前位置，恢复当地日期、时刻、天气和积雪估算。按 **E** 或点「入座」坐到附近的空座，移动或再次操作即可起身。

[同一间教室从上课到静校](indoor-day.md)记录了陈设和灯光的切换规则。预演短片保留拍摄时的模型，进入实景可查看当前版本。

## 片段和机位

每行两个链接，均可自由走动。片段选用不同季节的代表日，按示例上学日安排。演示中的师生、上课时间、班额、值日地点、借阅和打饭流程均为创作设定。

| 北京时间 | 第一处 | 第二处 | 可以看到什么 |
| --- | --- | --- | --- |
| 08:20 | [后门](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=lesson) | [讲台](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=lesson&angle=second) | 老师讲题，学生看书、记笔记、抬头听讲 |
| 10:05 | [走廊](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=break) | [黑板边](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=break&angle=second) | 交谈、走动、擦黑板 |
| 12:06 | [餐桌旁](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=lunch) | [打饭窗口](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=lunch&angle=second) | 排队、打饭、端餐盘、坐下用餐、离座 |
| 15:30 | [圆厅](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=library) | [借阅台](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=library&angle=second) | 选书、递书、盖章、在阅览席翻页 |
| 16:48 | [篮球场](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=sports) | [足球场](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=sports&angle=second) | 运球、防守、两人传球、跑道慢跑 |
| 19:40 | [窗边](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=evening) | [后门](https://flash-4869.github.io/datong-yizhong-online/?mode=real&moment=evening&angle=second) | 亮灯后的自主学习 |

## 日期依据

普通访问使用北京时间，浏览器无需提供定位。学期内的周一至周五模拟到校、上课、课间、午饭、午休、阅读、课外活动、晚饭、晚自习、放学及静校。周末白天仅有少量活动，寒暑假及法定假期静校。

| 项目 | 覆盖范围和公开来源 |
| --- | --- |
| 2026 年寒假 | 2 月 7 日至 3 月 4 日。[大同市政府《全市中小学寒假时间确定》](https://dt.gov.cn/dtszf/jyjbmdt/202512/1efb1822381746d58f9376e398cd6e56.shtml) |
| 2026 年暑假 | 7 月 10 日至 8 月 23 日。[大同市政府《本市中小学校7月10日起放暑假》](https://ai.dt.gov.cn/dtszf/tzggnr/202606/12b6cdb099a146c48fea7daa950405e2.shtml) |
| 2027 年寒假 | 1 月 22 日至 2 月 21 日。[大同市政府公布的寒假时间](https://www.dt.gov.cn/dtszf/gaozhongjiaoyu/202612/3b83a1414da24307aec1c52219391103.shtml) |
| 法定节假日 | 国务院办公厅公布的 [2026 年](https://www.beijing.gov.cn/zhengce/zhengcefagui/202511/t20251104_4258873.html)、[2027 年](https://gaj.wuhan.gov.cn/jmzx/gwyxx/202611/t20261106_2875651.html) 放假日期。学校调课安排待核实。 |
| 校服 | [2025 级报到公示转载](https://www.sohu.com/a/912661613_121123766)支持春秋蓝白、红白拼色和夏季藏青白款式。校友确认冬季男女统一穿深蓝色外套。 |

校历只取上述普通高中已公布的区间，首尾均含。未收录的学期按星期和已知节假日估算。周末调课、考试、临时停课和实际到校人数无法从这些来源推断。后续补充假期时需核对普通高中对应的开学日期。未使用个人照片、课表名单或在校记录。

## 维护和核对

- [时段、日历与机位](../web/school-day.js)定义北京时间和镜头起点。选择片段会切换到预览光照，手调时间后继续使用示例上学日。分享保留地点、视角、楼层、天气、片段与第二机位选项，不冻结某个动画帧。切回简约模式会退出片段。
- [动线](../web/campus-scenes.js)从既有座椅、楼层和球场计算站位。每间教室 36 套桌椅，课堂示意安排 26 位学生，晚自习 21 位。按当前楼层和视野生成附近人物，避免把全校人数当成统计值。借阅动作每 31 秒循环，端餐动作每 38 秒循环。
- [动作](../web/pupil.js)和[道具](../web/school-props.js)共用手部目标点。人体和服装按[形状合并绘制](../web/people-kit.js)。[调度](../web/campus-life.js)负责近景裁剪、让出玩家当前座位和室外投影。人物采用预设路线，不参与刚体碰撞，靠近镜头时会避让显示。朝向、机位和左右手位置都按网页的米制坐标检查。
- 雨、雪、雾及道路或草地积雪达到设定值时，暂停跑步、运球和传球，减少室外人流。下雨时部分行人撑伞。系统开启「减少动态效果」后人物停在静态姿态。简约模式继续使用原有的[小人](../web/students.js)和[路线](../web/routes.js)。
- [动作回归测试](../tests/school-day.mjs)检查日期边界、40 间教室、87 个公共座位、运动天气、运动轨迹和姿态矩阵。[机位测试](../tests/lighting.mjs)核对 12 对 1920 × 1200 的 WebGL 渲染、天气与分享地址。短片为同一场景的固定机位分段渲染，字幕标注模拟时间。静态背景按机位复用，人物按 24 帧每秒重绘。
- 每次改动同时核对[项目台账](../PROJECT_CONTEXT.md)、[更新日志](../web/updates.json)和私有 Blender 总装。网页运行完整动作。总装保留分场机位、关键角色动画及背景人物姿态。动画预演不含网页的实时天气、交互与后期着色。
