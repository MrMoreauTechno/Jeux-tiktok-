# Prépare salles et personnages : recadre, éclaircit, détoure
import sys,numpy as np,glob
from PIL import Image,ImageFilter,ImageEnhance
from scipy import ndimage as nd
S=sorted(glob.glob(''+sys.argv[1]+'/*.webp')); O='img/'
f=lambda k:[s for s in S if k in s][0]
for k,n,z in [('ps1fe6','agricultrice',(70,60,1178,732)),('5qnxc2','heros',(70,30,1210,720)),('f7uj97','boulangere',(70,30,1210,720)),('pan0u0','mineuse',(70,30,1210,720)),('j3gr4r','puisatiere',(70,30,1210,720))]:
    im=Image.open(f(k)).convert('RGB').crop(z).resize((726,440),Image.LANCZOS)
    a=np.asarray(im,np.float32)/255; a=a**.80; im=Image.fromarray((a*255).astype(np.uint8)); im=ImageEnhance.Color(im).enhance(1.08)
    im.save(O+'salle-'+n+'.webp',quality=80,method=6)
def feuille(k,noms,cols,tol,ty):
    im=Image.open(f(k)).convert('RGB');A=np.asarray(im,np.int16);bg=np.median(A[:40].reshape(-1,3),0);H=A.shape[0];Y=np.arange(H)[:,None]
    d=np.abs(A-bg).sum(2);lum=A.mean(2)
    r=A/np.maximum(A.sum(2,keepdims=True),1);rb=bg/bg.sum()
    ombre=(np.abs(r-rb).sum(2)<.045)&(lum>bg.mean()*.6)&(Y>H*.8)
    lab,n=nd.label((d<tol)|ombre);bord=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]);t=nd.sum(lab>0,lab,range(n+1))
    fond=np.isin(lab,bord[bord>0])
    lab,n=nd.label((d<30)&(Y>H*ty));t=nd.sum(lab>0,lab,range(n+1));fond|=(lab>0)&(t[lab]>200)
    fond|=ombre&nd.binary_dilation(fond,iterations=25)
    for (x0,x1),nom in zip(cols,noms):
        if not nom: continue
        F=fond.copy();X=np.arange(A.shape[1])[None,:]
        if nom=='herboriste-1': F|=(X<436)&(A[...,0]>A[...,1]+45)
        if nom=='mecano-1': F|=(X>392)&(A[...,1]>A[...,0]-4)
        if nom=='agricultrice-1': F|=(X>352)&(Y>730)
        m=nd.binary_opening(~F[:,x0:x1],iterations=1);lab,n=nd.label(m);t=nd.sum(m,lab,range(n+1));t[0]=0;q=lab==t.argmax()
        a=A[:,x0:x1].astype(np.float32);al=nd.gaussian_filter(nd.binary_erosion(q,iterations=2).astype(np.float32),.8)
        idx=nd.distance_transform_edt(~nd.binary_erosion(q,iterations=4),return_distances=False,return_indices=True);rgb=a[tuple(idx)] # bords : couleur prise à l'intérieur
        ys,xs=np.where(al>.05);z=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
        r_=Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8),'RGBA').crop(z);h=460;r_.resize((round(r_.width*h/r_.height),h),Image.LANCZOS).save(O+'p-'+nom+'.webp',quality=82,method=6)
feuille('jnwpmf',['agricultrice-1','boulangere-1','mineuse-1','puisatiere-1','eleveuse-1'],[(60,415),(354,725),(725,1060),(1060,1340),(1340,1800)],60,.55)
feuille('gz741d',['mecano-1','herboriste-1','cuisiniere-1','electricienne-1'],[(80,430),(396,765),(740,1165),(1165,1600)],40,.5)
