import sys
from PIL import Image
out=sys.argv[1]; files=sys.argv[2:]; ims=[Image.open(f).convert('RGB') for f in files]
w=800 if ims[0].width>ims[0].height else 400
ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]; h=max(i.height for i in ims)
cols=2 if w==800 else 4; rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*w,rows*h),'white')
for k,i in enumerate(ims): S.paste(i,((k%cols)*w,(k//cols)*h))
S.save(out,quality=85)
