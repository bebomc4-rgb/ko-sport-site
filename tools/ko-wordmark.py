#!/usr/bin/env python3
# (v738) مولّد كلمة KO SPORT تبع لوغو ستوديو، بنمط فينوم (صاحب المتجر 20/12/2026: «خلّيه متل نمط خط كلمة VENUM، بدل حرف R خلّي O، وعدّل كل الحروف لتتناسب حتى KO»):
#   خط Exo 2 Black (عادي مش مايل) + قصّات شفرة: أسفل سيقان K وP وR مقصوص لجوّا، رجل K وR كمان، سن T رأس مثلث، أطراف خط T مايلة، ورؤوس K مدبّبة لفوق،
#   وحرف O تبع SPORT تحتو نابين معقوفين لجوّا (متل أنياب الحية بفينوم) لحد أسفل التنين بالضبط (-221.5 بوحدات الخط = 0.321 × طول الحروف 690).
# (v736 كان: Exo 2 Black Italic وحرف R فيه نابين، انشال بطلب صاحب المتجر «تعديل R مو حلو».)
# (v740) شكل «البادج» متل بوستر صاحب المتجر: KO و SPORT كل وحدة برسمة لحالها (بمربّعين مايلين أصفر ورمادي بالـ CSS):
#   python3 tools/ko-wordmark.py <exo-2-latin-900-italic.woff2> parts  > بيكتب ko.svg و sport.svg و uri-ko.txt و uri-sport.txt وبيطبع العرض
# (v739) صاحب المتجر: «لا، رجّع KO SPORT متل ما كانت»: FINAL صار الحروف الأصلية بلا أي تعديل من Exo 2 Black Italic (متل النص قبل v736 بالضبط)،
#   ونمط فينوم ضل هون كـ VENUM إذا رجع طلبو: python3 tools/ko-wordmark.py <exo-2-latin-900-normal.woff2> venum
# التشغيل: pip install fonttools brotli uharfbuzz ، والخط: npm pack @fontsource/exo-2 (files/exo-2-latin-900-normal.woff2)
#   python3 tools/ko-wordmark.py /path/to/exo-2-latin-900-normal.woff2  > بيكتب ko-sport-wm.svg و uri.txt بالمجلد الحالي وبيطبع الأرقام
# بعدين حط uri.txt مكان --kwm بـ src/assets/store.css (قاعدة v738)، وصحّح width/margin/النسبة (split%) إذا تغيّرو.
import io, json, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import uharfbuzz as hb
SRC=sys.argv[1] if len(sys.argv)>1 and sys.argv[1].endswith('.woff2') else '/tmp/fnt/package/files/exo-2-latin-900-italic.woff2'
ft=TTFont(SRC); ft.flavor=None; buf=io.BytesIO(); ft.save(buf); data=buf.getvalue()
ft=TTFont(io.BytesIO(data)); glyf=ft['glyf']; gs=ft.getGlyphSet()
face=hb.Face(data); font=hb.Font(face)
CAP=690; D=round(0.321*CAP,1)
def shape(text):
    b=hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(font,b,{"kern":True})
    return [ft.getGlyphName(i.codepoint) for i in b.glyph_infos],[p.x_advance for p in b.glyph_positions]
def contours(name):
    g=glyf[name]; c,ends,flags=g.getCoordinates(glyf); out=[];s=0
    for e in ends: out.append([[list(c[i]),bool(flags[i]&1)] for i in range(s,e+1)]); s=e+1
    return out
def setp(cs,ci,li,x=None,y=None):
    p=cs[ci][li][0]
    if x is not None: p[0]=x
    if y is not None: p[1]=y
def cuts(name,hb_,ht,tc):
    cs=contours(name)
    if name=='K':
        setp(cs,1,22-13,y=hb_)          # stem bottom-left raised  (inward blade)
        setp(cs,1,13-13,y=690-ht)       # stem top-right lowered   (spike at top-left)
        setp(cs,0,9,y=hb_)              # leg bottom-right raised  (inward blade)
        setp(cs,0,12,y=690-ht)          # arm top-left lowered     (spike at top-right)
    if name=='P':
        setp(cs,1,35-33,y=hb_)          # stem bottom-left raised
    if name=='R':
        setp(cs,1,43-41,y=hb_)          # stem bottom-left raised
        setp(cs,0,14,y=hb_)             # leg bottom-right raised
    if name=='T':
        st=cs[0]; st[1][0][1]=hb_; st[2][0][1]=hb_; st.insert(2,[[ (203+420)/2, 0],True])   # V point under the stem
        bar=cs[1]; bar[1][0][0]=613-tc; bar[2][0][0]=10+tc                                   # blade ends on the bar
    return cs
