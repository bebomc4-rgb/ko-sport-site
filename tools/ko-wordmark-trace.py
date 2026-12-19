# (v746) حروف KO SPORT مرسومة من صورة البوستر تبع صاحب المتجر نفسها، مش من خط (طلبو: «نفس الصورة تمام بدون أي تغيير»).
# tools/poster-wordmark-mask.png = الحروف سودا قصّيناها من البوستر (6 أضعاف). التشغيل: pip install potracer opencv-python numpy pillow
#   python3 tools/ko-wordmark-trace.py  > بيكتب poster_glyphs.css: حطّو مكان قواعد html[data-kp] .kl-g1..7 بـ src/assets/store.css
import os, numpy as np, cv2, potrace, urllib.parse
from PIL import Image
m=np.array(Image.open(os.path.join(os.path.dirname(__file__),'poster-wordmark-mask.png')).convert('L'))<128
n,lab,st,cen=cv2.connectedComponentsWithStats(m.astype(np.uint8),8)
comps=sorted([i for i in range(1,n) if st[i,4]>800],key=lambda i:st[i,0])
top=min(st[i,1] for i in comps); cap=412-38
sc=0.718/cap
out=[];prev=None
SAFE=" =:/,.'"
for k,i in enumerate(comps,1):
    x,y,w,h,_=st[i]; g=(lab==i)[top:(top+h if k==4 else top+cap+1), x:x+w]
    H,W=g.shape
    pl=potrace.Bitmap(~g).trace(turdsize=10,alphamax=1.0,opticurve=True,opttolerance=0.2)
    d=[]
    for c in pl:
        sp=c.start_point;d.append("M%.1f %.1f"%(sp.x,sp.y))
        for s in c.segments:
            if s.is_corner:d.append("L%.1f %.1fL%.1f %.1f"%(s.c.x,s.c.y,s.end_point.x,s.end_point.y))
            else:d.append("C%.1f %.1f %.1f %.1f %.1f %.1f"%(s.c1.x,s.c1.y,s.c2.x,s.c2.y,s.end_point.x,s.end_point.y))
        d.append("Z")
    svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 %d %d' preserveAspectRatio='none'><path fill-rule='evenodd' d='%s'/></svg>"%(W,H,''.join(d))
    gw=W*sc; gm=0.012 if prev is None else (x-prev)*sc; prev=x+w
    extra=("height:calc(var(--wf) * %.4f);"%(H*sc)) if k==4 else ""
    out.append('html[data-kp] .kl-g%d{--gw:%.4f;--gm:%.4f;--gu:url("data:image/svg+xml,%s");%s}'%(k,gw,gm,urllib.parse.quote(svg,safe=SAFE),extra))
css_note="بعدها لازم تضل القاعدة: html[data-kp] .kl-wg .kl-g.kl-g4{height:calc(var(--wf) * <طول P>)}"
css="/* (v745) صاحب المتجر بحسابو بس: كلمة KO SPORT مرسومة من صورة البوستر تبعو حرف حرف (خيار خط البوستر ببطاقة حجم اللوغو، ko_kwm) */\n"+"\n".join(out)+"\n"
open('poster_glyphs.css','w').write(css); print(len(css))
