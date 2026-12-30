import {southFront,westGate} from './dining-plan.js?v=46';
import {axis,beds,paths,outline} from './layout.js?v=11';
// 模型坐标以米为单位，东为 +x，南为 +z，y 是标签悬挂高度。w、d 对应东西宽度和南北进深。
const plan=['高中部报到示意图','https://www.sohu.com/a/1048315728_121123766'];
const exam=['考点路线图','https://www.douyin.com/video/7512813312600132924'];
export const shelter={x:-8.4,z:-147.44,w:66.2,d:22.6};
// Old shared links and photo records used a separate ID for the white roof.
export const canonicalPlace=id=>id==='pavilion'?'bike':id;
export const inShelter=(x,z)=>Math.abs(x-shelter.x)<=shelter.w/2+.5&&Math.abs(z-shelter.z)<=shelter.d/2+.5;
export const tennisCourts=[35.8,54.1];
// 西侧楼群由南向北。南北只表示相对方位，不代指楼号或住宿分配。
const canteen={id:'canteen',name:'学生食堂',zone:'设施',x:-130,y:15.5,z:-13.1,w:51.8,d:58.6};
const south={id:'dorm-south',name:'宿舍南楼',zone:'设施',x:-127.75,y:21,z:-62.65,w:55.7,d:18.9};
const north={id:'dorm-north',name:'宿舍北楼',zone:'设施',x:-127.55,y:21,z:-136.7,w:54.7,d:17.4};
export function westBuildingAt(x,z){
  for(const b of [canteen,south,north]){
    if(Math.abs(x-b.x)<=b.w/2+.55&&Math.abs(z-b.z)<=b.d/2+.55)return b.id;
  }
  // Include projecting entrance canopies on both sides of the dining hall.
  if(Math.abs(x-canteen.x)<5.13&&z>southFront&&z<southFront+2.82)return canteen.id;
  if(x>=-104.1&&x<=-99.8&&Math.abs(z-canteen.z)<5.8)return canteen.id;
  if(Math.abs(x-south.x)<5.9){
    if(z>=-76.3&&z<=-72)return south.id;
    if(z>=-128.1&&z<=-123.8)return north.id;
  }
  if(x<-95&&x>-159&&z>85&&z<142)return 'library';
}
export const landmarks = [
  {
    id: 'gate', name: '向阳街南门', zone: '风物',
    x: -15.85, y: 13, z: 140.15, w: 45.2, d: 8.6,
    info: '穿过向阳街南门，正前方是博学楼（1）和楼前广场。进门右转，沿树带之间的校道往北走，就能到演运中心。',source:plan
  },
  {
    id: 'teaching', name: '主教学楼', zone: '教学',
    x: -13.15, y: 25, z: 64.75, w: 130.3, d: 29.3,
    info: '正对南门的主教学楼是博学楼（1）。穿过楼后的连廊就是博学楼（2），再往北是中央庭院。',source:exam
  },
  {
    id: 'badge', name: '校徽与雨棚', zone: '风物',
    x: -13.15, y: 23.6, z: 67.75, w: 19.9, d: 2.7,
    info: '主楼入口的屋脊下方嵌着圆形校徽。红底正中是金色的「博」字，外圈上方写着「崇德树人，博学求真」。'
  },
  {
    id: 'corridor', name: '教学连廊', zone: '教学',
    x: -13.15, y: 22, z: 43.35, w: 19.5, d: 14.5,
    info: '玻璃连廊串起博学楼的前后两栋楼。沿树下的小路向东走，出了楼间的院子就能望见演运中心。',source:exam
  },
  {
    id: 'courtyard', name: '中央庭院', zone: '风物',
    x: -13, y: 1.4, z: -17, w: 128, d: 56,
    ground:[-13.15,2.05,8,0,.124],
    info: '从博学楼（2）往北走，穿过开阔的庭院，正对着博士楼（1）的门廊。门前两侧的弧形小路从树丛之间穿过，通向东西两边的校道。',source:exam
  },
  {
    id: 'track', name: '田径场', zone: '运动',
    x: 152.85, y: 1.4, z: -4.95, w: 28, d: 32,
    info: '从东南弯道望向前方，白色分道线沿着红色跑道转入直道，左手边就是足球场的角旗。'
  },
  {
    id: 'court', name: '篮球场', zone: '运动',
    x: 151, y: 1.4, z: 75, w: 32.5, d: 100,
    info: '校园东南角的篮球场沿围网一字排开。白线勾出三分弧和罚球区，篮架后面是成排的树木。'
  },
  {
    id: 'field', name: '东操场上空', zone: '运动',
    x: 118.4, y: 1.4, z: -70.15, w: 97.8, d: 178.3,
    info: '从空中向西看，红色跑道环绕着深浅相间的绿茵场。越过蓝色看台和树带，就能看见教学楼。'
  },
  {
    id: 'overview', name: '校园鸟瞰', zone: '总览',
    x: 2, y: 26, z: -8.5, w: 340, d: 307,
    info: '从向阳街向北望，教学楼和庭院依次展开。沿西侧从图书馆往北走，依次是学生食堂、宿舍南楼和宿舍北楼。东侧是操场。'
  },
  // 自由探索的机位独立于 tour.json 的九站路线。orbit 末三项为距离、水平角和俯仰角。
  {
    id:'library',name:'图书馆',zone:'设施',
    x:-123,y:17,z:129,w:58,d:52,
    orbit:[-130,0,122,82,-.87,-.59],ground:[-104,2.05,139,-1.15,.22],
    info:'进南门往西走，临街的圆厅和连廊就是图书馆。沿西侧校道向北，穿过树荫就能看到学生食堂。',
    note:'楼址依据校园回忆，导览牌为模型增设'
  },
  {
    ...canteen,
    orbit:[-128,1,-14,94,-1.04,-.62],ground:[-91.5,2.05,-4,-1.1,.17],
    info:'学生食堂在图书馆北边、两栋宿舍南边。从居中的食堂南门出来，右转沿路直走就是校园西门。2022 年的报道记载，食堂上下两层，面积超过 6,000 平方米，当时能容纳 2,500 多人同时就餐。',
    note:'楼址、南门位置和西门通路由校友确认。东门白柱和雨棚参照未标楼名的旧照，南门、西门的外观和室内分区为示意。',
    source:['食堂服务纪实','https://daydaynews.cc/zh-cn/hotcomm/3156581.html']
  },
  {
    ...south,
    orbit:[-127,2,-65,78,-2.58,-.57],ground:[-118,2.05,-93,-2.7,.25],
    info:'从食堂继续往北，先到这栋学生宿舍。绕到楼的北面，穿过有圆形花坛的院子，就能到达另一栋宿舍。',
    note:'南楼按方位称呼。实景门厅参照学生公寓旧照，门洞位置和开间为估算'
  },
  {
    ...north,
    orbit:[-128,2,-134,78,-.55,-.56],ground:[-137,2.05,-106,.41,.25],
    info:'校园西北角的学生宿舍靠近柳航里。站在朝南的门廊前，隔着院子里的花坛就能看到宿舍南楼。',
    note:'北楼按方位称呼。两楼沿用同一组公寓外观特征，具体差异有待补拍'
  },
  {
    id:'bike',name:'自行车棚',zone:'设施',...shelter,y:6.5,
    orbit:[-9,-3,-147,60,.42,-.48],ground:[-29,2.05,-132,1.01,.14],
    info:'从博士楼往北走，网球场西侧那排白色拱顶就是自行车棚。车棚紧挨校园北墙，墙外是柳航里。',
    note:'位置与用途依据校园回忆，车架排列和车辆数量为示意'
  },
  {
    id:'hall',name:'演运中心',zone:'设施',
    x:98.4,y:17,z:51.7,w:50.8,d:40.2,
    orbit:[93,1,51,88,1.08,-.51],ground:[55,2.05,49,1.71,.285],
    info:'从南门进校右转，沿教学楼东侧的路向北走，右手边就是演运中心。它在田径场南侧、篮球场西侧，2026 级高一新生在这里报到。',source:plan,
    note:'报到图可核对楼址。实景西门的弧形雨棚和转角玻璃参考校园组图，照片中的楼名待核'
  },
  {
    id:'boshi',name:'博士楼',zone:'教学',
    x:-13.15,y:24,z:-54.7,w:125.5,d:55,
    orbit:[-13,2,-62,102,-.34,-.54],ground:[-24,2.05,-18,.37,.21],
    info:'中央庭院北面是博士楼（1），再往北是博士楼（2）。两楼之间由连廊相接，楼群北边能看到自行车棚和网球场。',source:exam
  },
  {
    id:'tennis',name:'网球场',zone:'运动',
    x:44.95,y:1.3,z:-141,w:34.1,d:32,
    orbit:[45,-4,-141,50,-.55,-.81],ground:[35.8,2.05,-126,.09,-.065],
    info:'从博士楼北侧向东走，能看到两片并排的蓝色硬地网球场。西边是白色拱顶的自行车棚，东边紧邻田径场的北弯道。',source:exam
  }
];

