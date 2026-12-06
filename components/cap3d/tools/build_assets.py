import json, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

SRC='cydeon-logo.webp'
OUT='out'  # create this folder first
im=np.array(Image.open(SRC).convert('RGBA')).astype(np.float32)/255
A=im[...,3]; RGB=im[...,:3]*A[...,None]
L=0.299*RGB[...,0]+0.587*RGB[...,1]+0.114*RGB[...,2]
H,W=A.shape

def smoothstep(e0,e1,x):
    t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)

# ---------- 1. Eagle silhouette (alpha, component with the eagle only) ----------
m=(A>0.5).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(m,connectivity=8)
eagle_id=max(range(1,n),key=lambda i:st[i,4])
eagle=(lab==eagle_id).astype(np.uint8)
eagle=cv2.morphologyEx(eagle,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
ex,ey,ew,eh=cv2.boundingRect(eagle)

# ---------- 2. CD monogram (bright strokes inside the CD region) ----------
reg=np.zeros((H,W),bool); reg[405:720,350:735]=True
cd=((L>0.20)&(A>0.5)&reg).astype(np.uint8)
cd=cv2.morphologyEx(cd,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
cd=cv2.morphologyEx(cd,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
n2,l2,s2,_=cv2.connectedComponentsWithStats(cd,connectivity=8)
big=max(range(1,n2),key=lambda i:s2[i,4])
cd=(l2==big).astype(np.float32)
cd=cv2.GaussianBlur(cd,(0,0),1.6); cd=(cd>0.5).astype(np.uint8)
cx,cy,cw,ch=cv2.boundingRect(cd)

# ---------- 3. SVG export (shared 1080x1080 coordinate system) ----------
def contours_to_path(mask,eps=0.9):
    cs,hier=cv2.findContours(mask.copy(),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    d=[]
    for c in cs:
        if cv2.contourArea(c)<18: continue
        c=cv2.approxPolyDP(c,eps,True)[:,0,:].astype(np.float64)
        N=len(c)
        if N<4: continue
        s=f"M{c[0,0]:.1f},{c[0,1]:.1f}"
        for i in range(N):
            p0,p1,p2,p3=c[(i-1)%N],c[i],c[(i+1)%N],c[(i+2)%N]
            c1=p1+(p2-p0)/6; c2=p2-(p3-p1)/6
            s+=f"C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
        d.append(s+"Z")
    return "".join(d)

eagle_d=contours_to_path(eagle); cd_d=contours_to_path(cd,0.7)
head='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080">'
open(f'{OUT}/eagle-silhouette.svg','w').write(head+f'<path fill="#87602B" fill-rule="evenodd" d="{eagle_d}"/></svg>')
open(f'{OUT}/cd-monogram.svg','w').write(head+f'<path fill="#E0B967" fill-rule="evenodd" d="{cd_d}"/></svg>')
open(f'{OUT}/front-emblem.svg','w').write(head+
  f'<g id="eagle"><path fill="#87602B" fill-rule="evenodd" d="{eagle_d}"/></g>'
  f'<g id="cd-monogram"><path fill="#E0B967" fill-rule="evenodd" d="{cd_d}"/></g></svg>')

# ---------- 4. Thread textures ----------
RAMP=np.array([[0,(88,60,26)],[0.35,(135,96,43)],[0.62,(196,154,75)],[0.85,(224,185,103)],[1,(240,212,140)]],dtype=object)
stops=np.array([r[0] for r in RAMP],dtype=np.float32)
cols=np.array([r[1] for r in RAMP],dtype=np.float32)/255
def ramp(t):
    return np.stack([np.interp(t,stops,cols[:,k]) for k in range(3)],-1)

def stitch_field(Lg, size, seed):
    """Thread-like streaks following feather direction (line-integral convolution)."""
    rng=np.random.default_rng(seed)
    Ls=cv2.GaussianBlur(Lg,(0,0),2.0)
    gx=cv2.Sobel(Ls,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(Ls,cv2.CV_32F,0,1,ksize=3)
    jxx=cv2.GaussianBlur(gx*gx,(0,0),6); jyy=cv2.GaussianBlur(gy*gy,(0,0),6); jxy=cv2.GaussianBlur(gx*gy,(0,0),6)
    theta=0.5*np.arctan2(2*jxy,jxx-jyy)       # dominant gradient direction
    dx=-np.sin(theta); dy=np.cos(theta)       # perpendicular = along the feather
    # weak orientation -> default to a diagonal satin direction
    coh=np.sqrt((jxx-jyy)**2+4*jxy**2)/(jxx+jyy+1e-6)
    dx=np.where(coh<0.15,0.8,dx); dy=np.where(coh<0.15,0.6,dy)
    h,w=Lg.shape
    noise=rng.random((h,w)).astype(np.float32)
    gx_,gy_=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    acc=noise.copy(); cnt=1
    for sgn in (1,-1):
        for s in range(1,size+1):
            mx=(gx_+sgn*s*dx).astype(np.float32); my=(gy_+sgn*s*dy).astype(np.float32)
            acc+=cv2.remap(noise,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); cnt+=1
    acc/=cnt
    acc=(acc-acc.mean())/(acc.std()+1e-6)
    return np.clip(0.5+0.28*acc,0,1)

def build(name,crop,alpha_mask,target_w,seed):
    x,y,w,h=crop
    rgb=RGB[y:y+h,x:x+w]; Lc=L[y:y+h,x:x+w]; a0=alpha_mask[y:y+h,x:x+w].astype(np.float32)
    th=int(round(h*target_w/w))
    rs=lambda arr,interp=cv2.INTER_AREA if target_w<w else cv2.INTER_CUBIC: cv2.resize(arr,(target_w,th),interpolation=interp)
    Lc=rs(Lc); a0=rs(a0)
    cov=a0*smoothstep(0.08,0.20,Lc)                      # thread coverage (dark gaps = bare fabric)
    cov=cv2.GaussianBlur(cov,(0,0),0.7)
    st=stitch_field(Lc,9,seed)
    t=np.clip((Lc-0.10)/0.70,0,1)**0.85
    col=ramp(t)
    col*= (0.86+0.28*st)[...,None]                       # thread streak modulation
    col=np.clip(col,0,1)
    # fill bare areas with mid-gold so mip-maps do not create dark fringes
    col=np.where(cov[...,None]>0.02,col,np.array([196,154,75],np.float32)/255)
    rgba=np.dstack([col,cov])
    Image.fromarray((rgba*255).astype(np.uint8),'RGBA').save(f'{OUT}/{name}-color.png',optimize=True)
    # height: padded satin dome + feather relief + thread streaks
    binm=(cov>0.5).astype(np.uint8)
    dist=cv2.distanceTransform(binm,cv2.DIST_L2,5)
    pad=np.clip(dist/(target_w*0.006),0,1)**0.6
    relief=cv2.GaussianBlur(Lc,(0,0),1.3)
    hgt=(0.45*pad+0.30*relief+0.25*(st-0.5)*2*0.5+0.12)*cov
    hgt=np.clip(hgt,0,1)
    Image.fromarray((hgt*255).astype(np.uint8),'L').save(f'{OUT}/{name}-height.png',optimize=True)
    hb=cv2.GaussianBlur(hgt,(0,0),0.8)
    gx=cv2.Sobel(hb,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(hb,cv2.CV_32F,0,1,ksize=3)/8
    k=2.2*target_w/512
    nx=-gx*k; ny=gy*k; nz=np.ones_like(nx)   # +Y = image top (OpenGL convention)
    ln=np.sqrt(nx*nx+ny*ny+nz*nz); nx/=ln; ny/=ln; nz/=ln
    nrm=np.dstack([nx*0.5+0.5,ny*0.5+0.5,nz*0.5+0.5])
    Image.fromarray((nrm*255).astype(np.uint8),'RGB').save(f'{OUT}/{name}-normal.png',optimize=True)
    return th,col,cov,nrm

pad=10
ecrop=(ex-pad,ey-pad,ew+2*pad,eh+2*pad)
eth,col,cov,nrm=build('emblem',ecrop,eagle,1024,1)
ccrop=(cx-6,cy-6,cw+12,ch+12)
cth,*_=build('cd',ccrop,cd,256,2)

# cd position inside the emblem crop (for reference/debug)
meta=dict(emblem=dict(width=1024,height=eth,aspect=1024/eth,crop=ecrop),
          cd=dict(width=256,height=cth,aspect=256/cth,crop=ccrop,
                  inEmblem=dict(cx=(cx+cw/2-ecrop[0])/ecrop[2],cy=(cy+ch/2-ecrop[1])/ecrop[3])))
json.dump(meta,open(f'{OUT}/emblem-meta.json','w'),indent=2)
print(json.dumps(meta,indent=1))

# ---------- 5. Preview: relief-lit emblem on black twill ----------
h,w=cov.shape
rng=np.random.default_rng(0)
fab=np.full((h,w,3),0.075,np.float32)+rng.normal(0,0.006,(h,w,1))
Lg=np.array([-0.45,0.55,0.70]); Lg/=np.linalg.norm(Lg)
n=nrm*2-1; ndl=np.clip(n@Lg,0,1)
Hv=np.array([0,0,1.0]); hv=(Lg+Hv); hv/=np.linalg.norm(hv)
spec=np.clip(n@hv,0,1)**28*0.35
lit=col*(0.42+0.75*ndl[...,None])+spec[...,None]*np.array([1,0.88,0.6])
out=fab*(1-cov[...,None])+np.clip(lit,0,1)*cov[...,None]
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(f'{OUT}/emblem-preview.png')
