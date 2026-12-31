"""BAMS's own mesentery, opened like a fan, placed on the Z-Anatomy organs.

Writes one more source file, "90 BAMS mesentery.glb", that make_lesson_models.py cuts like the others.
Drawn by calculation: the root follows the organs it crosses (uncinate process, D3, inferior vena cava,
right ureter, right gonadal vessels). The bowel is shortened and spread out so the fan can be seen.
Space: metres, x to the patient's left, y up, z to the front.

Run: python make_mesentery.py <folder of the unzipped models>
"""
import json, math, os, struct, sys
import numpy as np

FINE = False  # True for close renders in Blender
rng = np.random.default_rng(7)
PARTS = {}
def pick(light, fine): return fine if FINE else light
def obj(name, V, F, *_, **__): PARTS.setdefault(name, []).append((np.asarray(V, float), [tuple(map(int, f)) for f in F]))

# ---------- curves
def spline(P,n):
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)**.5)]; 
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); t=np.linspace(0,d[-1],n*4); out=[]
    k=np.r_[d[0]-(d[1]-d[0]),d,2*d[-1]-d[-2]]
    for x in t:
        i=min(max(np.searchsorted(d,x,side="right")-1,0),len(P)-2); p0,p1,p2,p3=Q[i:i+4]; t0,t1,t2,t3=k[i:i+4]
        a1=(t1-x)/(t1-t0)*p0+(x-t0)/(t1-t0)*p1; a2=(t2-x)/(t2-t1)*p1+(x-t1)/(t2-t1)*p2; a3=(t3-x)/(t3-t2)*p2+(x-t2)/(t3-t2)*p3
        b1=(t2-x)/(t2-t0)*a1+(x-t0)/(t2-t0)*a2; b2=(t3-x)/(t3-t1)*a2+(x-t1)/(t3-t1)*a3
        out.append((t2-x)/(t2-t1)*b1+(x-t1)/(t2-t1)*b2)
    return resample(np.array(out),n)
def resample(P,n):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,s[-1],n)
    return np.stack([np.interp(t,s,P[:,i]) for i in range(3)],1)
def length(P): return float(np.linalg.norm(np.diff(P,axis=0),axis=1).sum())
def at(P,u):
    x=np.clip(np.asarray(u),0,1)*(len(P)-1); i=np.minimum(x.astype(int),len(P)-2); f=(x-i)[...,None]; return P[i]*(1-f)+P[i+1]*f