// 博学楼（1）两翼各四段，按实景模型的屋脊位置排列。端部和门厅另列。
export const teachingBays=[-1,1].flatMap(side=>Array.from({length:4},(_,i)=>
  [axis+side*(18.855+9.41*i),60.78+1.91*i,9.41,16.7]));
// 主要建筑屋顶投影的简化矩形 [中心 x, 中心 z, 宽, 深]，不含台阶、球场和绿地。
export const footprint = [
  [-15.85, 140.15, 45.2, 8.6],
  [-70.425,66.65,10.97,17.54], [axis,60,28.3,19], [44.125,66.65,10.97,17.54],
  [-13.15, 43.35, 19.5, 14.5], [-13.15, 26.6, 125.5, 19.2],
  // 北侧教学区
  [-13.15, -54.7, 125.5, 19.4], [-13.15, -72, 19.5, 16], [-13.15, -89.4, 119.5, 19.2],
  // 西侧宿舍、食堂和图书馆
  ...[north,south,canteen].map(({x,z,w,d})=>[x,z,w,d]),
  [-126.9, 95, 58.4, 14], [-147.8, 109.5, 16.6, 15], [-141.25, 126, 29.7, 18.2],
  [-122.7, 114.4, 7.8, 25.2], [-122.7, 131.7, 14.5, 14.5],
  // 东南区
  [98.4, 51.7, 50.8, 40.2], [104.5, 86.75, 47.2, 31.1], [113.5, 116.9, 24.2, 29.2],
  [110.5, 136, 31.6, 6.8]
];
export const roofs=footprint.concat(teachingBays);

