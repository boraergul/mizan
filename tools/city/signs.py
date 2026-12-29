"""Tabela ve ilan resimleri."""
import os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import glob
OUT='/tmp/tabela'; os.makedirs(OUT,exist_ok=True)
def font(size,mono=False,w=700):
    # latin + latin-ext harfleri ayrı dosyada; Türkçe için sistem yazısı daha kolay
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p,size)
    c=glob.glob('/usr/share/fonts/**/*.ttf',recursive=True); return ImageFont.truetype(sorted(c)[0],size)
PINK,TEAL,AMB,RED,COLD,VIO,GRN=(255,40,140),(30,230,220),(255,150,40),(255,50,35),(215,235,255),(150,70,255),(90,255,130)
def tube(img,draw,width):
    pass
def vertical(name,text,col,border=True,size=150):
    f=font(size); n=len(text); H=n*int(size*1.12)+70; W=int(size*1.45)
    g=Image.new('RGB',(W,H),tuple(int(c*0.035) for c in col)); d=ImageDraw.Draw(g)
    if border: d.rounded_rectangle((10,10,W-10,H-10),18,outline=col,width=7)
    for i,ch in enumerate(text):
        w=d.textlength(ch,font=f); d.text(((W-w)/2,30+i*size*1.12),ch,font=f,fill=col)
    g.save(f'{OUT}/{name}.png'); return W/H
def flat(name,text,col,back=None,size=150,sub=None,sc=None):
    f=font(size); d=ImageDraw.Draw(Image.new('RGB',(1,1))); W=int(d.textlength(text,font=f))+90; H=int(size*1.55)+(70 if sub else 0)
    g=Image.new('RGB',(W,H),back or tuple(int(c*0.04) for c in col)); d=ImageDraw.Draw(g)
    if not back: d.rounded_rectangle((8,8,W-8,H-8),16,outline=col,width=6)
    d.text((45,size*0.16),text,font=f,fill=col)
    if sub:
        s=font(48); d.text(((W-d.textlength(sub,font=s))/2,size*1.4),sub,font=s,fill=sc or col)
    g.save(f'{OUT}/{name}.png'); return W/H
def eye(name):
    W,H=1100,1500; g=Image.new('RGB',(W,H),(6,12,18)); d=ImageDraw.Draw(g); cx,cy=W/2,560
    pts=[]; 
    for s in (1,-1):
        pts+= [(cx+s*(-470+940*k/60)*1.0, cy - s*math.sin(math.pi*k/60)*270) for k in range(61)]
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(pts,fill=255)
    iris=Image.new('RGB',(W,H),(16,34,46)); q=ImageDraw.Draw(iris); r=random.Random(2)
    for k in range(720):
        a=k/720*math.tau; r1,r2=95+r.random()*30,200+r.random()*38; b=r.uniform(.35,1)
        q.line((cx+math.cos(a)*r1,cy+math.sin(a)*r1,cx+math.cos(a)*r2,cy+math.sin(a)*r2),fill=(int(110*b),int(205*b),int(245*b)),width=3)
    q.ellipse((cx-92,cy-92,cx+92,cy+92),fill=(3,6,10)); q.ellipse((cx+18,cy-78,cx+66,cy-30),fill=(235,248,255)); q.ellipse((cx-242,cy-242,cx+242,cy+242),outline=(170,225,255),width=7)
    g.paste(iris,(0,0),m); d.line(pts+[pts[0]],fill=(200,235,255),width=11)
    for t,y,s in (('MİZAN',930,190),('DEFTER SİZİ HATIRLAR',1180,76)):
        f=font(s); d.text((cx-d.textlength(t,font=f)/2,y),t,font=f,fill=(225,242,255))
    for y in range(0,H,6): d.line((0,y,W,y),fill=(4,9,14),width=2)
    g.save(f'{OUT}/{name}.png')
def fm(name):
    W,H=1500,620; g=Image.new('RGB',(W,H),(24,5,22)); d=ImageDraw.Draw(g); r=random.Random(4)
    for k in range(40):
        h=60+abs(math.sin(k*.5)*math.sin(k*.17+1))*330; x=40+k*36; 
        c=k/40; d.rectangle((x,560-h,x+19,560),fill=(int(255-160*c),int(50+150*c),int(140+80*c)))
    f=font(150); d.text((50,40),'KÖRFEZ FM',font=f,fill=(255,235,240)); d.text((1130,66),'88.4',font=font(120),fill=AMB); g.save(f'{OUT}/{name}.png')
def cola(name):
    W,H=900,1300; g=Image.new('RGB',(W,H),(60,8,6)); d=ImageDraw.Draw(g)
    for k in range(9): d.arc((-300+k*30,300-k*20,1200-k*30,1500+k*20),200,340,fill=(255,int(70+k*18),30),width=14)
    d.ellipse((250,210,650,610),fill=(255,150,40)); d.ellipse((300,260,600,560),fill=(255,205,90))
    for t,y,s in (('SICAK',700,170),('ÇORBA',880,170),('24 SAAT',1090,100)):
        f=font(s); d.text((W/2-d.textlength(t,font=f)/2,y),t,font=f,fill=(255,238,215)); 
    g.save(f'{OUT}/{name}.png')
vertical('v_otel','OTEL',PINK); vertical('v_cay','ÇAYEVİ',AMB); vertical('v_tamir','TAMİR',TEAL); vertical('v_eczane','ECZANE',GRN,size=120); vertical('v_balik','BALIKÇI',COLD,size=120); vertical('v_devre','DEVRE',VIO); vertical('v_hamam','HAMAM',RED); vertical('v_liman','LİMAN',TEAL)
flat('h_kirtasiye','LİMAN KIRTASİYE',AMB); flat('h_firin','TAŞ FIRIN',(255,225,180),(110,30,8)); flat('h_kablo','KABLO & ÇİP',TEAL); flat('h_kasa','KASA ALINIR',PINK,sub='SORU SORULMAZ'); flat('h_acik','AÇIK',RED); flat('h_mizan','MİZAN',(10,20,30),(215,235,255)); flat('h_plak','PLAK · KASET',VIO); flat('h_lokanta','LOKANTA',(255,90,60))
eye('b_goz'); fm('b_fm'); cola('b_corba')
flat('h_vapur','SON VAPUR',TEAL,sub='23:40 · 3. İSKELE',sc=COLD); flat('h_muze','HAFIZA MÜZESİ',VIO,sub='HATIRLAMAK SERBEST',sc=PINK)

def ferry(name):
    """Mizan'dan önceki ve sonraki şehrin panosu: vapur."""
    W,H=1100,1500; g=Image.new('RGB',(W,H),(4,20,26)); d=ImageDraw.Draw(g)
    d.ellipse((330,170,770,610),fill=(255,170,70)); d.rectangle((0,560,W,H),fill=(4,20,26))
    d.polygon([(170,700),(930,700),(840,840),(260,840)],fill=(225,242,255)); d.rectangle((330,590,770,690),fill=(120,235,230)); d.rectangle((500,470,590,590),fill=(255,70,60))
    for k in range(4): d.arc((60+k*245,850,310+k*245,960),180,360,fill=(30,230,220),width=12)
    for t,y,s in (('KÖRFEZ',1010,190),('VAPURLARI',1210,140)):
        f=font(s); d.text(((W-d.textlength(t,font=f))/2,y),t,font=f,fill=(225,242,255))
    g.save(f'{OUT}/{name}.png')
ferry('b_vapur')
