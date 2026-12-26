#!/usr/bin/env python3
"""Contact sheet: sheet.py <out.jpg> <columns> <width of each> <picture...>"""
import sys; from PIL import Image, ImageDraw
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[]
for f in fs:
    try: ims.append((f,Image.open(f).convert('RGB')))
    except Exception: pass
h=max(int(i.height*w/i.width) for _,i in ims); rows=-(-len(ims)//cols); S=Image.new('RGB',(cols*w,rows*h))
for k,(f,i) in enumerate(ims):
    i=i.resize((w,int(i.height*w/i.width))); ImageDraw.Draw(i).text((4,2),'/'.join(f.split('/')[-2:]),fill=(255,255,0)); S.paste(i,((k%cols)*w,(k//cols)*h))
S.save(out,quality=88)
