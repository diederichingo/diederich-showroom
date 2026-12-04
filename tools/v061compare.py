# side-by-side before/after for the v0.6.0 views: python3 tools/v060compare.py
from PIL import Image, ImageDraw, ImageFont
import os
D='/workspace/diederich-showroom/screens/v061/'
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception: F=ImageFont.load_default()
for vp in ['desktop','phone']:
    rows=[]
    for v in ['forecourt','entrance','reception','courtyard']:
        a=D+f'before_{vp}_{v}.png'; b=D+f'after_{vp}_{v}.png'
        if not (os.path.exists(a) and os.path.exists(b)): continue
        A=Image.open(a).convert('RGB'); B=Image.open(b).convert('RGB')
        w=960 if vp=='desktop' else 430
        A=A.resize((w,int(A.height*w/A.width))); B=B.resize((w,int(B.height*w/B.width)))
        row=Image.new('RGB',(2*w+12,A.height+44),'white'); row.paste(A,(0,44)); row.paste(B,(w+12,44))
        d=ImageDraw.Draw(row); d.text((10,8),f'{v} - before v0.6.0',fill=(40,40,40),font=F); d.text((w+22,8),f'{v} - after v0.6.1',fill=(160,80,20),font=F)
        row.save(D+f'compare_{vp}_{v}.jpg',quality=88); rows.append(row)
    if vp=='desktop' and rows:
        H=sum(r.height for r in rows); S=Image.new('RGB',(rows[0].width,H),'white'); y=0
        for r in rows: S.paste(r,(0,y)); y+=r.height
        S.save(D+f'compare_{vp}.jpg',quality=85)
    elif rows:
        W=sum(r.width for r in rows)+24; S=Image.new('RGB',(W,max(r.height for r in rows)),'white'); x=0
        for r in rows: S.paste(r,(x,0)); x+=r.width+12
        S.save(D+f'compare_{vp}.jpg',quality=85)
print('ok')
