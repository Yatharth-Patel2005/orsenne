"""Original yarn height fields. R/B hold signed slopes, G modulates roughness."""
import numpy as np
from PIL import Image
from pathlib import Path

path=Path('public/textiles')
path.mkdir(exist_ok=True)
n=1024
rng=np.random.default_rng(935)
y,x=np.mgrid[:n,:n]*2*np.pi/n
sin,cos=np.sin,np.cos
noise=rng.standard_normal((n,n))
a=96*x+.28*sin(13*y)+.17*cos(53*x+6*y)
b=82*y+.18*sin(9*x-5*y)+.19*sin(21*x)
knit=cos(a)+.76*cos(b+2.2*cos(a))+.27*cos(2*a+b)
for name,profile,nap,relief in [
    ('jersey',knit,.21,.22),
    ('twill',sin(a+b)+.32*cos(2*b)+.41*sin(2*a-b),.19,.27),
    ('fleece',.5*knit+.64*sin(3*b+sin(a)),.61,.21),
    ('nylon',sin(a)*cos(b)+.31*sin(2*a),.12,.125),
    ('satin',.81*cos(2*a)+.22*sin(b),.077,.076)]:
    h=relief*(profile+noise*nap)
    dx,dy=[np.roll(h,1,axis=k)-np.roll(h,-1,axis=k) for k in [1,0]]
    length=np.sqrt(1+dx*dx+dy*dy)
    data=np.stack([128+127*dx/length,226-41*h+6*noise,128+127*dy/length],axis=-1)
    Image.fromarray(((np.clip(data,0,252)/4).round()*4).astype('uint8')).save(path/(name+'.webp'),lossless=True,method=4)