# root: duodeno-jejunal angle -> ileocaecal junction, in front of uncinate process, D3, IVC, right ureter, gonadal vessels
ROOT=spline([(0.026, 1.086, 0.044), (0.0195, 1.0878, 0.0508), (0.0115, 1.0885, 0.0517), (0.0029, 1.0872, 0.0521), (-0.0033, 1.0837, 0.0519), (-0.0067, 1.0776, 0.0517), (-0.0082, 1.0692, 0.0514), (-0.0088, 1.0614, 0.0512), (-0.0095, 1.0534, 0.0499), (-0.0105, 1.0462, 0.0482), (-0.0121, 1.0391, 0.0465), (-0.0147, 1.0313, 0.0446), (-0.0177, 1.0245, 0.0429), (-0.0217, 1.0174, 0.0409), (-0.0258, 1.0113, 0.0392), (-0.0304, 1.0055, 0.0375), (-0.0359, 0.9995, 0.0356), (-0.0411, 0.9943, 0.0339), (-0.0472, 0.9889, 0.032), (-0.053, 0.9842, 0.0302), (-0.0588, 0.9797, 0.0285), (-0.0654, 0.9749, 0.0266), (-0.0714, 0.9706, 0.0249), (-0.078, 0.966, 0.023)],400)
# base line of the free edge
BASE=spline([(.026,1.086,.044),(.052,1.088,.056),(.080,1.066,.066),(.093,1.025,.070),(.091,.982,.071),(.074,.940,.069),(.043,.910,.066),(.006,.899,.061),(-.028,.906,.054),(-.054,.927,.043),(-.071,.949,.031),(-.079,.966,.023)],1600)
NU=1400; U=np.linspace(0,1,NU)
WAVES=11.5
def smooth01(x): x=np.clip(x,0,1); return x*x*(3-2*x)
env=smooth01(U/.045)*smooth01((1-U)/.05)
ph=2*np.pi*(WAVES*(U+.012*np.sin(2*np.pi*2.3*U+.7)))
base=at(BASE,U); T=np.gradient(base,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
rootu=at(ROOT,U); 
out=base-rootu; out-= (out*T).sum(1)[:,None]*T; out[:4]=out[4]; out[-4:]=out[-5]
out[:,2]*=.3; n0=np.linalg.norm(out,axis=1)[:,None]; out/=np.maximum(n0,1e-9)
k=81; ker=np.hanning(k); ker/=ker.sum()
out=np.stack([np.convolve(np.pad(out[:,i],k//2,mode="edge"),ker,"valid") for i in range(3)],1); out/=np.linalg.norm(out,axis=1)[:,None]
front=np.cross(out,T); front/=np.linalg.norm(front,axis=1)[:,None]; front*=np.sign(front[:,2:3]+1e-9)
amp=(.0125-.002*U)*(1+.18*np.sin(2*np.pi*3.1*U+1)); 
wave=out*(np.sin(ph)*amp*env)[:,None]+front*((.0065*np.sin(ph*.5+.6)+.003*np.sin(ph+1.1))*env)[:,None]
GUT=base+wave
RAD=np.interp(U,[0,.06,.4,.6,1],[.0098,.0108,.0100,.0088,.0074])

# ---------- sheet
def sheet(u,v,off=0.):
    """u along the bowel, v from root (0) to bowel (1); off = distance in front of the mid plane"""
    u=np.asarray(u,float); v=np.asarray(v,float)
    r=at(ROOT,u); b=at(base,u); w=at(wave,u); 
    p=r*(1-v)[...,None]+b*v[...,None]+w*(np.clip(v,0,1.2)**3.2)[...,None]
    e=np.interp(u,U,env)
    p[...,2]+= .010*np.sin(np.pi*np.clip(v,0,1))*e            # belly of the fan
    p[...,2]+= .0022*np.sin(2*np.pi*WAVES*u*.5+1.3)*np.sin(np.pi*np.clip(v,0,1))**2*e
    if np.any(off): p=p+normal(u,v)*np.asarray(off)[...,None] if np.ndim(off) else p+normal(u,v)*off
    return p
def normal(u,v):
    h=2e-3; a=sheet(np.clip(u+h,0,1),v)-sheet(np.clip(u-h,0,1),v); b=sheet(u,np.clip(v+h,0,1))-sheet(u,np.clip(v-h,0,1))
    n=np.cross(a,b); l=np.linalg.norm(n,axis=-1)[...,None]; n=n/np.maximum(l,1e-12); return n*np.where(n[...,2:3]<0,-1,1)
def half(v): return .00075+.0005*np.sin(np.pi*np.clip(v,0,1))

# window cut in the anterior layer
WU,WV,WA,WB=.655,.53,.052,.20
def inside(u,v,g=1.): return ((np.abs(u-WU)/(WA*g))**2.6+(np.abs(v-WV)/(WB*g))**2.6)<1
uu=np.unique(np.r_[np.linspace(.004,.996,pick(170,900)),np.linspace(WU-WA*1.05,WU+WA*1.05,pick(40,160))])
vv=np.unique(np.r_[np.linspace(0,1,pick(11,64)),np.linspace(WV-WB*1.03,WV+WB*1.03,pick(12,40))]); nu,nv=len(uu),len(vv)
gu,gv=np.meshgrid(uu,vv,indexing="ij")
def rim(u,v): # stop at the bowel wall
    L=np.linalg.norm(at(GUT,u)-at(ROOT,u),axis=-1); return v*(1-np.interp(u,U,RAD)*.72/np.maximum(L,.012)*smooth01(L/.02))
gvv=rim(gu,gv)
fat=(np.sin(gu*410+3*np.sin(gv*21))*np.sin(gv*47+2*np.sin(gu*160)))*.00012*np.sin(np.pi*gv)
def grid(mask=None):
    F=[]; 
    for i in range(nu-1):
        for j in range(nv-1):
            if mask is not None and mask[i,j]: continue
            a=i*nv+j; F.append((a,a+nv,a+nv+1,a+1))
    return F
def compact(V,F):
    F=np.array(F); used=np.unique(F); m=-np.ones(len(V),int); m[used]=range(len(used)); return V[used],m[F]
A=sheet(gu,gvv,half(gv)+fat).reshape(-1,3); P=sheet(gu,gvv,-half(gv)-fat).reshape(-1,3)
hole=inside((gu[:-1,:-1]+gu[1:,1:])/2,(gv[:-1,:-1]+gv[1:,1:])/2)
obj("mesentery",*compact(A,grid(hole)))
obj("mesentery",*compact(P,grid()))

# ---------- tubes
def frames(C):
    T=np.gradient(C,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1),1e-12)[:,None]; n=np.cross(T[0],[.3,.2,1.]); n/=np.linalg.norm(n); N=[n]
    for t in T[1:]:
        n=N[-1]-t*np.dot(N[-1],t); N.append(n/np.linalg.norm(n))
    N=np.array(N); return T,N,np.cross(T,N)
def tube(C,r,k=8,cap=True,shape=None):
    C=np.asarray(C); r=np.broadcast_to(r,len(C)); T,N,Bn=frames(C); a=np.linspace(0,2*np.pi,k,endpoint=False)
    R=r[:,None]*(shape if shape is not None else 1); 
    V=(C[:,None]+(np.cos(a)[None,:,None]*N[:,None]+np.sin(a)[None,:,None]*Bn[:,None])*np.broadcast_to(R,(len(C),k))[...,None]).reshape(-1,3)
    F=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(C)-1) for j in range(k)]
    if cap:
        V=np.vstack([V,C[:1],C[-1:]]); z=(len(C)-1)*k; n=len(V)
        F+=[(n-2,(j+1)%k,j) for j in range(k)]+[(n-1,z+j,z+(j+1)%k) for j in range(k)]
    return V,F
class Bag:
    def __init__(s): s.V=[];s.F=[];s.n=0
    def add(s,V,F): s.V.append(V); s.F+= [tuple(x+s.n for x in f) for f in F]; s.n+=len(V)
    def make(s,name): obj(name,np.vstack(s.V),s.F)

# bowel, jejunum = first two fifths
NG=pick(250,2600); G=resample(GUT,NG); gs=np.linspace(0,1,NG)
su=np.r_[0,np.cumsum(np.linalg.norm(np.diff(GUT,axis=0),axis=1))]; ug=np.interp(gs,su/su[-1],U); rg=np.interp(ug,U,RAD)
pos=gs*su[-1]; k=pick(12,28); a=np.linspace(0,2*np.pi,k,endpoint=False)
bump=1+pick(0,.035)*np.sin(2*np.pi*pos/.0085)[:,None]+.02*np.sin(2*np.pi*pos[:,None]/.023+2*np.sin(a)[None])+.012*np.sin(3*a[None]+pos[:,None]*140)
cut=int(np.searchsorted(gs,.4))
obj("fan-jejunum",*tube(G[:cut+1],rg[:cut+1],k,True,bump[:cut+1]))
obj("fan-ileum",*tube(G[cut:],rg[cut:],k,True,bump[cut:]))
# Meckel's diverticulum: on the free border of the ileum, about 80 cm before its end
im=int(np.searchsorted(gs,.86)); out=G[im]-G.mean(0); out/=np.linalg.norm(out); lm=np.linspace(0,.024,14)
obj("meckel",*tube(G[im]+out*(rg[im]*.6+lm)[:,None]+np.array([0,-.006,.002])*(lm/.024)[:,None]**2,np.interp(lm,[0,.018,.024],[.0052,.0046,.0022]),12,True,np.ones((14,12))))
UJ=float(ug[cut])

# ---------- vessels, drawn on the sheet in (u, v)
art,arc,rec,vein,vrec=Bag(),Bag(),Bag(),Bag(),Bag()
def on(u,v,off,n=None): 
    u,v=np.asarray(u,float),np.asarray(v,float); return sheet(u,rim(u,v),np.broadcast_to(off,u.shape))
def limit(u): return np.interp(u,[0,.1,UJ,UJ+.12,.9,1],[.60,.60,.60,.70,.72,.70])  # where the straight vessels start
# main trunks inside the root
q=np.linspace(0,1,pick(50,160))
TA,TB=.24,.72  # where the trunks enter the fan, just under D3
TR=lambda s,du,off: on(TA+TB*s, .075+.075*np.sin(np.pi*np.clip(s,0,1))**.8+du, off)
SMA=np.vstack([spline([(.0078,1.1345,.0125),(.0066,1.1290,.0205),(.0028,1.1215,.0281),(-.0022,1.1082,.0355),(-.0050,1.0967,.0435),(-.0060,1.0846,.0530),(-.0040,1.0720,.0575)],20)[:-1],TR(q,0,.0014)])
SMV=np.vstack([spline([(-.0030,1.1490,.0305),(-.0028,1.1440,.0305),(-.0010,1.1331,.0291),(-.0015,1.1211,.0309),(-.0060,1.1101,.0373),(-.0125,1.0970,.0450),(-.0138,1.0847,.0535),(-.0118,1.0720,.0570)],20)[:-1],TR(q,-.045,.0010)])
def soften(C,k=pick(7,15)):
    P=np.pad(C,((k//2,k//2),(0,0)),mode="edge"); w=np.hanning(k+2)[1:-1]; w/=w.sum(); return np.stack([np.convolve(P[:,i],w,"valid") for i in range(3)],1)
SMA,SMV=soften(SMA),soften(SMV)
art.add(*tube(SMA,np.linspace(.0026,.0011,len(SMA)),pick(8,14))); vein.add(*tube(SMV,np.linspace(.0031,.0013,len(SMV)),pick(8,14)))
nb=17; bu=np.linspace(.055,.945,nb)+rng.uniform(-.006,.006,nb)
tiers=lambda u: 2 if u<UJ else 3
def branch(bag,u1,v1,r0,r1,trunk,off,shift):
    s=np.clip((u1-.10)/.86,0,1)*.9; i=int(20+s*(len(trunk)-21)); start=trunk[i]
    n=pick(11,36); t=np.linspace(0,1,n); us=TA+TB*s
    w=on(us+(u1-us)*smooth01(t**.75), .14+(v1-.14)*t+0*t, off); 
    f=smooth01(t/.28)[:,None]; bag.add(*tube(start*(1-f)+w*f,np.linspace(r0,r1,n),pick(5,8)))
def arch(bag,ua,ub,va,vb,rise,r,off):
    t=np.linspace(0,1,pick(8,26)); h=np.sin(np.pi*t)**.62
    bag.add(*tube(on(ua+(ub-ua)*(t-.06*np.sin(2*np.pi*t)),va+(vb-va)*t+rise*h,off),r,pick(4,7)))
last=[]
for off,bagB,bagA,shift,dr,trunk in((.0014,art,arc,0.,1.,SMA),(.0011,vein,vein,.0085,1.2,SMV)):
    U0=np.clip(bu+shift,.02,.98); V0=np.array([limit(x)-(.20 if tiers(x)==2 else .30) for x in U0])
    for u1,v1 in zip(U0,V0): branch(bagB,u1,v1,.00135*dr,.00092*dr,trunk,off,shift)
    nodes=list(zip(U0,V0)); level=1
    while True:
        new=[]
        for (ua,va),(ub,vb) in zip(nodes[:-1],nodes[1:]):
            arch(bagA,ua,ub,va,vb,.075,[.00092,.00074,.0006][level-1]*dr,off)
            m=(ua+ub)/2
            if level<tiers(m): new+=[(ua+(ub-ua)*.28,va+(vb-va)*.28+.066),(ua+(ub-ua)*.74,va+(vb-va)*.74+.066)]
        level+=1
        if not new or level>3: break
        nxt=[]
        for (u,v) in new:
            v2=v+.045; t=np.linspace(0,1,pick(2,5)); bagA.add(*tube(on(u+0*t,v+(v2-v)*t,off),.0007*dr,pick(4,6))); nxt.append((u,v2))
        nodes=nxt
    # parallel vessel and straight vessels
    pu=np.linspace(U0[0],U0[-1],pick(260,900)); wob=.012*np.abs(np.sin(np.pi*(pu-U0[0])/(U0[-1]-U0[0])*52)); pv=limit(pu)+wob
    bagA.add(*tube(on(pu,pv,off),.00055*dr,pick(4,6)))
    for (u,v) in nodes: 
        t=np.linspace(0,1,pick(2,5)); vt=float(limit(u)); 
        if vt>v: bagA.add(*tube(on(u+0*t,v+(vt-v)*t,off),.0006*dr,pick(4,6)))
    u=U0[0]
    B2=rec if bagB is art else vrec
    while u<U0[-1]:
        i=u; n=pick(5,12); t=np.linspace(0,1,n); v0=float(limit(i)); jit=rng.uniform(-.002,.002)
        L=on(i+jit*t+.0009*np.sin(t*7+i*90),v0+(1-v0)*t*.985,off); r=(.00036 if i<UJ else .00029)*dr
        B2.add(*tube(L,np.linspace(r*1.15,r,n),pick(3,5),cap=FINE))
        # splits into an anterior and a posterior branch on the bowel wall
        c=at(GUT,i); R0=np.interp(i,U,RAD); d=L[-1]-c; d/=np.linalg.norm(d); g=at(GUT,min(i+.0015,1))-at(GUT,max(i-.0015,0)); g/=np.linalg.norm(g); d-=g*np.dot(d,g); d/=np.linalg.norm(d); e=np.cross(g,d)
        for sg in((1,-1) if FINE or bagB is art else ()):
            m=pick(5,12); an=np.linspace(.0,1.75,m)*sg; W=c+(np.cos(an)[:,None]*d+np.sin(an)[:,None]*e)*R0*1.045+g*(np.sin(an*2+i*300)*.0006)[:,None]
            B2.add(*tube(np.vstack([L[-2:-1],W]),np.linspace(r*.95,r*.3,m+1),pick(3,5),cap=FINE))
        u+= .0125 if i<UJ else .0098
art.make("fan-artery"); arc.make("fan-arcades"); rec.make("fan-straight"); vein.make("fan-veins"); vrec.make("fan-veins")

# nodes + nerves
nodes={k:Bag() for k in('wall','mid','root')}; nerve=Bag()
ang=np.linspace(0,2*np.pi,pick(8,14),endpoint=False); la=np.linspace(-np.pi/2,np.pi/2,pick(6,9))
def ball(c,ax,n,r,kind='mid'):
    b=np.cross(ax,n); V=np.array([c+ax*math.sin(l)*r*1.6+(n*.75*math.sin(x)+b*math.cos(x))*math.cos(l)*r for l in la for x in ang]); k=len(ang)
    nodes[kind].add(V,[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(la)-1) for j in range(k)])
for u0,v0,r in [(x+rng.uniform(.012,.02),rng.uniform(.26,.42),rng.uniform(.0012,.0017)) for x in bu[1:-1:2]]+[(x+.022,limit(x)-.10,.0011) for x in bu[2:-1:3]]+[(WU-.013,WV-.08,.0016),(WU+.020,WV-.02,.0014)]:
    c=on([u0],[v0],.0014)[0]; ax=on([u0],[v0+.03],.0009)[0]-c; ax/=np.linalg.norm(ax); ball(c,ax,normal(np.array([u0]),np.array([v0]))[0],r)
for kind,places in(("wall",[(x,.84,.0016) for x in np.linspace(.07,.93,26)]),("root",[(TA+TB*x,.20,.0017) for x in np.linspace(.04,.92,9)])):
    for u0,v0,r in places:
        c=on([u0],[v0],.0022)[0]; ax=on([u0+.004],[v0],.0022)[0]-c; ax/=np.linalg.norm(ax); ball(c,ax,normal(np.array([u0]),np.array([v0]))[0],r,kind)
for x in bu:
    s=np.clip((x-.10)/.86,0,1)*.9; t=np.linspace(0,1,pick(12,30)); v1=limit(x)-.24
    nerve.add(*tube(on(TA+TB*s+(x-TA-TB*s)*smooth01(t**.75)-.0075*smooth01(t*3)+.0012*np.sin(t*14),.20+(v1-.20)*t,.0014),.00042,pick(4,5)))
[nodes[k].make("fan-nodes-"+k) for k in nodes]; nerve.make("fan-nerves")

# peeled flap and rolled cut edge
th=np.linspace(0,2*np.pi,pick(64,160)); sgn=lambda x,p:np.sign(x)*np.abs(x)**p
eu,ev=WU+WA*sgn(np.cos(th),2/2.6),WV+WB*sgn(np.sin(th),2/2.6); V,F=tube(sheet(eu,rim(eu,ev),half(ev)+.0002),.0007,pick(5,6),False); obj("mesentery",V,F)
NA,NB=pick(18,60),pick(9,34)
fu,fv=np.meshgrid(np.linspace(-1,1,NA),np.linspace(0,1,NB),indexing="ij")
wd=WA*(1-np.abs(2*fv-1)**2.6*0)**1; keep=.92
uF=WU+fu*WA*.9*(1-.25*fv**3); fk=fu*.80; uF=WU+fk*WA*(1+.10*fv); vh=WV-WB*(1-np.abs(fk)**2.6)**(1/2.6)*.985
hb=sheet(uF,rim(uF,vh),half(vh)); nb_=normal(uF,vh); dn=sheet(uF,rim(uF,np.maximum(vh-.05,0)))-sheet(uF,rim(uF,vh)); dn/=np.linalg.norm(dn,axis=-1)[...,None]
Lf=.0125*(1-np.abs(fu)**4*.45); an=fv*2.5; Rf=Lf/2.5
fl=hb+nb_*(Rf*np.sin(np.minimum(an,9)) *1.0)[...,None]*0+nb_*((np.sin(an*.72)*Lf*.42))[...,None]+dn*((1-np.cos(an*.72))*Lf*.55)[...,None]
fl+=nb_*(.0007*np.sin(fu*9)*fv)[...,None]
F=[(i*NB+j,(i+1)*NB+j,(i+1)*NB+j+1,i*NB+j+1) for i in range(NA-1) for j in range(NB-1)]
obj("mesentery", fl.reshape(-1,3), F)

# root line
V,F=tube(ROOT[::pick(8,1)],.0019,pick(7,8)); obj("mesentery-root",V,F)


def write(path):
    """A small glTF file: one mesh per part, with smooth normals."""
    doc={"asset":{"version":"2.0","copyright":"BAMS, CC BY-SA 4.0"},"scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"accessors":[],"bufferViews":[]}; out=bytearray()
    def add(a,kind,comp,target,bounds=False):
        doc["bufferViews"].append({"buffer":0,"byteOffset":len(out),"byteLength":a.nbytes,"target":target}); e={"bufferView":len(doc["bufferViews"])-1,"componentType":comp,"count":len(a),"type":kind}
        if bounds: e["min"],e["max"]=a.min(0).tolist(),a.max(0).tolist()
        doc["accessors"].append(e); out.extend(a.tobytes()); out.extend(b"\0"*(-len(out)%4)); return len(doc["accessors"])-1
    for name,items in PARTS.items():
        Vs,Fs,n=[],[],0
        for V,F in items:
            Vs.append(V); Fs+=[(f[0]+n,f[i]+n,f[i+1]+n) for f in F for i in range(1,len(f)-1)]; n+=len(V)
        V=np.vstack(Vs); F=np.array(Fs); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); keep=np.linalg.norm(c,axis=1)>1e-14; F,c=F[keep],c[keep]
        N=np.zeros_like(V); [np.add.at(N,F[:,i],c) for i in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-20)[:,None]; N[np.linalg.norm(N,axis=1)<.5]=[0,0,1]
        doc["meshes"].append({"primitives":[{"attributes":{"POSITION":add(V.astype(np.float32),"VEC3",5126,34962,True),"NORMAL":add(N.astype(np.float32),"VEC3",5126,34962)},"indices":add(F.reshape(-1,1).astype(np.uint32),"SCALAR",5125,34963)}]})
        doc["nodes"].append({"name":name,"mesh":len(doc["meshes"])-1}); doc["scenes"][0]["nodes"].append(len(doc["nodes"])-1)
        print(f"  {name}: {len(V)} points, {len(F)} triangles")
    doc["buffers"]=[{"byteLength":len(out)}]; head=json.dumps(doc,separators=(",",":")).encode(); head+=b" "*(-len(head)%4)
    with open(path,"wb") as f: f.write(struct.pack("<III",0x46546C67,2,28+len(head)+len(out))+struct.pack("<II",len(head),0x4E4F534A)+head+struct.pack("<II",len(out),0x004E4942)+out)


if __name__ == "__main__":
    write(os.path.join(sys.argv[1],"90 BAMS mesentery.glb"))
    print(f"PASS: mesentery, root {length(ROOT)*100:.1f} cm")
