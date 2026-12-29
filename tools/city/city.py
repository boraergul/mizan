"""Neon şehir: oyunun arkasındaki görüntü ve sokak.
python signs.py; python city.py game <çıktı.png> 24; python grade.py <çıktı.png> <public/city>"""
import sys, math, random, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../video'))
import bpy, numpy as np
from kit import *
TEX='/tmp/tabela'; TOP=95.0
WARMFOG, COOLFOG = (0.23,0.095,0.066), (0.018,0.058,0.080)

class Batch:
    """Çok sayıda kutuyu malzeme başına tek ağda toplar; her yüzün rastgele sayısı renk özniteliğindedir."""
    def __init__(s): s.v,s.f,s.c={}, {}, {}
    def box(s,mat,x,y,z,w,l,h,seed=0.0,kind=0.0,turn=0.0,taper=1.0,extra=0.0):
        v=s.v.setdefault(mat,[]); f=s.f.setdefault(mat,[]); c=s.c.setdefault(mat,[]); n=len(v); ca,sa=math.cos(turn),math.sin(turn)
        for t,zz in ((1,z),(taper,z+h)):
            for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):
                px,py=a*w/2*t,b*l/2*t; v.append((x+px*ca-py*sa,y+px*sa+py*ca,zz))
        f += [(n+4,n+5,n+6,n+7),(n,n+1,n+5,n+4),(n+1,n+2,n+6,n+5),(n+2,n+3,n+7,n+6),(n+3,n,n+4,n+7)]
        c += [(seed,kind,extra,1)]*5
    def build(s,mats):
        for k in s.v:
            me=bpy.data.meshes.new(k); me.from_pydata(s.v[k],[],s.f[k]); at=me.color_attributes.new('veri','FLOAT_COLOR','CORNER')
            at.data.foreach_set('color',np.repeat(np.array(s.c[k],np.float32),4,axis=0).ravel()); me.materials.append(mats[k])
            o=bpy.data.objects.new(k,me); bpy.context.collection.objects.link(o)

def haze(m,shader,near=260.0,low=1.0):
    """Uzaklık ve yükseklikle artan sis: aşağısı turuncu, yukarısı soğuk."""
    d=m.n('CameraData').outputs['View Distance']; z=m.n('SeparateXYZ',{0:m.n('NewGeometry').outputs['Position']}).outputs[2]
    f=m.math('SUBTRACT',1.0,m.math('EXPONENT',m.math('MULTIPLY',m.math('DIVIDE',d,-near),m.math('ADD',0.55,m.math('MULTIPLY',m.math('EXPONENT',m.math('DIVIDE',z,-45.0)),0.9)))))
    c=m.n('MixRGB',{0:m.n('Clamp',{0:m.math('DIVIDE',z,TOP)}).outputs[0],1:WARMFOG,2:COOLFOG}).outputs[0]
    e=m.n('Emission',{'Color':c,'Strength':low}).outputs[0]
    f=m.math('MULTIPLY',f,m.n('LightPath').outputs['Is Camera Ray'])
    m.t.links.new(m.n('MixShader',{0:f,1:shader,2:e}).outputs[0],m.out.inputs[0]); return m.m

