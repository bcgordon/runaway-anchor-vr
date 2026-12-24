import sys
from PIL import Image
o,c,*n=sys.argv[1:]; c=int(c); w=1600//c; h=w*750//1200
W=Image.new('RGB',(1600,h*-(-len(n)//c)))
for i,k in enumerate(n):
  try: W.paste(Image.open(k+'.jpg').resize((w,h)),((i%c)*w,(i//c)*h))
  except Exception as e: print(e)
W.save(o+'.jpg')
