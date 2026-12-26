"""F1-75 landmark camera solver. Numeric points only. No image processing.
Run from this project's root with python (numpy + scipy). Pixel measurements
are picked on 1500px-wide optical windows from the source credit sheet.
X aft, Y up, Z driver's left. Positions in metres, projection pinhole.
"""
from pathlib import Path
import json, sys
import numpy as np
from scipy.optimize import least_squares

# Boxes at rolled image-space extrema. Invisible edges are left blank.
# Each 2D single-point observation is marked at the centre of its feature.
# angular prior in degrees, elevation, image clock, approximate px/m, center x/y and distance
data={
 0:dict(label='右前低机位',tire='C4',window=[671,194,1211,4399],p=[-112,2,2,320,692,390,94],
  F=[646,410],R=[183,391],fb=[601,292,806,527],rb=[149,279,363,504],ob=[1093,281,1273,519],
  nose=[1101,477],tip=[1111,480],fw=[778,486],fo=[1347,466],fh=[719,371],oh=[1290,358],tc=[686,156],rt=[264,192],ro=[557,184],lk=[633,282],mk=[963,275]),
 7:dict(label="左前近景",tire="C2",window=[608,323,286,1823],p=[-22,4,-2.5,270,879,353,65],
  F=[495,389],R=[1434,338],fb=[373,282,583,480],rb=[1307,236,None,431],ob=[247,254,440,None],q=[None,204,None,None],
  nose=[79,438],tip=[64,443],fw=[238,470],fo=[82,407],fh=[373,366],oh=[212,320],tc=[914,143],ro=[1444,144],lk=[741,265]),
 10:dict(label="右后侧",tire="C4",window=[793,420,518,2609],p=[153,4,-10,222,773,440,85],
  F=[1194,404],R=[456,532],fb=[1094,325,1258,483],rb=[350,450,528,612],ob=[None,320,None,None],q=[None,None,None,616],
  fw=[1390,418],fh=[1282,359],tc=[705,315],ro=[220,422],lk=[929,370]),
 5:dict(label="左侧",tire="C4",window=[612,75,222,1589],p=[6,4,-2.5,250,835,334,85],
  F=[370,379],R=[1261,342],fb=[284,290,468,466],rb=[1171,248,1353,429],
  ob=[None,263,481,None],q=[None,220,None,None],nose=[73,423],tip=[65,425],fw=[136,443],fh=[251,356],tc=[847,161],ro=[1390,161],lk=[636,270]),
 6:dict(label="左后侧",tire="C2",window=[606,55,242,1611],p=[12,5,-10.6,249,817,365,95],
  F=[339,480],R=[1202,314],fb=[258,389,448,568],rb=[1115,214,1305,400],
  ob=[None,343,519,None],q=[None,182,None,None],nose=[99,558],tip=[89,563],fw=[124,573],fh=[224,470],tc=[806,189],ro=[1357,107],lk=[595,333]),
 8:dict(label="左前方",tire="C3",window=[674,0,339,1500],p=[-54,8,5,323,818,392,40],
  F=[739,479],R=[1403,402],fb=[575,357,801,595],rb=[1232,281,1468,510],ob=[158,315,None,None],
  nose=[224,549],tip=[213,552],fw=[540,571],fo=[36,518],fh=[646,447],oh=[129,394],tc=[855,173],rt=[1385,186],ro=[1130,161],lk=[837,322],mk=[545,297]),
 12:dict(label="迎面偏左",tire="C3",window=[806,0,18,1553],p=[-76,5,5.6,420,818,493,55],
  F=[1054,601],R=[1406,504],fb=[855,437,1089,755],rb=[1192,341,1435,650],ob=[174,368,399,685],q=[560,277,None,None],
  nose=[491,684],tip=[486,689],fw=[927,718],fo=[119,643],fh=[1008,556],oh=[176,471],tc=[854,188],rt=[1253,214],ro=[860,174],lk=[994,392],mk=[526,344]),
 11:dict(label="右前侧",tire="C4",window=[754,0,636,2396],p=[-155,2,0,235,703,447,105],
  F=[1018,457],R=[204,456],fb=[933,367,1122,541],rb=[126,365,321,543],ob=[None,351,1263,522],
  nose=[1395,493],tip=[1404,496],fw=[1236,509],fo=[1408,496],fh=[1119,423],oh=[1299,401],tc=[667,262],rt=[122,302],ro=[230,289],lk=[804,364]),
 15:dict(label="右前方",tire="C4",window=[996,814,335,2907],p=[-139,5,-12.1,235,663,713,90],
  F=[859,683],R=[205,824],fb=[795,585,965,769],rb=[138,728,336,907],ob=[None,525,1212,707],
  nose=[1243,642],tip=[1255,645],fw=[1054,700],fo=[1331,618],fh=[933,630],oh=[1226,555],tc=[610,545],rt=[140,690],ro=[283,643],lk=[699,622]),
 2:dict(label="迎面偏右",tire="C4",window=[865,1505,1305,4808],p=[-94,4,-13,405,725,527,100],
  F=[364,634],fb=[339,477,533,778],ob=[972,322,1188,637],rb=[275,443,None,744],q=[None,292,None,None],
  nose=[796,637],tip=[794,644],fw=[401,724],fo=[1167,551],tc=[653,235],rt=[419,336],ro=[814,232],lk=[479,438],mk=[920,336]),
 1:dict(label="右后方",tire="C4",window=[884,404,1125,3886],p=[105,5,-5,370,743,500,95],
  F=[1282,456],R=[994,524],fb=[1126,323,1316,599],rb=[803,385,1023,659],q=[226,432,443,704],
  tc=[737,237],rt=[760,319],ro=[366,351],lk=[1027,343],ex=[572,495],light=[568,564]),
 3:dict(label="弯中迎面",tire="C4",window=[767,805,691,2423],p=[-76,2,11,365,833,423,88],
  F=[994,505],R=[1318,550],fb=[825,357,1033,637],rb=[1124,392,1356,676],ob=[212,237,428,527],
  nose=[480,496],tip=[477,501],fw=[868,572],fo=[163,430],fh=[951,440],oh=[226,302],tc=[859,171],rt=[1232,291],lk=[965,345],mk=[550,259])
}
# Use visible centre-lock, tyre envelope, and wing planform as references.
# Larger uncertainty on features that could be occluded, steering changes or setup.
def landmarks(side):
 s=side
 return dict(F=(-1.8,.36,s*.974,2.8),R=(1.8,.36,s*.979,2.8),
 nose=(-3.076,.166,0,7),tip=(-3.129,.157,0,9),fw=(-2.767,.152,s*.96,7),fo=(-2.767,.152,-s*.96,7),
 fh=(-2.281,.494,s*.97,9),oh=(-2.281,.494,-s*.97,9),
 rt=(2.347,.965,s*.480,7),ro=(2.347,.965,-s*.480,8),rw=(2.457,.73,s*.526,12),
 lk=(-.72,.739,s*.563,10),mk=(-.72,.739,-s*.563,10),
 tc=(.126,1.11,0,5),ex=(2.357,.517,0,9),light=(2.445,.36,0,8))