def facade(near,scale=1.0):
    m=Mat('cephe'); g=m.n('NewGeometry'); P=m.n('SeparateXYZ',{0:g.outputs['Position']}); N=m.n('SeparateXYZ',{0:g.outputs['Normal']})
    A=m.n('SeparateColor',{0:m.n('VertexColor',layer_name='veri').outputs['Color']}); seed,kind,extra=A.outputs
    side=m.math('GREATER_THAN',m.math('ABSOLUTE',N.outputs[1]),m.math('ABSOLUTE',N.outputs[0]))
    hor=m.math('ADD',m.math('MULTIPLY',P.outputs[0],side),m.math('MULTIPLY',P.outputs[1],m.math('SUBTRACT',1.0,side)))
    hor=m.math('ADD',hor,m.math('MULTIPLY',seed,311.0))
    # Üç pencere düzeni: şerit, ızgara, dar dikey.
    ribbon,grid_,slim=(m.math('COMPARE',kind,v,0.1) for v in (0.0,0.5,1.0))
    pick=lambda a,b,c: m.math('ADD',m.math('ADD',m.math('MULTIPLY',ribbon,a),m.math('MULTIPLY',grid_,b)),m.math('MULTIPLY',slim,c))
    u=m.math('DIVIDE',hor,m.math('MULTIPLY',pick(1.55,2.3,1.15),scale)); v=m.math('DIVIDE',P.outputs[2],m.math('MULTIPLY',pick(3.4,3.1,3.7),scale))
    fu,fv=m.math('FRACT',u),m.math('FRACT',v); iu,iv=m.math('FLOOR',u),m.math('FLOOR',v)
    def inside(f,a,b): return m.math('MULTIPLY',m.math('GREATER_THAN',f,a),m.math('LESS_THAN',f,b))
    pane=m.math('MULTIPLY',inside(fu,pick(.05,.2,.3),pick(.95,.8,.72)),inside(fv,pick(.36,.26,.12),pick(.84,.8,.9)))
    wall=m.math('LESS_THAN',m.math('ABSOLUTE',N.outputs[2]),.5)
    cell=m.n('TexWhiteNoise',{'Vector':m.n('CombineXYZ',{0:iu,1:iv,2:m.math('ADD',m.math('MULTIPLY',seed,97.0),side)}).outputs[0]}); C=m.n('SeparateColor',{0:cell.outputs['Color']})
    floor=m.n('TexWhiteNoise',{'Vector':m.n('CombineXYZ',{0:m.math('FLOOR',m.math('DIVIDE',iu,7.0)),1:iv,2:m.math('MULTIPLY',seed,53.0)}).outputs[0]}).outputs[0]
    dens=m.math('ADD',.13,m.math('MULTIPLY',extra,.35))
    lit=m.math('MAXIMUM',m.math('LESS_THAN',cell.outputs[0],dens),m.math('MULTIPLY',m.math('LESS_THAN',floor,m.math('MULTIPLY',dens,.5)),m.math('LESS_THAN',cell.outputs[0],.85)))
    blind=m.math('SUBTRACT',1.0,m.math('MULTIPLY',m.math('GREATER_THAN',fv,m.math('ADD',.4,m.math('MULTIPLY',C.outputs[1],.7))),.75))
    warm=m.n('MixRGB',{0:C.outputs[0],1:(1,.36,.09),2:(1,.70,.38)}).outputs[0]
    tint=m.n('MixRGB',{0:m.math('LESS_THAN',C.outputs[2],.16),1:warm,2:(.25,.85,.95)}).outputs[0]
    tint=m.n('MixRGB',{0:m.math('GREATER_THAN',C.outputs[2],.955),1:tint,2:(1,.12,.45)}).outputs[0]
    inner=m.n('TexNoise',{'Vector':m.n('CombineXYZ',{0:m.math('MULTIPLY',u,5.0),1:m.math('MULTIPLY',v,4.0),2:m.math('MULTIPLY',seed,31.0)}).outputs[0],'Scale':1.0,'Detail':2.0}).outputs[0]
    inner=m.math('MULTIPLY',m.math('ADD',.25,m.math('MULTIPLY',m.math('MULTIPLY',inner,inner),3.2)),m.math('SUBTRACT',1.0,m.math('MULTIPLY',m.math('LESS_THAN',m.math('ABSOLUTE',m.math('SUBTRACT',fu,.5)),.03),.8)))
    pane=m.math('MULTIPLY',pane,inner)
    glow=m.math('MULTIPLY',m.math('MULTIPLY',m.math('MULTIPLY',pane,wall),m.math('MULTIPLY',lit,blind)),m.math('ADD',.35,m.math('MULTIPLY',C.outputs[1],2.2)))
    # Beton: derz çizgileri, akmış kir, ıslak parlaklık.
    seam=m.math('MAXIMUM',m.math('LESS_THAN',fv,.05),m.math('LESS_THAN',m.math('FRACT',m.math('DIVIDE',iu,4.0)),.0))
    st=m.n('TexNoise',{'Vector':m.n('CombineXYZ',{0:m.math('MULTIPLY',hor,.9),1:0.0,2:m.math('MULTIPLY',P.outputs[2],.05)}).outputs[0],'Scale':1.0,'Detail':6.0}).outputs[0]
    dirt=m.math('MULTIPLY',m.math('SUBTRACT',1.0,m.math('MULTIPLY',seam,.6)),m.math('ADD',.25,m.math('MULTIPLY',st,1.3)))
    base=m.n('MixRGB',{0:seed,1:(.050,.052,.060),2:(.075,.058,.048)}).outputs[0]
    col=m.n('MixRGB',{0:1.0,1:base,2:m.n('CombineXYZ',{0:dirt,1:dirt,2:dirt}).outputs[0]},blend_type='MULTIPLY').outputs[0]
    rough=m.math('SUBTRACT',.62,m.math('MULTIPLY',pane,.5))
    return haze(m,m.pbr(col,rough,0,tint,glow),near)

