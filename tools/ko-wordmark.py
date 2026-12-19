#!/usr/bin/env python3
# (v736) مولّد كلمة KO SPORT تبع لوغو ستوديو (رسمة SVG بدل نص، وحرف R فيه نابين متل N تبع فينوم).
# التشغيل: pip install fonttools brotli uharfbuzz ، وخط Exo 2 من npm: npm pack @fontsource/exo-2 (files/exo-2-latin-900-italic.woff2)
#   python3 tools/ko-wordmark.py /path/to/exo-2-latin-900-italic.woff2  > بيطبع الأرقام وبيكتب ko-sport-wm.svg و uri.txt بنفس المجلد
# بعدين انسخ uri.txt مكان --kwm بـ src/assets/store.css (قاعدة v736)، وإذا تغيّرت الأرقام صحّح width/height/margin هناك.
import json, re
# Builds the KO SPORT wordmark as SVG path data from Exo 2 Black Italic, with optional fangs (Venum-N style)
import sys, json, io
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
import uharfbuzz as hb
SRC=sys.argv[1] if len(sys.argv)>1 else '/tmp/fnt/package/files/exo-2-latin-900-italic.woff2'
ft=TTFont(SRC); ft.flavor=None; buf=io.BytesIO(); ft.save(buf); data=buf.getvalue()
ft=TTFont(io.BytesIO(data)); glyf=ft['glyf']; gs=ft.getGlyphSet()
face=hb.Face(data); font=hb.Font(face)
CAP=690; D=round(0.321*CAP,1)   # fang depth = dragon bottom below baseline
def shape(text):
    b=hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(font,b,{"kern":True,"liga":True})
    names=[ft.getGlyphName(i.codepoint) for i in b.glyph_infos]; pos=[(p.x_advance,p.x_offset) for p in b.glyph_positions]
    return names,pos
def contours(name):
    g=glyf[name]; c,ends,flags=g.getCoordinates(glyf); out=[];s=0
    for e in ends: out.append([[list(c[i]),bool(flags[i]&1)] for i in range(s,e+1)]); s=e+1
    return out
def lerp_edge(p_top,p_bot,depth):  # extend line p_top->p_bot below baseline to y=-depth
    (x1,y1),(x2,y2)=p_top,p_bot; t=(x2-x1)/(y2-y1); return [x2+t*(-depth-y2), -depth]
def fang(cs,ci,i_corner_inner,i_corner_outer,i_edge_top,depth):
    """insert a tip between the two bottom corners; the tip continues the inner edge down to -depth"""
    pts=cs[ci]; inner=pts[i_corner_inner][0]; top=pts[i_edge_top][0]
    tip=lerp_edge(top,inner,depth)
    a,b=i_corner_inner,i_corner_outer
    ins=max(a,b) if abs(a-b)==1 else 0
    pts.insert(ins,[tip,True]); return tip
def mods(variant):
    m={}
    if 'R' in variant:   # R: stem (contour1: 41..44 -> local 0..3) and leg (contour0 local 14,15,16)
        cs=contours('R')
        # leg first (contour 0): bottom edge 14(616,0 outer) -> 15(392,0 inner); inner edge top = 16(374,209)
        fang(cs,0,15,14,16,D*variant['R'][1])
        # stem (contour 1 local idx): 0:(320,690) 1:(223,0 inner) 2:(11,0 outer) 3:(108,690)
        fang(cs,1,1,2,0,D*variant['R'][0])
        m['R']=cs
    if 'P' in variant:
        cs=contours('P'); fang(cs,1,1,2,0,D*variant['P']); m['P']=cs   # P stem contour1: 0:(324,690) 1:(227,0) 2:(11,0) 3:(108,690)
    if 'T' in variant:   # T stem contour0: 0:(473,690) 1:(376,0) 2:(159,0) 3:(256,690) -> symmetric dagger tip
        cs=contours('T'); pts=cs[0]; mid=[(376+159)/2-0.1406*D*variant['T'], -D*variant['T']]; pts.insert(2,[mid,True]); m['T']=cs
    return m