def draw(pen,cs):
    for pts in cs:
        k=next(i for i,(p,on) in enumerate(pts) if on); pts=pts[k:]+pts[:k]
        pen.moveTo(tuple(pts[0][0])); seg=[]
        for p,on in pts[1:]+[pts[0]]:
            if on:
                if seg: pen.qCurveTo(*[tuple(q) for q in seg],tuple(p)); seg=[]
                else: pen.lineTo(tuple(p))
            else: seg.append(p)
        if seg: pen.qCurveTo(*[tuple(q) for q in seg],tuple(pts[0][0]))
        pen.closePath()
def fangs(ox, spread=0.29, base=150, depth=D, lean=0.30, top=60):
    # two curved fangs under an O whose pen x is ox (O ink 32..675, centre 353.5); written straight in SVG coords (y down)
    c=353.5; out=[]
    for s in (-1,1):
        bx=c+s*spread*643
        x_out=bx+s*base/2; x_in=bx-s*base/2
        tip=bx-s*base*lean            # tip leans inward
        out.append(f"M{ox+x_out:.1f} {-top:.1f}C{ox+x_out:.1f} {depth*0.30:.1f} {ox+tip+s*base*0.16:.1f} {depth*0.80:.1f} {ox+tip:.1f} {depth:.1f}"
                   f"C{ox+tip-s*base*0.02:.1f} {depth*0.62:.1f} {ox+x_in:.1f} {depth*0.30:.1f} {ox+x_in:.1f} {-top:.1f}Z")
    return ''.join(out)
def build(opt):
    names,advs=shape('KO SPORT'); x=0; ko=SVGPathPen(gs); sp=SVGPathPen(gs); fpath=''; xmin=1e9; xmax=-1e9; ymin=1e9; ymax=-1e9; split=None; o_count=0
    for idx,(n,adv) in enumerate(zip(names,advs)):
        pen=ko if idx<2 else sp
        if n=='space': split=x+adv/2; x+=adv; continue
        tp=TransformPen(pen,(1,0,0,-1,x,0)); bp=BoundsPen(gs); tb=TransformPen(bp,(1,0,0,1,x,0))
        cs=cuts(n,opt['hb'],opt['ht'],opt['tc']) if opt.get('cuts') else contours(n)
        draw(tp,cs); draw(tb,cs)
        xmin=min(xmin,bp.bounds[0]); xmax=max(xmax,bp.bounds[2]); ymin=min(ymin,bp.bounds[1]); ymax=max(ymax,bp.bounds[3])
        if n=='O':
            o_count+=1
            if (o_count==2 and opt['fangs']=='sport') or (o_count==1 and opt['fangs']=='ko'):
                fp=fangs(x,spread=opt.get('spread',0.29),base=opt.get('base',150),lean=opt.get('lean',0.30))
                fpath+=fp
                if o_count==1: ko_f=True
        x+=adv
    # fang path is in font coords (y up) -> flip for svg
    fsvg=fpath
    if fsvg: ymin=min(ymin,-D)
    return {'ko':ko.getCommands(),'sp':sp.getCommands(),'fangs':fsvg,'fang_on':opt['fangs'],'adv':x,'xmin':xmin,'xmax':xmax,'ymin':ymin,'ymax':ymax,'split':split,'D':D}
VENUM={'cuts':True,'hb':95,'ht':70,'tc':80,'fangs':'sport','spread':0.27,'base':175,'lean':0.36}   # v738 (Exo 2 Black عادي)
FINAL={'cuts':False,'fangs':'none'}                                                                 # v739: الحروف الأصلية (Exo 2 Black Italic)
def build_text(text):
    names,advs=shape(text); x=0; pen=SVGPathPen(gs); xmin=1e9; xmax=-1e9
    for n,adv in zip(names,advs):
        if n!='space':
            tp=TransformPen(pen,(1,0,0,-1,x,0)); bp=BoundsPen(gs); tb=TransformPen(bp,(1,0,0,1,x,0))
            cs=contours(n); draw(tp,cs); draw(tb,cs); xmin=min(xmin,bp.bounds[0]); xmax=max(xmax,bp.bounds[2])
        x+=adv
    return pen.getCommands(),xmin,xmax,x
def parts_main():
    rnd=lambda s: re.sub(r'-?\d+\.\d+', lambda m: ('%.1f'%float(m.group())).rstrip('0').rstrip('.'), s)
    out={}
    for name,text in (('ko','KO'),('sport','SPORT')):
        d,x0,x1,adv=build_text(text); w=x1-x0
        svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{x0:g} -704 {w:g} 718'><path d='{rnd(d)}'/></svg>"
        open(f'{name}.svg','w').write(svg); open(f'uri-{name}.txt','w').write("data:image/svg+xml,"+svg.replace('<','%3C').replace('>','%3E'))
        out[name]={'xmin':x0,'xmax':x1,'adv':adv,'w_em':round(w/1000,4),'bytes':len(svg)}
    print(json.dumps(out))
