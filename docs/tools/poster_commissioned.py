# locandine dei commissioned: fermo del video + fascia strisciata + nome del brand
# uso: python3 docs/tools/poster_commissioned.py <cartella con gli originali N.jpg> (dalla radice del repo)
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageStat, ImageEnhance
SRC=sys.argv[1]
W,H=600,900
L='fonts/HankenGrotesk-Light.ttf'; R='fonts/HankenGrotesk-Regular.ttf'
ITEMS=[(15,'zeiss','a film by miles jay'),(16,'chloé','spring summer 2023'),(17,'audi',''),(18,'porsche',''),
 (19,'chanel','napoli'),(20,'hermès',''),(21,'fade to blue',''),(22,'max mara','spring summer 2017'),(23,'max mara','fall winter 2017'),
 (43,'roku','plant waves'),(44,'clavadista','')]
def spaced(d,xy,text,font,fill,track):
    x,y=xy
    for ch in text:
        d.text((x,y),ch,font=font,fill=fill); x+=d.textlength(ch,font=font)+track
def width(d,text,font,track): return sum(d.textlength(c,font=font)+track for c in text)-track
for n,brand,sub in ITEMS:
    im=Image.open(f'{SRC}/{n}.jpg').convert('RGB').resize((W,H),Image.LANCZOS)
    im=ImageEnhance.Color(im).enhance(.9)
    # fascia strisciata: una colonna dell'immagine tirata in orizzontale
    col=im.crop((W//2-40,0,W//2+40,H)).resize((1,H),Image.BOX).resize((W,H),Image.BILINEAR).filter(ImageFilter.GaussianBlur(6))
    mask=Image.new('L',(W,H),0); md=ImageDraw.Draw(mask)
    a,b=int(H*.5),int(H*.66)
    for y in range(a,H): md.line([(0,y),(W,y)],fill=int(255*min(1,(y-a)/(b-a))**1.5))
    out=Image.composite(col,im,mask)
    lum=ImageStat.Stat(out.crop((0,int(H*.68),W,H)).convert('L')).mean[0]
    dark=lum<150
    ink=(255,255,255) if dark else (70,58,84)
    # velo per tenere il testo leggibile
    veil=Image.new('RGB',(W,H),(20,14,28) if dark else (250,247,245))
    vm=Image.new('L',(W,H),0); vd=ImageDraw.Draw(vm)
    for y in range(a,H): vd.line([(0,y),(W,y)],fill=int((70 if dark else 90)*min(1,(y-a)/(H-a))))
    out=Image.composite(veil,out,vm)
    d=ImageDraw.Draw(out,'RGBA')
    t=brand.upper(); size=58; tr=.22
    while True:
        f=ImageFont.truetype(L,size); w=width(d,t,f,size*tr)
        if w<=W-96 or size<26: break
        size-=2
    y0=int(H*.735)
    spaced(d,((W-w)/2,y0),t,f,ink+(245,),size*tr)
    fs=ImageFont.truetype(R,15)
    if sub:
        ws=width(d,sub,fs,3.2); spaced(d,((W-ws)/2,y0+size+26),sub,fs,ink+(215,),3.2)
    d.line([(W/2-14,H-92),(W/2+14,H-92)],fill=ink+(150,),width=1)
    c='original music'; wc=width(d,c,fs,3.2); spaced(d,((W-wc)/2,H-74),c,fs,ink+(190,),3.2)
    out.save(f'works/img/{n}.jpg',quality=88)
    out.resize((120,180),Image.LANCZOS).save(f'works/img/s/{n}.jpg',quality=82)