def plain(name,color,near,rough=.6,metal=0.0,glow=None,power=0.0):
    m=Mat(name); return haze(m,m.pbr(color,rough,metal,glow,power),near)

def sign(tex,at,h,near,power=3.0,face=(0,-1),frame=None,alpha=1.0):
    img=bpy.data.images.load(f'{TEX}/{tex}.png',check_existing=True); w=h*img.size[0]/img.size[1]
    m=Mat(tex); t=m.n('TexImage',{'Vector':m.n('TexCoord').outputs['UV']},image=img)
    sh=m.pbr((.01,.01,.012),.3,0,t.outputs[0],power)
    if alpha<1: sh=m.n('MixShader',{0:alpha,1:m.n('BsdfTransparent').outputs[0],2:sh}).outputs[0]
    haze(m,sh,near*1.6)
    a=math.atan2(face[1],face[0])+math.pi/2; c,s=math.cos(a),math.sin(a); x,y,z=at
    me=bpy.data.meshes.new(tex); me.from_pydata([(x-c*w/2,y-s*w/2,z),(x+c*w/2,y+s*w/2,z),(x+c*w/2,y+s*w/2,z+h),(x-c*w/2,y-s*w/2,z+h)],[],[(0,1,2,3)])
    uv=me.uv_layers.new(); uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); me.materials.append(m.m)
    o=bpy.data.objects.new(tex,me); bpy.context.collection.objects.link(o)
    if frame: box('cerceve',(x-face[0]*.12*frame,y-face[1]*.12*frame,z-.05*h),(w*1.04,.2*frame,h*1.1),plain('cer',(.02,.02,.022),near,.5,.5),a)
    return w

def shop(name,color,near):
    """Vitrin içi: raflar ve raflarda dizili küçük eşyalar."""
    m=Mat(name); P=m.n('SeparateXYZ',{0:m.n('NewGeometry').outputs['Position']}); y,z=P.outputs[1],P.outputs[2]
    row=m.math('DIVIDE',z,.48); fz=m.math('FRACT',row); col=m.math('DIVIDE',y,.17)
    k=m.n('TexWhiteNoise',{'Vector':m.n('CombineXYZ',{0:m.math('FLOOR',col),1:m.math('FLOOR',row),2:2.0}).outputs[0]}); C=m.n('SeparateColor',{0:k.outputs['Color']})
    item=m.math('MULTIPLY',m.math('LESS_THAN',fz,m.math('MULTIPLY',k.outputs[0],.85)),m.math('GREATER_THAN',m.math('FRACT',col),.12)); shelf=m.math('GREATER_THAN',fz,.93)
    thing=m.n('MixRGB',{0:.45,1:color,2:k.outputs['Color']}).outputs[0]
    tint=m.n('MixRGB',{0:item,1:color,2:thing}).outputs[0]
    p=m.math('MULTIPLY',m.math('SUBTRACT',1.0,m.math('MULTIPLY',shelf,.93)),m.math('SUBTRACT',1.5,m.math('MULTIPLY',item,m.math('ADD',.75,m.math('MULTIPLY',C.outputs[1],.6)))))
    return haze(m,m.pbr((.02,.02,.02),.5,0,tint,p),near)

