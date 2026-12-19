#!/usr/bin/env python3
# (v741) كلمة KO SPORT بخط بوستر صاحب المتجر (20/12/2026: «خود خط طريقة كتابة KO SPORT بهي الصورة»، مش الإطار):
#   خط Saira (variable) عريض 125 ووزن 790 ومايل (italic 12°)، ومطّينا الحروف بالعرض ×1.12، وزدنا الميلان (shear 0.12 ← حوالي 18° متل البوستر)،
#   ووسّعنا المسافة بين الحروف +50 وحدة. الحروف نفسها من الخط بلا أي تعديل يدوي.
# التشغيل: pip install fonttools brotli uharfbuzz ، والخط: npm pack @fontsource-variable/saira (files/saira-latin-wdth-italic.woff2)
#   python3 tools/ko-wordmark-poster.py /path/to/saira-latin-wdth-italic.woff2  > بيكتب poster-wm.svg و uri.txt وبيطبع الأرقام بوحدة F (طول الحروف = 0.69 F)
# بعدين حط uri.txt مكان --kwm بـ src/assets/store.css (قاعدة v741) وصحّح width/height/margin/النسبة إذا تغيّرو.
import sys, re
import io, json
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import uharfbuzz as hb
def inst(path, wght, wdth):
    f=TTFont(path); f=instancer.instantiateVariableFont(f,{'wght':wght,'wdth':wdth}); b=io.BytesIO(); f.flavor=None; f.save(b); return b.getvalue()
def word(data, text, sx=1.0, shear=0.0, track=0):
    ft=TTFont(io.BytesIO(data)); gs=ft.getGlyphSet(); face=hb.Face(data); font=hb.Font(face)
    buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(font,buf,{"kern":True})
    pen=SVGPathPen(gs); x=0; xmin=1e9; xmax=-1e9; ymin=1e9; ymax=-1e9; marks=[]
    for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
        n=ft.getGlyphName(info.codepoint)
        if n!='space':
            m=(sx,0,shear,-1,x,0); gs[n].draw(TransformPen(pen,m))
            bp=BoundsPen(gs); gs[n].draw(TransformPen(bp,(sx,0,shear,1,x,0)))
            xmin=min(xmin,bp.bounds[0]); xmax=max(xmax,bp.bounds[2]); ymin=min(ymin,bp.bounds[1]); ymax=max(ymax,bp.bounds[3])
        marks.append((n,x))
        x+=pos.x_advance*sx+track
    return pen.getCommands(),xmin,xmax,ymin,ymax,x-track,ft['OS/2'].sCapHeight,marks

WGHT,WDTH,SX,SHEAR,TRACK=790,125,1.12,0.12,50
if __name__=='__main__':
    path=sys.argv[1] if len(sys.argv)>1 else '/tmp/saira/package/files/saira-latin-wdth-italic.woff2'
    data=inst(path,WGHT,WDTH)
    d,x0,x1,y0,y1,adv,cap,marks=word(data,'KO SPORT',SX,SHEAR,TRACK)
    i=[n for n,_ in marks].index('space'); split=marks[i][1]+(marks[i+1][1]-marks[i][1])/2
    k=0.69/cap; w=x1-x0; h=y1-y0
    rnd=lambda s: re.sub(r'-?\d+\.\d+', lambda m: ('%.1f'%float(m.group())).rstrip('0').rstrip('.'), s)
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{x0:.1f} {-y1:.1f} {w:.1f} {h:.1f}'><path d='{rnd(d)}'/></svg>"
    open('poster-wm.svg','w').write(svg); open('uri.txt','w').write("data:image/svg+xml,"+svg.replace('<','%3C').replace('>','%3E'))
    mt=-(y1-cap)*k
    print(json.dumps({'split%':round((split-x0)/w*100,2),'F':{'width':round(w*k,4),'height':round(h*k,4),'mt':round(mt,4),'mb':round(0.69-(mt+h*k),4),'ml':round(max(0,x0)*k,4),'mr':round((adv-x1)*k,4)}}))
