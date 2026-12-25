# Découpe d'objets réutilisables dans les salles déjà peintes
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import sys,glob,numpy as np
S=glob.glob(sys.argv[2]+'/*.webp');f=lambda k:Image.open([s for s in S if k in s][0]).convert('RGB')
O={'tonneau':('j3gr4r',[(975,420),(1010,413),(1090,413),(1132,421),(1146,480),(1149,540),(1143,600),(1132,645),(1090,656),(1010,654),(975,642),(962,600),(958,540),(962,480)]),
'sac':('ps1fe6',[(168,528),(180,516),(215,512),(262,514),(275,528),(272,548),(280,580),(289,625),(287,645),(240,653),(180,648),(152,640),(158,620),(170,585),(176,555)]),
'caisse':('ps1fe6',[(995,531),(1040,528),(1109,552),(1107,640),(1046,652),(996,624)]),
'lampe':('j3gr4r',[(1127,167),(1140,176),(1149,193),(1146,205),(1147,245),(1143,262),(1130,278),(1114,263),(1112,245),(1106,205),(1105,193),(1115,178)]),
'poele':('5qnxc2',[(652,185),(692,166),(697,176),(677,200),(677,372),(718,375),(719,388),(713,395),(713,470),(716,486),(707,490),(715,507),(702,507),(695,490),(637,490),(628,507),(614,507),(622,490),(614,486),(618,470),(618,395),(611,388),(612,376),(652,372)]),
'bonbonnes':('j3gr4r',[(850,290),(858,250),(885,247),(905,240),(945,240),(966,250),(957,290),(957,574),(900,577),(858,560),(850,560)])}
for n,(k,p) in O.items():
    im=f(k);z=4;m=Image.new('L',(im.width,im.height),0);M=Image.new('L',(im.width*2,im.height*2),0);ImageDraw.Draw(M).polygon([(x*2,y*2) for x,y in p],fill=255);m=M.resize(im.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8))
    a=(np.asarray(im,np.float32)/255)**.8;r=Image.fromarray((a*255).astype('uint8')).convert('RGBA');r.putalpha(m)
    x=[q[0] for q in p];y=[q[1] for q in p];r=r.crop((min(x)-1,min(y)-1,max(x)+2,max(y)+2));r=r.resize((round(r.width*.72),round(r.height*.72)),Image.LANCZOS);r.save(sys.argv[1]+'/o-'+n+'.webp',quality=84,method=6)