def tower(b,r,x,y,w,l,h,seed=None,detail=2):
    """Kademeli gövde, düşey kaburgalar, kat silmeleri, çatı kalabalığı."""
    seed=r.random() if seed is None else seed; kind=r.choice([0,.5,1]); ex=r.random()**2; z=0; W,L=w,l; n=r.choice([1,2,2,3,3]) if h>40 else r.choice([1,1,2])
    for k in range(n):
        part=(h-z)*(1 if k==n-1 else r.uniform(.45,.7))
        b.box('cephe',x,y,z,W,L,part,seed,kind,extra=ex)
        if detail:
            if r.random()<.55:
                q=r.choice([3,4,5]); 
                for i in range(q+1):
                    for s in (-1,1):
                        b.box('beton',x-W/2+W*i/q,y+s*L/2,z,.55,.8,part+1); b.box('beton',x+s*W/2,y-L/2+L*i/q,z,.8,.55,part+1)
            for i in range(1,int(part/(11 if kind else 17))): b.box('beton',x,y,z+i*(11 if kind else 17),W+.9,L+.9,.5)
            for i in range(int(part/9)*detail):   # kutular, klimalar, borular, balkonlar
                s=r.choice([-1,1]); zz=z+r.uniform(3,max(4,part-3))
                if r.random()<.5: b.box('metal',x+r.uniform(-.42,.42)*W,y+s*(L/2+.4),zz,r.uniform(.8,2.4),1.0,r.uniform(.7,1.9))
                else: b.box('metal',x+s*(W/2+.4),y+r.uniform(-.42,.42)*L,zz,1.0,r.uniform(.8,2.4),r.uniform(.7,1.9))
            for i in range(detail):
                s=r.choice([-1,1]); b.box('metal',x+r.uniform(-.45,.45)*W,y+s*(L/2+.25),z,.35,.35,part)
        b.box('beton',x,y,z+part,W+.7,L+.7,.9); z+=part
        W*=r.uniform(.62,.86); L*=r.uniform(.62,.86)
    if detail:
        for i in range(r.randint(3,7)): b.box('metal',x+r.uniform(-.35,.35)*W,y+r.uniform(-.35,.35)*L,z,r.uniform(1,4),r.uniform(1,4),r.uniform(1,4))
        for i in range(r.randint(0,3)): b.box('metal',x+r.uniform(-.35,.35)*W,y+r.uniform(-.35,.35)*L,z,.22,.22,r.uniform(6,18))
        if r.random()<.4: b.box('kirmizi',x,y,z+4,.7,.7,.7)

def world(top=(0.004,0.012,0.022),low=(0.24,0.085,0.035),power=1.0):
    w=bpy.context.scene.world; t=w.node_tree; bg=t.nodes['Background']; N=t.nodes.new
    c=N('ShaderNodeTexCoord'); s=N('ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Generated'],s.inputs[0]); r=N('ShaderNodeValToRGB'); t.links.new(s.outputs[2],r.inputs[0])
    e=r.color_ramp.elements; e[0].position,e[0].color=0.0,(*low,1); e[1].position,e[1].color=.42,(*top,1); q=e.new(.12); q.color=(.050,.052,.062,1)
    t.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=power

