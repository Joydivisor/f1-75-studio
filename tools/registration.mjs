// Attribution and calibrated camera references for the offline photo viewer.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const json=n=>JSON.parse(readFileSync('src/'+n+'.json','utf8'))
const {photos,license,author}=json('photos')
const camera=json('angles')
const titles={'C2':'硬胎','C3':'中性胎','C4':'软胎'}
const rows=photos.map(f=>{
 const {tire,pose}=camera[f.id]
 const files=['photo/p'+f.id+'.jpg','studio/s'+f.id+'.jpg','geometry/o'+f.id+'.svg','thumb/t'+f.id+'.jpg']
 for(const file of files)if(!existsSync('compare/'+file))throw new Error(file+' missing')
 const pair=['实拍','影棚','轮廓'].map((t,i)=>'['+t+']('+files[i]+')')
 const angles=pose.slice(0,3).map(n=>n.toFixed(1)+'°')
 return ['[**'+f.seq+'** '+f.name+'](index.html#'+f.id+')','['+f.code+']('+f.source+')',f.original.join(' × '),f.title,tire+' '+titles[tire],angles.join(' / '),pair.join(' · ')].join(' | ')
})
const result=`# Ferrari F1-75 · 法国站实拍

[打开 12 组同机位对照](index.html)　·　[回到影棚](../index.html)

2022 年法国大奖赛，保罗·里卡尔赛道，夏尔·勒克莱尔的 16 号赛车。照片出自 [${author}](https://www.flickr.com/people/162711824@N04)，经 Wikimedia Commons 提供，采用 [CC BY 2.0](${license}) 许可。下表中每个编号链接至对应原作。本站对照片做了取景裁切、等比缩放及 JPEG 编码。滑动和轮廓模式用网页图层进行比较。

| 机位 | 原作 | 原图尺寸 | 观察重点 | 配胎 | 方位 / 仰角 / 滚转 | 对照文件 |
|---|---|---|---|---|---|---|
${rows.map(r=>'| '+r+' |').join('\n')}

## 怎么看

用前后轮心、前翼端板、车顶摄像机及后翼外缘等可见点估算相机位置。三维模型只换机位和对应的轮胎、前轮角度，保留统一影棚和车身比例。切到「轮廓」可检查翼尖和车身边界，再用「同角度看 3D」绕车观察。照片中的运动模糊、地面起伏和负载会影响局部对齐。

四组对照总览使用第 01、02、04、10 组。细节图「75 周年标志」取自第 06 组，「侧箱与发动机罩」取自第 02、05 组。两张细节对比图均对实拍作了局部裁切并添加图注。
`
writeFileSync('compare/实拍资料与标定.md',result)
console.log('Photo credits and fitted views',rows.length)