def draw_contours(pen,cs):
    for pts in cs:
        # TrueType: rotate so we start on an on-curve point
        k=next(i for i,(p,on) in enumerate(pts) if on); pts=pts[k:]+pts[:k]
        pen.moveTo(tuple(pts[0][0])); i=1; n=len(pts)
        seg=[]
        for p,on in pts[1:]+[pts[0]]:
            if on:
                if seg: pen.qCurveTo(*[tuple(q) for q in seg],tuple(p)); seg=[]
                else: pen.lineTo(tuple(p))
            else: seg.append(p)
        if seg: pen.qCurveTo(*[tuple(q) for q in seg],tuple(pts[0][0]))
        pen.closePath()
def build(variant, text='KO SPORT'):
    names,pos=shape(text); m=mods(variant); x=0; parts={'ko':SVGPathPen(gs),'sp':SVGPathPen(gs)}; split=None; xmin=1e9; xmax=-1e9
    from fontTools.pens.boundsPen import BoundsPen
    for idx,(n,(adv,off)) in enumerate(zip(names,pos)):
        which='ko' if idx<2 else 'sp'
        if n=='space': split=x+adv/2
        tp=TransformPen(parts[which],(1,0,0,-1,x+off,0))   # flip y: svg y = -font y
        bp=BoundsPen(gs); tb=TransformPen(bp,(1,0,0,1,x+off,0))
        if n in m: draw_contours(tp,m[n]); draw_contours(tb,m[n])
        elif n!='space': gs[n].draw(tp); gs[n].draw(tb)
        if bp.bounds: xmin=min(xmin,bp.bounds[0]); xmax=max(xmax,bp.bounds[2])
        x+=adv
    return {'ko':parts['ko'].getCommands(),'sp':parts['sp'].getCommands(),'adv':x,'xmin':xmin,'xmax':xmax,'split':split,'D':D,'top':704,'cap':CAP}
if __name__=='__variants__':
    V={'none':{}, 'A':{'R':(1,1)}, 'B':{'P':0.55,'R':(1,1)}, 'C':{'T':1}, 'D':{'R':(0,1)}}
    out={k:build(v) for k,v in V.items()}
    json.dump(out,open('/tmp/wm/variants.json','w'))
    for k,v in out.items(): print(k,'adv',v['adv'],'ink',round(v['xmin'],1),round(v['xmax'],1),'split',v['split'],'len',len(v['ko'])+len(v['sp']))

# ---- final (variant A: R stem + leg fangs) ----
v=build({'R':(1,1)})
rnd=lambda s: re.sub(r'-?\d+\.\d+', lambda m: ('%.1f'%float(m.group())).rstrip('0').rstrip('.'), s)
d=rnd(v['ko']+v['sp'])
w=v['xmax']-v['xmin']; h=704+v['D']
svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{v['xmin']:g} -704 {w:g} {h:g}'><path d='{d}'/></svg>"
open('ko-sport-wm.svg','w').write(svg)
uri="data:image/svg+xml,"+svg.replace('<','%3C').replace('>','%3E')
open('uri.txt','w').write(uri)
split=(v['split']-v['xmin'])/w*100
print(json.dumps({'xmin':v['xmin'],'xmax':v['xmax'],'adv':v['adv'],'w':w,'h':h,'D':v['D'],'split%':round(split,2),'svgBytes':len(svg),'uriBytes':len(uri),
 'css':{'width':round(w/1000,4),'height':round(h/1000,4),'mt':round(-(704-690)/1000,4),'mr':round(-(v['xmax']-v['adv'])/1000,4),'ml':round(v['xmin']/1000,4),'mb':round(0.69-(-(704-690)/1000+h/1000),4),'dragon':round(1.321*0.69,4),'dragon_mb':round(0.69-1.321*0.69,4)}}))