def make_rubber(x,s):
 a=np.linspace(0,2*np.pi,96,endpoint=False)
 v=.1525 if x<0 else .2025;w=.187 if x<0 else .227
 r=np.array([[.295,w],[.328,w*.64+v*.36],[.344,w*.29+v*.71],[.351,v],[.358,v-.017],[.36,.03]])
 rad,lat=r[:,0,None],r[:,1,None]
 return np.vstack([np.stack([x+rad*np.cos(a),.36+rad*np.sin(a),s*(.812 if x<0 else .772)+i*lat*np.ones_like(a)],-1).reshape(-1,3) for i in [-1,1]])

def basis(p):
 th,el,roll=np.deg2rad(p[:3]); c=np.cos; s=np.sin
 z=np.array([s(th)*c(el),s(el),c(th)*c(el)])
 x=np.array([c(th),0,-s(th)])
 y=np.cross(z,x)
 return np.array([x*c(roll)+y*s(roll),y*c(roll)-x*s(roll),z])
def project(p,xyz):
 xyz=(np.array(xyz)-np.array([0,.36,0]))@basis(p).T
 uv=xyz[...,:2]*[p[3],-p[3]]/(1-xyz[...,2:3]/p[6])
 return uv+np.array(p[4:6])
def unproject(p,uv,i,k):
 a=np.array([0,.36,0])+p[6]*basis(p)[2]
 xy=(np.array(uv)-p[4:6])/[p[3],-p[3]]
 b=np.array([0,.36,0])+xy@basis(p)[:2]
 return a+(b-a)*((k-a[i])/(b[i]-a[i]))
