# locandine di commissioned e projects: fermo a tutta pagina, velo scuro uniforme, grana, logo vero del brand (bianco) o titolo
# uso, dalla radice del repo: python3 docs/posters/posters.py [cartella di uscita, se manca scrive in works/img]
import sys, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageStat, ImageEnhance, ImageChops
D='docs/posters/'; OUT=sys.argv[1] if len(sys.argv)>1 else None
W,H=800,1200
MED='fonts/HankenGrotesk-Medium.ttf'; REG='fonts/HankenGrotesk-Regular.ttf'
# n, sorgente, fuoco x, fuoco y, logo, titolo, riga sotto, riga in basso, ritaglio (l,t,r,b in frazioni) o None
ITEMS=[
 (15,'zeiss',.47,.5,'zeiss',None,'a film by miles jay','original music',(.04,.05,.96,.95)),
 (16,'chloe',.52,.5,'chloe',None,'spring summer 2023','original music',None),
 (17,'audi',.62,.5,'audi',None,'','original music',None),
 (18,'porsche',.5,.5,'porsche',None,'','original music',(.03,.15,.97,.85)),
 (19,'chanel',.5,.5,'chanel',None,'napoli','original music',(.06,.06,.94,.94)),
 (20,'hermes',.5,.5,'hermes',None,'','original music',None),
 (21,'fade-to-blue',.5,.5,None,'fade to blue','','original music',None),
 (22,'max-mara-ss17',.9,.5,'maxmara',None,'spring summer 2017','original music',None),
 (23,'max-mara-fw17',.47,.5,'maxmara',None,'fall winter 2017','original music',None),
 (43,None,0,0,None,'roku','plant waves','original music',None),
 (25,'ladies-choir',.42,.5,None,'los angeles\nladies choir','','since 2009',None),
 (26,'the-sads',.5,.5,None,'the sads','','2007 – 2009',None),
 (27,'rainbow-project',.5,.5,None,'rainbow\nproject','','2009',(.3,0,.51,.47)),
 (28,'music-as-furniture',.5,.5,None,'music as\nfurniture','','ambient',(.115,.1,.6,.87)),
 (29,'claire-tabouret',.33,.5,None,'claire\ntabouret','light past blue','with alex somers',None),
 (44,None,0,0,None,'clavadista','','',None),
 (31,'that-one-day',.8,.5,None,'that one day','','',(0,.13,1,.87)),
]
LOGO={'zeiss':(.26,.2),'chloe':(.46,.14),'audi':(.42,.14),'porsche':(.6,.1),'chanel':(.56,.1),'hermes':(.4,.24),'maxmara':(.6,.1)}
def spaced(d,cx,y,text,font,fill,track):
    w=sum(d.textlength(c,font=font)+track for c in text)-track; x=cx-w/2
    for ch in text: d.text((x,y),ch,font=font,fill=fill); x+=d.textlength(ch,font=font)+track
def white_logo(name):
    im=Image.open(f'{D}logo/{name}.png').convert('RGBA'); a=im.getchannel('A')
    if name=='zeiss':  # scudo pieno con la scritta bianca: la scritta diventa un foro
        r,g,b,_=im.split(); wh=ImageChops.darker(ImageChops.darker(r,g),b); a=ImageChops.multiply(a,ImageChops.invert(wh).point(lambda v:min(255,int(v*1.25))))
    bb=a.getbbox(); a=a.crop(bb); o=Image.new('RGBA',a.size,(255,255,255,0)); o.putalpha(a); return o
for n,src,fx,fy,logo,title,sub,foot,crop in ITEMS:
    random.seed(n)
    if src:
        im=Image.open(f'{D}src/{src}.jpg').convert('RGB')
        if crop: im=im.crop((int(crop[0]*im.width),int(crop[1]*im.height),int(crop[2]*im.width),int(crop[3]*im.height)))
        s=max(W/im.width,H/im.height); nw,nh=round(im.width*s),round(im.height*s)
        im=im.resize((nw,nh),Image.LANCZOS)
        x=min(max(0,round(nw*fx-W/2)),nw-W); y=min(max(0,round(nh*fy-H/2)),nh-H); im=im.crop((x,y,x+W,y+H))
        if s>1.5: im=im.filter(ImageFilter.GaussianBlur(min(9,(s-1)*1.5)))   # sorgente piccola: morbida apposta, niente pixel
        im=ImageEnhance.Color(im).enhance(.9)
        lum=ImageStat.Stat(im.crop((0,int(H*.36),W,int(H*.64))).convert('L')).mean[0]
        k=min(.46,max(.2,.2+(lum-80)/255*.42))
    else:
        im=Image.new('RGB',(W,H),(74,64,88) if n==43 else (88,80,96)); k=0
    im=Image.blend(im,Image.new('RGB',(W,H),(18,14,22)),k)
    g=Image.effect_noise((W,H),22).convert('L'); im=Image.blend(im,Image.merge('RGB',(g,g,g)),.055)
    d=ImageDraw.Draw(im,'RGBA'); cy=H*.5
    if logo:
        lg=white_logo(logo); mw,mh=LOGO[logo]; s=min(W*mw/lg.width,H*mh/lg.height); lg=lg.resize((round(lg.width*s),round(lg.height*s)),Image.LANCZOS)
        im.paste(lg,(round(W/2-lg.width/2),round(cy-lg.height/2)),lg); bottom=cy+lg.height/2
    else:
        lines=title.split('\n'); size=84
        while True:
            f=ImageFont.truetype(MED,size)
            if max(d.textlength(l,font=f) for l in lines)<=W*.74 or size<40: break
            size-=2
        lh=size*1.04; y0=cy-lh*len(lines)/2
        for i,l in enumerate(lines): d.text((W/2-d.textlength(l,font=f)/2,y0+i*lh-size*.12),l,font=f,fill=(255,255,255,250))
        bottom=y0+lh*len(lines)
    fs=ImageFont.truetype(REG,19)
    if sub: spaced(d,W/2,bottom+30,sub,fs,(255,255,255,225),4.2)
    if foot: spaced(d,W/2,H-88,foot,fs,(255,255,255,200),4.2)
    out=OUT or 'works/img'
    im.save(f'{out}/{n}.jpg',quality=88)
    if not OUT: im.resize((120,180),Image.LANCZOS).save(f'works/img/s/{n}.jpg',quality=82)