// The same drawing is used to navigate and to annotate a photo. No GPS input.
export function campusPlan(content,labels=false){
  const box=([x,z,w,d])=>'<rect x="'+(x-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'" rx="2"/>';
  const areas=(strips,fill)=>'<g fill="'+fill+'">'+strips.map(strip=>
    '<polygon points="'+outline(strip,6).map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')+'"/>').join('')+'</g>';
  return '<svg viewBox="-180 -182 364 350" role="img" aria-label="向阳街校本部平面示意图，上北下南">'+
    '<rect x="-168" y="-161" width="340" height="306" rx="9" fill="#f7f2e5"/>'+
    '<path d="M-84-159V144M60-121V134M-95 11H67M-84-116H63M-13 11V-44M-159 51H-95M-138 28V78M-174 '+westGate.z+'H-95M-130 16V21" fill="none" stroke="#dfdacd" stroke-width="5"/>'+
    areas(paths,'#dfdacd')+areas(beds,'#acc59c')+
    roofs.map(box).join('')+'<circle cx="-122.7" cy="131.7" r="8.3"/><circle cx="-129" cy="-102" r="9" fill="#91b496" stroke="#d6ddc5" stroke-width="4"/>'+
    '<path d="M-135 16h10M-168 16v2M-168 24v2" stroke="#385f62" stroke-width="3.1"/>'+
    '<rect x="70" y="-159" width="98" height="178" rx="49" fill="#cf8264"/><rect x="81" y="-147" width="76" height="155" rx="39" fill="#83b891"/>'+
    '<rect x="135" y="25" width="32" height="100" fill="#75aba5"/>'+
    '<g fill="#f7faf9" stroke="#33706f">'+box([shelter.x,shelter.z,shelter.w,shelter.d])+'</g>'+
    tennisCourts.map(x=>'<rect x="'+(x-8)+'" y="-157" width="16" height="32" fill="#679abb"/>').join('')+
    (labels?'<g fill="#284756" text-anchor="middle" font-size="12" font-weight="600">'+
      [[0,-166,'柳航里'],[shelter.x,shelter.z+4,'自行车棚'],[-13,65,'博学楼'],[-13,-50,'博士楼'],[-13,-11,'中央庭院'],[-130,99,'图书馆'],[-162,37,'西门'],
       ...[canteen,south,north].map(b=>[b.x,b.z+4,b.name]),[119,-64,'田径场'],[99,56,'演运中心'],[-16,161,'向阳街南门']]
        .map(([x,z,name])=>'<text x="'+x+'" y="'+z+'">'+name+'</text>').join('')+'</g>':'')+
    content+'</svg>';
}