def fit(index,report=False,focus=None):
 d=data[index];p0=d['p'];s=1 if np.cos(np.deg2rad(p0[0]))>0 else -1
 marks=landmarks(s)
 names=[key for key in d if key in marks]
 points=np.array([marks[key] for key in names])
 target=np.array([d[key] for key in names])
 boxes={key:make_rubber(x,z) for key,x,z in [('fb',-1.8,s),('rb',1.8,s),('ob',-1.8,-s),('q',1.8,-s)] if key in d}
 def err(p,show=False):
  r=project(p,points[:,:3])
  e=r-target
  values=list((e/points[:,3:4]).flatten())
  if show:print(' '.join('%s: %d,%d'%(key,*np.rint(xy)) for key,xy in zip(names,e)))
  for k,pts in boxes.items():
   a=project(p,pts)
   pred=np.concatenate([a.min(0),a.max(0)])
   gaps=pred-np.array(d[k],float)
   if show:print(k, *np.rint(gaps))
   for j,t in enumerate(gaps):
    if np.isfinite(t):
     dev=[5,3,5,4][j] if k in ['fb','rb'] else [8,5,8,7][j]
     values.append(t/dev)
  return values+[(p[1]-p0[1])/7,(p[2]-p0[2])/4,np.log(p[6]/p0[6])/.61]
 res=least_squares(err,p0,bounds=([p0[0]-16,-1.5,p0[2]-7,130,320,230,15],[p0[0]+16,20,p0[2]+7,600,1160,880,310]),loss='soft_l1',f_scale=1.4,xtol=1e-9)
 p=res.x
 if report:print(index,d['tire'],p.round(3))
 if report:
  err(p,True)
  if abs(p0[0])<40 or abs(p0[0])>135:
   for key,z in [('tc',0),('nose',0),('tip',0),('fw',.966),('fh',.966),('rt',.49),('lk',.58)]:
    if key in d: print(key,unproject(p,d[key],2,z*s).round(3)[:2])
 # Reframe very tall windows symmetrically in photo and model space.
 # Keep the signature in the lower right of view 3 intact.
 final={3:[836,773,679,2273],10:[579,420,705,2609],11:[517,0,750,2396],15:[605,814,696,2907],1:[704,404,1220,3886],2:[788,1505,1370,4808]}
 window=final.get(index,d['window'])
 scale=window[3]/d['window'][3]
 gaps=np.linalg.norm(project(p,points[:,:3])-target,axis=1)*scale
 p[3]*=scale
 p[4:6]=(p[4:6]+np.array(d['window'][1:3]))*scale-np.array(window[1:3])
 # Approximate steering angles in the most frontal cornering views. These
 # are display offsets in degrees, not recorded telemetry or tyre setup.
 steer={0:3.1,2:6.4,3:-3.6,8:-2.4,12:-3.8,15:1.65}.get(index,0)
 return {'name':d['label'],'tire':d['tire'],'window':window,'pose':p.tolist(),'axes':basis(p).tolist(),
         'steer':steer,'errors':{name:round(float(gap),2) for name,gap in zip(names,gaps)}}

if __name__=='__main__':
 cameras={str(i):fit(i,'-v' in sys.argv) for i in data}
 Path('src/angles.json').write_text(json.dumps(cameras,indent=1,ensure_ascii=False)+'\n',encoding='utf-8')