def mats(near):
    return {'cephe':facade(near),'beton':plain('beton',(.045,.045,.05),near,.55),'metal':plain('metal',(.05,.052,.056),near,.4,.6),
      'kirmizi':plain('kirmizi',(0,0,0),near,glow=(1,.04,.02),power=30),'sari':plain('sari',(0,0,0),near,glow=(1,.45,.12),power=14),'beyaz':plain('beyaz',(0,0,0),near,glow=COLD,power=10),
      'pembe':plain('pembe',(0,0,0),near,glow=(1,.06,.35),power=9),'camgobegi':plain('camg',(0,0,0),near,glow=(.05,.9,.85),power=7)}

def mizan(b,x,y,h):
    """Mizan kulesi: şehrin tek düzgün, soğuk, karartılmış anıtı; iki kanat ve aralarında ışık yarığı."""
    for s in (-1,1):
        z=0
        for k,(w,l,p) in enumerate(((34,60,.34),(28,50,.28),(22,40,.23),(15,30,.15))):
            b.box('anit',x+s*(w/2+2),y,z,w,l,h*p,taper=.93); 
            for q in range(6): b.box('anit',x+s*(w/2+2)-w*.42+q*w*.168,y-l/2-.6,z,1.6,2,h*p*.98,taper=1)
            b.box('beyaz',x+s*(w/2+2),y,z+h*p,w*.95,l*.95,.7); z+=h*p
    b.box('beyaz',x,y,0,1.8,14,h*.99); b.box('anit',x,y+10,0,10,16,h*1.06); b.box('metal',x,y+10,h*1.06,1.2,1.2,h*.16); b.box('kirmizi',x,y+10,h*1.22,2,2,2)

def aerial(samples,era='mizan',dawn=False,cars=True):
    """era: once (Mizan'dan önce), mizan, bitti (kule sönük). cars=False: araçları compose.py hareketli çizer."""
    s=reset(samples,(1600,900)); r=random.Random(21); near=400; b=Batch(); world(*(((.10,.115,.16),(.95,.42,.26),1.0) if dawn else ((.008,.026,.040),(.17,.075,.060))))
    # Kamera güneyden, bir ana cadde boyunca kuleye bakar.
    for i in range(-13,14):
        for j in range(0,26):
            x,y=i*38+(19 if i>=0 else -19)*0,j*40
            if i==0: continue
            if abs(i)<4 and 13<=j<=17: continue
            d=abs(i); H=r.uniform(26,70)+(r.random()**3)*110+(26 if d<3 else 0)
            if j<3 and d<3: H=min(H,40+j*2)
            if j==3 and d<3: H=r.uniform(92,120)
            tower(b,r,x+r.uniform(-3,3),y+r.uniform(-3,3),r.uniform(22,31),r.uniform(22,32),H,detail=2 if j<9 else (1 if j<16 else 0))
            if r.random()<.5: tower(b,r,x+r.uniform(-14,14),y+r.uniform(-14,14),r.uniform(9,15),r.uniform(9,15),H*r.uniform(.5,1.25),detail=1 if j<12 else 0)
    if era!='once': mizan(b,0,610,265)
    # Uzaktaki basamaklı dev yapılar.
    for x,y,w,h in ((-330,900,230,170),(360,980,260,200)):
        for k in range(9): b.box('cephe',x,y,k*h/9,w*(1-k*.092),w*(1-k*.092),h/9,.3+k*.01,.0,extra=.55)
    # Cadde: ışıklı araç akışı, üst geçitler.
    for k in range(230 if cars else 0):
        y=r.uniform(-40,560); lane=r.choice([-7,-4,4,7]); b.box('sari' if lane>0 else 'kirmizi',lane,y,.5,1.3,r.uniform(1.5,5),.5)
    for y,z in ((95,17),(255,24),(400,20)):
        b.box('beton',0,y,z,560,6,1.6); b.box('sari',0,y-3.1,z+1.7,560,.12,.22)
        for q in range(-9,10): b.box('beton',q*30+15,y,0,2.4,2.4,z)
        b.box('metal',r.uniform(-60,60),y,z+1.7,46,3.4,3.6); b.box('beyaz',r.uniform(-30,30),y-1.8,z+3.2,44,.1,1.0)
    # Uçan araçlar.
    for k in range(26 if cars else 0):
        x,y,z=r.uniform(-90,90),r.uniform(60,560),r.uniform(48,150); b.box('metal',x,y,z,2,4.4,1); b.box('beyaz' if k%2 else 'kirmizi',x,y-2.3,z+.3,1.8,.3,.35)
    M=mats(near); M['cephe']=facade(near,.82); M['anit']=plain('anit',(.022,.025,.032),near*1.35,.28,.55)
    if era=='bitti': M['beyaz']=plain('beyaz',(.08,.08,.09),near)
    b.build(M)
    g=Mat('yer'); n=g.n('TexNoise',{'Scale':.12,'Detail':5.0}).outputs[0]; ground=haze(g,g.pbr((.012,.012,.014),g.math('MULTIPLY_ADD',n,.6,-.1)),near); box('yer',(0,400,-1),(3000,3000,1),ground)
    # Tabelalar cadde cephelerinde.
    names=['v_otel','v_cay','v_tamir','v_eczane','v_balik','v_devre','v_hamam','v_liman']
    for k in range(34):
        side=r.choice([-1,1]); y=30+k*13+r.uniform(-4,4); sign(names[k%8],(side*r.uniform(19.5,22),y,r.uniform(12,40)),r.uniform(12,20),near,2.6,(0,-1),.8)
    sign('b_goz' if era=='mizan' else 'b_vapur',(-39,101,44),46,near,2.6,(.22,-1),2); sign('b_corba',(35,101,46),30,near,1.6,(-.2,-1),2); sign('b_fm',(72,99,56),17,near,2.4,(-.3,-1),2); 
    if era=='mizan': sign('h_mizan',(0,578,206),13,near*2,3.0)
    # Cadde ışığı.
    for k,(x,y,z,c,p) in enumerate([(0,60,9,(1,.4,.12),40000),(0,170,9,(1,.42,.14),30000),(0,300,10,(1,.42,.14),36000),(-20,140,50,(.4,.8,1),16000),(28,110,40,(1,.2,.08),15000),(0,560,70,COLD,90000 if era=='mizan' else 1)]): light('POINT',(x,y,z),c,p,6)
    light('AREA',(-60,-60,150),(.35,.65,1),60000,90,aim=(0,60,20))
    if dawn: light('SUN',(300,900,200),(1,.55,.30),2.2,.05,aim=(0,0,0))
    cam=camera(31); cam.location=(7,-84,64); look(cam,(-2,300,86)); return s

