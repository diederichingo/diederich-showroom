import sys,glob
from PIL import Image
name=sys.argv[1]; vp=sys.argv[2] if len(sys.argv)>2 else 'desktop'
fs=sorted(glob.glob(f'/workspace/diederich-showroom/screens/v040/{vp}_story_{name}_*.png'),key=lambda f:float(f.split('_')[-1][:-4]))
ims=[Image.open(f).convert('RGB').resize((640,360)) for f in fs]
sh=Image.new('RGB',(1280,360*((len(ims)+1)//2)))
for i,im in enumerate(ims): sh.paste(im,((i%2)*640,(i//2)*360))
sh.save(f'/workspace/diederich-showroom/scratch/sheet_{name}.png')