def gap_main(extra=196):
    # (v742) الحروف الأصلية بس المسافة بين KO و SPORT متل نسخة البوستر (0.62 من طول الحروف بدل 0.34): SPORT منزاح +extra
    rnd=lambda s: re.sub(r'-?\d+\.\d+', lambda m: ('%.1f'%float(m.group())).rstrip('0').rstrip('.'), s)
    dk,k0,k1,kadv=build_text('KO'); ds,s0,s1,sadv=build_text('SPORT')
    names,advs=shape('KO SPORT'); start=sum(advs[:3])+extra
    x0=k0; x1=start+s1; w=x1-x0
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{x0:g} -704 {w:g} 718'><path d='{rnd(dk)}'/><path transform='translate({start:g} 0)' d='{rnd(ds)}'/></svg>"
    open('ko-sport-wm.svg','w').write(svg); open('uri.txt','w').write("data:image/svg+xml,"+svg.replace('<','%3C').replace('>','%3E'))
    split=(k1+start+s0)/2
    print(json.dumps({'w':round(w/1000,4),'split%':round((split-x0)/w*100,2),'ml':round(x0/1000,4),'mr':round((sum(advs)+extra-x1)/1000,4)}))
def glyphs_main(extra=196):
    # (v743) كل حرف رسمة لحالو لحتى صاحب المتجر يتحكّم بالمسافات من حسابو (بين كل الحروف، وبين KO و SPORT)
    rnd=lambda s: re.sub(r'-?\d+\.\d+', lambda m: ('%.1f'%float(m.group())).rstrip('0').rstrip('.'), s)
    names,advs=shape('KO SPORT'); x=0; out=[]
    for i,(n,adv) in enumerate(zip(names,advs)):
        if n!='space':
            pen=SVGPathPen(gs); bp=BoundsPen(gs); cs=contours(n)
            draw(TransformPen(pen,(1,0,0,-1,0,0)),cs); draw(bp,cs)
            gx0,gx1=bp.bounds[0],bp.bounds[2]
            svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{gx0:g} -704 {gx1-gx0:g} 718'><path d='{rnd(pen.getCommands())}'/></svg>"
            out.append({'g':n,'x0':x+gx0,'x1':x+gx1,'w':gx1-gx0,'uri':"data:image/svg+xml,"+svg.replace('<','%3C').replace('>','%3E')})
        x+=adv+(extra if n=='space' else 0)
    for i in range(1,len(out)): out[i]['m']=out[i]['x0']-out[i-1]['x1']
    out[0]['m']=out[0]['x0']; end=x-out[-1]['x1']
    json.dump({'g':out,'end':end},open('glyphs.json','w'))
    print([(o['g'],round(o['w']),round(o['m'])) for o in out],'end',round(end))
if __name__=='__main__' and 'glyphs' in sys.argv[2:]:
    glyphs_main()
elif __name__=='__main__' and 'gap' in sys.argv[2:]:
    gap_main()
elif __name__=='__main__' and 'parts' in sys.argv[2:]:
    parts_main()
elif __name__=='__main__':
    v=build(VENUM if 'venum' in sys.argv[2:] else FINAL)
    rnd=lambda s: re.sub(r'-?\d+\.\d+', lambda m: ('%.1f'%float(m.group())).rstrip('0').rstrip('.'), s)
    top=v['ymax']; bot=v['ymin']; w=v['xmax']-v['xmin']; h=top-bot
    paths=f"<path d='{rnd(v['ko']+v['sp'])}'/>"+(f"<path d='{v['fangs']}'/>" if v['fangs'] else '')
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{v['xmin']:g} {-top:g} {w:g} {h:g}'>{paths}</svg>"
    open('ko-sport-wm.svg','w').write(svg)
    open('uri.txt','w').write("data:image/svg+xml,"+svg.replace('<','%3C').replace('>','%3E'))
    mt=-(top-CAP)/1000
    print(json.dumps({'xmin':v['xmin'],'xmax':v['xmax'],'adv':v['adv'],'top':top,'bottom':bot,'w':w,'h':h,'split%':round((v['split']-v['xmin'])/w*100,2),
      'css':{'width':round(w/1000,4),'height':round(h/1000,4),'mt':round(mt,4),'ml':round(v['xmin']/1000,4),'mr':round(-(v['xmax']-v['adv'])/1000,4),'mb':round(CAP/1000-(mt+h/1000),4)},'svgBytes':len(svg)}))