def game(samples):
    """Masaüstünün arkası: iki çatı ilanı, üst banttaki boşluğa, kulenin iki yanına denk gelir."""
    s=aerial(samples); s.render.resolution_x,s.render.resolution_y=1920,1080; r=random.Random(5); b=Batch(); near=400
    for x,y,h in ((-31,318,150),(37,182,121)): tower(b,r,x,y,28,28,h)
    for x,y,z in ((-31,303,150),(37,167,121)):
        for q in (-9,0,9): b.box('metal',x+q,y,z,.5,.5,9)
    M=mats(near); M['cephe']=facade(near,.82); b.build(M)
    sign('h_vapur',(-31,302,155),15,near*2,2.8,(0,-1),1.2); sign('h_muze',(37,166,124.5),10,near*2,2.8,(0,-1),1)
    return s

def street(samples,people=True,shut_all=None,era='mizan'):
    """shut_all: None rastgele, False bütün dükkânlar açık, True hepsi kapalı ve tabelalar sönük."""
    global SHOPS; SHOPS=[]
    s=reset(samples,(1600,900)); r=random.Random(8); near=48; global TOP, WARMFOG; TOP=13.0; WARMFOG=(.24,.10,.085); b=Batch(); world((.006,.020,.030),(.09,.045,.045),.9)
    M=mats(near); M['cephe']=facade(near,.95); M['lastik']=plain('lastik',(.02,.02,.022),near,.7); M['branda1']=plain('branda',(.22,.03,.02),near,.7); M['branda2']=plain('branda2',(.02,.09,.10),near,.7); M['anit']=plain('anit',(.02,.023,.03),near*7,.3,.5)
    colors=['h_kirtasiye','h_kablo','h_plak','h_lokanta','h_firin','h_kasa','h_acik','h_kablo','h_lokanta']
    for side in (-1,1):
        y=-2.0
        for k in range(13):
            w=r.uniform(4.6,6.6); face=side*4.3; cx=side*(4.3+4); h=r.uniform(17,44)
            b.box('cephe',cx,y+w/2,3.5,8,w-.1,h,r.random(),r.choice([0,.5,1]),extra=.35)
            b.box('beton',cx,y+w/2,3.3,8.5,w,.35)
            for q in (0,w): b.box('beton',face+side*.3,y+q,0,1.0,.5,3.4)
            # Vitrin: içi ışıklı, raflı; bazıları yarı inik kepenkli.
            col=r.choice(['v1','v2','v3','v4']); b.box(col,face+side*2.2,y+w/2,.0,.1,w-.6,3.1); b.box('beton',face+side*.5,y+w/2,0,.5,w-.6,.75)
            for q in range(7): b.box('metal',face+side*r.uniform(.7,1.8),y+.6+r.random()*(w-1.2),.6,.35,.35,r.uniform(.3,1.5))
            for q in range(4): b.box('beton',face+side*.55,y+.5+q*(w-1)/3,.75,.08,.08,2.4)
            shut=r.choice([0,0,.6,1.3,2.5]); shut=shut if shut_all is None else (2.95 if shut_all else 0); SHOPS.append((side,y,y+w))
            for q in range(int(shut/.11)): b.box('metal',face+side*.45,y+w/2,3.2-q*.11,.07,w-.7,.09)
            if k%2==0 or r.random()<.3:
                for q in range(8): b.box(('branda1','branda2')[(k+q%2)%2] if q%2 else 'beton',face-side*.75,y+w/2+(q-3.5)*w/9,2.95-0*.1,1.6,w/9.2,.05)
            for q in range(r.randint(4,8)):   # klima, boru, kablo kutusu, balkon
                zz=r.uniform(4.3,16); yy=y+r.uniform(.5,w-.5); b.box('metal',face-side*.3,yy,zz,.65,.95,.65); b.box('lastik',face-side*.05,yy+.3,3.5,.09,.09,zz-3.5)
            for q in range(3):
                zz=5.2+q*3.3
                if r.random()<.45:
                    b.box('beton',face-side*.55,y+w/2,zz,1.2,w*.7,.14)
                    for e in range(12): b.box('metal',face-side*1.1,y+w*.15+e*w*.7/11,zz,.03,.03,.95)
                    b.box('metal',face-side*1.1,y+w/2,zz+.95,.05,w*.7,.05)
            y+=w
    for k in range(46):  # caddeyi geçen kablolar
        y,z=r.uniform(0,58),r.uniform(5,13); n=12; y2=y+r.uniform(-4,4); sag=r.uniform(.3,1.2)
        for i in range(n):
            t=(i+.5)/n; b.box('lastik',-4.3+8.6*t,y+(y2-y)*t,z-sag*4*t*(1-t),8.6/n*1.03,.035,.035,turn=math.atan2(y2-y,8.6))
    for k in range(16): # kaldırım eşyası
        side=r.choice([-1,1]); yy=r.uniform(7,48); b.box(r.choice(['metal','branda1','branda2','beton']),side*r.uniform(3.2,3.9),yy,0,r.uniform(.4,.8),r.uniform(.4,.9),r.uniform(.4,1.1),turn=r.random())
    if era=='mizan': mizan(b,2,330,150)
    dim=.06 if shut_all else 1
    for i,c in enumerate([(1,.45,.14),(1,.62,.30),(.15,.75,.80),(1,.16,.30)]): M[f'v{i+1}']=shop(f'v{i+1}',c,near)
    b.build(M)
    # Islak yol: taş döşeme ve su birikintisi.
    g=Mat('yol'); co=g.n('NewGeometry').outputs['Position']; n=g.n('TexNoise',{'Vector':co,'Scale':.42,'Detail':5.0}).outputs[0]; pud=g.n('ValToRGB',{0:n}); e=pud.color_ramp.elements; e[0].position,e[1].position=.42,.56
    br=g.n('TexBrick',{'Vector':co,'Scale':1.0,'Mortar Size':.018,'Brick Width':.62,'Row Height':.31}); bump=g.n('Bump',{'Strength':.35,'Height':g.math('MULTIPLY',g.math('SUBTRACT',1.0,br.outputs['Fac' if 'Fac' in br.outputs else 1]),pud.outputs[0])})
    p=g.n('BsdfPrincipled',{'Base Color':(.022,.022,.026),'Roughness':g.math('MULTIPLY_ADD',pud.outputs[0],.30,.03),'Normal':bump.outputs[0]}); box('yol',(0,40,-.1),(9.2,140,.1),haze(g,p.outputs[0],near))
    for side in (-1,1): box('kaldirim',(side*3.75,40,0),(1.2,140,.13),plain('kald',(.04,.04,.045),near,.25))
    names=['v_otel','v_cay','v_tamir','v_eczane','v_balik','v_devre','v_hamam','v_liman']
    for k in range(15): side=-1 if k%2 else 1; sign(names[(k*3)%8],(side*r.uniform(3.0,3.6),5+k*3.1,r.uniform(3.9,7.5)),r.uniform(2.2,3.6),near,3.4*dim,(0,-1),.7)
    for k in range(9): side=1 if k%2 else -1; sign(colors[k],(side*2.95,4.6+k*4.2,3.35),.85 if k!=5 else 1.15,near,3.0*dim,(-side*.75,-1),.5)
    sign('b_goz' if era=='mizan' else 'b_vapur',(-3.1,31,9.5),9,near*1.5,2.6,(.42,-1),.8); sign('b_fm',(3.0,24,11),3.0,near*1.5,2.4,(-.4,-1),.8)
    black=plain('kisi',(.014,.014,.018),near,.45)
    def walker(x,y,umb,turn=0):
        tube('b1',(x-.1,y,.42),.075,.84,black,.09); tube('b2',(x+.1,y+.14,.42),.075,.84,black,.09); tube('m',(x,y+.05,1.08),.27,.95,black,.17); ball('omuz',(x,y+.05,1.45),(.24,.14,.12),black); ball('bas',(x,y+.05,1.70),(.1,.115,.135),black)
        if umb:
            tube('sap',(x+.16,y,1.75),.012,.85,black); tube('semsiye',(x+.1,y,2.12),.62,.26,umb,.04,sides=8)
    if people: clear=plain('semsiye',(.10,.012,.03),near,.25); walker(-.75,8.6,clear); walker(1.35,12.5,plain('s2',(.01,.05,.06),near,.25)); walker(.4,19,None); walker(-1.7,24,black); walker(1.9,29,black)
    for x,y,z,c,pw in [(-2.6,6,3.0,(1,.3,.1),120),(2.6,9,3.2,(.1,.85,.8),110),(-2.4,16,3.4,(1,.08,.35),170),(2.4,21,3.4,(1,.45,.12),190),(0,34,6,(1,.4,.15),700),(-1.5,30,12,(.45,.75,1),500)]: light('POINT',(x,y,z),c,pw*2.6*(.12 if shut_all and y<30 else 1),.35)
    cam=camera(27); cam.location=(.35,-2.6,1.5); look(cam,(-.05,20,4.1)); return s

if __name__=='__main__':
    name,out,n=sys.argv[1],sys.argv[2],int(sys.argv[3]); s=globals()[name](n)
    if len(sys.argv)>4: s.render.resolution_percentage=int(sys.argv[4])
    s.render.filepath=out; bpy.ops.render.render(write_still=True)
