# Theme explorations for Payment Motion Studio: five full-app mockups with a
# card-by-card settings panel. Coin image is cut from the real studio render.
import pathlib
OUT = pathlib.Path(__file__).parent
FONTS = """@font-face{font-family:'Inter Tight';src:url(inter.woff2)}@font-face{font-family:'Fraunces';src:url(fraunces.woff2)}@font-face{font-family:'Manrope';src:url(manrope.woff2)}"""

ICON = {
 'up': '<svg viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg>',
 'right': '<svg viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
 'play': '<svg viewBox="0 0 16 16"><path d="M5 3.5v9l7.5-4.5z" class="f"/></svg>',
 'dl': '<svg viewBox="0 0 16 16"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg>',
 'info': '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.3"/><path d="M8 7.3v3.9"/><circle cx="8" cy="5" r=".6" class="f"/></svg>',
 'dash': '<svg viewBox="0 0 28 12"><path d="M2 6h17"/><circle cx="23" cy="6" r="3"/></svg>',
 'spin': '<svg viewBox="0 0 28 12"><ellipse cx="5" cy="6" rx="1.2" ry="4"/><ellipse cx="12" cy="6" rx="2.6" ry="4"/><circle cx="21" cy="6" r="4"/></svg>',
 'toss': '<svg viewBox="0 0 28 12"><path d="M2 10C8-1 16-1 20 7"/><circle cx="23" cy="8" r="2.6"/></svg>',
 'bounce': '<svg viewBox="0 0 28 12"><path d="M2 6h14q4 0 6-2"/><circle cx="22" cy="6" r="3"/></svg>',
 'sound': '<svg viewBox="0 0 16 16"><path d="M3 6h2.5L9 3v10L5.5 10H3z"/><path d="M11.5 5.5a3.5 3.5 0 0 1 0 5"/></svg>',
}
def ripple_icon(k):
    return {'None':'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6"/><path d="M5 15 15 5"/></svg>',
            'Soft':'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5" class="f"/></svg>',
            'Echo':'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="3"/><circle cx="10" cy="10" r="5.5"/><circle cx="10" cy="10" r="8"/></svg>',
            'Pulse':'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5"/><circle cx="10" cy="10" r="4.5" class="f"/></svg>',
            'Halo':'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" class="soft"/><circle cx="10" cy="10" r="4"/></svg>'}[k]

def card(n, title, why, body):
    return f'<section class="card"><header><span class="num">{n}</span><div class="tt"><h2>{title}</h2><p>{why}</p></div><span class="inf">{ICON["info"]}</span></header>{body}</section>'

def panel():
    motion = f"""<div class="lbl">Direction</div><div class="seg"><span class="on">{ICON['up']}Bottom to top</span><span>{ICON['right']}Left to right</span></div>
<div class="lbl">Animation</div><div class="tiles">{''.join(f'<div class="tile{" on" if k=="Spin" else ""}"><div><b>{k}</b><span>{d}</span></div>{ICON[k.lower()]}</div>' for k,d in [('Dash','Straight and fast'),('Spin','Spins as it flies'),('Toss','Tumbles end over end'),('Bounce','Springs back')])}</div>
<div class="sl"><span class="lbl in">Speed</span><div class="trk"><i style="width:34%"></i><b style="left:34%"></b></div><output>1.00× · 3.0 s</output></div>"""
    ripple = '<div class="chips5">' + ''.join(f'<span class="{"on" if k=="Soft" else ""}">{ripple_icon(k)}{k}</span>' for k in ['None','Soft','Echo','Pulse','Halo']) + '</div>'
    sound = f"""<div class="row"><span>{ICON['sound']}Play a sound</span><i class="sw"></i></div><div class="pills off">{''.join(f'<span class="{"on" if k=="Chime" else ""}">{k}</span>' for k in ['Chime','Marimba','Glass','Coin','Pop'])}</div>"""
    coin = """<div class="lbl">Metal</div><div class="metals"><span class="on"><i class="g"></i>Gold</span><span><i class="s"></i>Silver</span><span><i class="b"></i>Bronze</span></div>
<div class="lbl">Finish</div><div class="seg three"><span class="on">Polished</span><span>Brushed</span><span>Matte</span></div>"""
    return ('<aside class="panel">' + card(1,'Motion','How the coin travels.',motion) + card(2,'Ripple','What happens when it lands.',ripple)
            + card(3,'Sound','A short cue on arrival.',sound) + card(4,'Coin','Metal, finish and symbol.',coin) + '</aside>')

def stage(extra=''):
    return f"""<section class="stage"><div class="stage-top"><div class="chips-sum"><span>Spin</span><span>Bottom to top</span><span>Soft ripple</span><span>Gold</span></div><span class="replay">{ICON['play']}Replay</span></div>
<div class="phone-wrap"><div class="phone"><div class="island"></div><div class="rip r1"></div><div class="rip r2"></div><img class="coin" src="coin.png"><div class="paid"><b>₹1,250 paid</b><span>to Arjun's Café</span></div></div></div>
<div class="timeline"><span class="tplay">{ICON['play']}</span><div class="tl"><div class="tl-fill"></div><b></b><span class="m" style="left:0%">Launch</span><span class="m" style="left:55%">Land</span><span class="m" style="left:80%">Ripple</span></div><output>1.4 / 3.0 s</output></div>{extra}</section>"""

def header():
    return f"""<header class="top"><div class="brand"><span class="mark"></span><b>Payment Motion Studio</b><em>Design the moment money moves.</em></div>
<div class="acts"><span class="btn">Code</span><span class="btn cta">{ICON['dl']}Export JSON</span></div></header>"""

BASE = """*{box-sizing:border-box}html,body{margin:0;width:1440px;height:952px;overflow:hidden}
svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}svg .f{fill:currentColor;stroke:none}svg .soft{opacity:.35;stroke-width:3}
.app{width:1440px;height:900px;display:flex;flex-direction:column}
.top{height:68px;display:flex;align-items:center;gap:16px;padding:0 28px;flex:none}
.brand{display:flex;align-items:center;gap:10px;margin-right:auto}.brand b{font-size:16.5px;letter-spacing:-.01em}.brand em{font-style:normal;font-size:13px;opacity:.62;margin-left:6px}
.mark{width:26px;height:26px;border-radius:50%}
.acts{display:flex;gap:8px}.btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:11px;font-size:13.5px;font-weight:620}
.main{flex:1;display:grid;grid-template-columns:1fr 400px;min-height:0}
.panel{padding:16px 18px 16px 4px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.card{border-radius:16px;padding:16px 18px 18px}
.card header{display:flex;gap:12px;align-items:flex-start;padding-bottom:14px;margin-bottom:14px}
.tt{flex:1}.card h2{margin:0;font-size:15px;line-height:22px;letter-spacing:-.01em}.card p{margin:1px 0 0;font-size:12.5px;opacity:.68}
.num{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font-size:11.5px;font-weight:700;flex:none}
.inf svg{width:18px;height:18px}
.lbl{font-size:12px;font-weight:650;margin:0 0 8px}.lbl.in{margin:0}
.seg{display:grid;grid-template-columns:1fr 1fr;padding:3px;border-radius:10px;margin-bottom:14px}.seg.three{grid-template-columns:repeat(3,1fr);margin:0}
.seg span{display:flex;align-items:center;justify-content:center;gap:7px;height:32px;border-radius:7px;font-size:12.5px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}
.tile{display:flex;justify-content:space-between;align-items:flex-start;gap:6px;padding:10px 11px;border-radius:11px}
.tile b{display:block;font-size:13px}.tile span{display:block;font-size:11.5px;opacity:.65;margin-top:1px}.tile svg{width:26px;height:12px;margin-top:3px;opacity:.7}
.sl{display:grid;grid-template-columns:52px 1fr 92px;gap:12px;align-items:center}.sl output{font-size:12px;text-align:right;opacity:.75;font-variant-numeric:tabular-nums}
.trk{position:relative;height:4px;border-radius:2px}.trk i{position:absolute;left:0;top:0;bottom:0;border-radius:2px}.trk b{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%}
.chips5{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.chips5 span{display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 0 8px;border-radius:11px;font-size:11.5px}.chips5 svg{width:20px;height:20px}
.row{display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:10px}.row span{display:flex;gap:8px;align-items:center}
.sw{width:34px;height:20px;border-radius:10px;position:relative}.sw::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff}
.pills{display:flex;gap:6px;flex-wrap:wrap}.pills span{padding:6px 11px;border-radius:99px;font-size:12px}.pills.off{opacity:.45}
.metals{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}.metals span{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:11px;font-size:12.5px;font-weight:600}
.metals i{width:18px;height:18px;border-radius:50%}.metals .g{background:radial-gradient(circle at 35% 30%,#FFF0B8,#D4A53C 55%,#8E6A1E)}.metals .s{background:radial-gradient(circle at 35% 30%,#fff,#C9CCD1 55%,#8D9198)}.metals .b{background:radial-gradient(circle at 35% 30%,#FFD9B8,#C27A45 55%,#7A4422)}
.stage{position:relative;display:flex;flex-direction:column;padding:18px 28px 20px 28px;min-width:0}
.stage-top{display:flex;align-items:center;gap:12px}.chips-sum{display:flex;gap:6px;flex:1}.chips-sum span{padding:6px 11px;border-radius:99px;font-size:12px;font-weight:600}
.replay{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:99px;font-size:12.5px;font-weight:650}.replay svg{width:12px;height:12px}
.phone-wrap{flex:1;display:grid;place-items:center;min-height:0}
.phone{position:relative;width:300px;height:600px;border-radius:46px;padding:12px;overflow:hidden}
.island{position:absolute;top:22px;left:50%;width:84px;height:24px;margin-left:-42px;border-radius:12px;z-index:3}
.coin{position:absolute;left:50%;top:44%;width:170px;height:170px;margin:-85px 0 0 -85px;filter:drop-shadow(0 24px 22px rgba(60,40,10,.28));z-index:2}
.rip{position:absolute;left:50%;top:44%;border-radius:50%;transform:translate(-50%,-50%);z-index:1}.r1{width:240px;height:240px}.r2{width:330px;height:330px}
.paid{position:absolute;left:0;right:0;bottom:120px;text-align:center;z-index:2}.paid b{display:block;font-size:20px;letter-spacing:-.02em}.paid span{font-size:12.5px;opacity:.6}
.timeline{display:grid;grid-template-columns:36px 1fr 86px;gap:14px;align-items:center;height:56px;padding:0 16px 0 10px;border-radius:16px;max-width:760px;width:100%;margin:0 auto}
.tplay{display:grid;place-items:center;width:36px;height:36px;border-radius:50%}.tplay svg{width:13px;height:13px}
.tl{position:relative;height:4px;border-radius:2px;margin-top:-10px}.tl-fill{position:absolute;left:0;top:0;bottom:0;width:47%;border-radius:2px}.tl b{position:absolute;left:47%;top:50%;width:2px;height:22px;margin:-11px 0 0 -1px;border-radius:1px}
.tl .m{position:absolute;top:12px;font-size:10.5px;transform:translateX(-50%);white-space:nowrap;opacity:.6}.tl .m:first-of-type{transform:none}
.timeline output{font-size:12px;text-align:right;font-variant-numeric:tabular-nums;opacity:.75}
.theme-tag{position:absolute;left:0;right:0;top:900px;height:52px;display:flex;gap:12px;align-items:center;padding:0 28px;background:#111;color:#fff;font:600 13px 'Inter Tight',sans-serif;z-index:9}.theme-tag span{font-weight:400;opacity:.82;font-size:12px}
"""
def page(name, note, css):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONTS}{BASE}{css}</style></head><body>
<div class="app">{header()}<div class="main">{stage()}{panel()}</div></div><div class="theme-tag"><b>{name}</b><span>{note}</span></div></body></html>"""

T = {}
T['1-studio-light'] = ('1 · Studio Light', 'The current product, refined: white cards on warm grey, black for selection, one quiet accent.', """
body{background:#F3F2EF;font-family:'Inter Tight',sans-serif;color:#121211}
.top{background:#fff;border-bottom:1px solid #E7E5E0}.mark{background:radial-gradient(circle at 35% 30%,#FFF0B8,#D4A53C 55%,#8E6A1E)}
.btn{border:1px solid #DCDAD4;background:#fff}.btn.cta{background:#121211;color:#fff;border-color:#121211}
.card{background:#fff;border:1px solid #E7E5E0;box-shadow:0 1px 2px rgba(0,0,0,.03)}.card header{border-bottom:1px solid #EFEDE8}
.num{background:#121211;color:#fff}.inf{color:#8A8880}
.seg{background:#F2F1EE}.seg .on{background:#fff;font-weight:650;box-shadow:0 1px 2px rgba(0,0,0,.08),0 0 0 1px rgba(0,0,0,.05)}
.tile{border:1px solid #E7E5E0}.tile.on{border:1.5px solid #121211;padding:9.5px 10.5px}
.trk{background:#E6E4DF}.trk i{background:#121211}.trk b{background:#fff;border:1.5px solid #121211;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.chips5 span{border:1px solid #E7E5E0}.chips5 .on{border:1.5px solid #121211;font-weight:650}
.sw{background:#D8D6D0}.pills span{border:1px solid #E1DFD9}.pills .on{background:#121211;color:#fff}
.metals span{border:1px solid #E7E5E0}.metals .on{border:1.5px solid #121211}
.chips-sum span{background:#fff;border:1px solid #E1DFD9}.replay{border:1px solid #D4D2CB;background:#fff}
.phone{background:#121211;box-shadow:0 40px 80px -36px rgba(0,0,0,.5)}.phone::before{content:'';position:absolute;inset:12px;border-radius:36px;background:#fff}.island{background:#121211}
.rip{border:1.5px solid rgba(212,165,60,.35)}.r2{border-color:rgba(212,165,60,.15)}
.timeline{background:#fff;border:1px solid #E7E5E0}.tplay{background:#121211;color:#fff}.tl{background:#E6E4DF}.tl-fill{background:#121211}.tl b{background:#121211}
""")
T['2-ledger'] = ('2 · Ledger', 'Fintech-clean: cool white, deep green for money and selection, numbers set like a statement.', """
body{background:#F2F5F4;font-family:'Inter Tight',sans-serif;color:#0E1A17}
.top{background:#fff;border-bottom:1px solid #E2E8E6}.mark{background:#0F6B52;box-shadow:inset 0 0 0 6px #fff,0 0 0 1.5px #0F6B52}
.btn{border:1px solid #D7DFDC;background:#fff}.btn.cta{background:#0F6B52;color:#fff;border-color:#0F6B52}
.card{background:#fff;border:1px solid #E2E8E6;border-radius:14px}.card header{border-bottom:1px solid #EDF1F0}
.num{background:#E3F1EC;color:#0F6B52;border-radius:7px}.inf{color:#7C8B87}
.seg{background:#EFF3F2}.seg .on{background:#fff;color:#0F6B52;font-weight:650;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.tile{border:1px solid #E2E8E6}.tile.on{border:1.5px solid #0F6B52;background:#F3FAF7;padding:9.5px 10.5px}.tile.on svg{color:#0F6B52;opacity:1}
.trk{background:#E2E8E6}.trk i{background:#0F6B52}.trk b{background:#fff;border:2px solid #0F6B52}
.chips5 span{border:1px solid #E2E8E6}.chips5 .on{border:1.5px solid #0F6B52;background:#F3FAF7;color:#0F6B52;font-weight:650}
.sw{background:#D3DCD9}.pills span{border:1px solid #DCE4E1}.pills .on{background:#0F6B52;color:#fff}
.metals span{border:1px solid #E2E8E6}.metals .on{border:1.5px solid #0F6B52;background:#F3FAF7}
.sl output,.timeline output{font-family:'Inter Tight';font-weight:600;color:#0F6B52;opacity:1}
.chips-sum span{background:#fff;border:1px solid #DCE4E1}.replay{background:#fff;border:1px solid #CBD6D2;color:#0F6B52}
.phone{background:#0E1A17;box-shadow:0 40px 80px -36px rgba(14,40,30,.5)}.phone::before{content:'';position:absolute;inset:12px;border-radius:36px;background:linear-gradient(#F7FBF9,#E9F3EF)}.island{background:#0E1A17}
.rip{border:1.5px solid rgba(15,107,82,.28)}.r2{border-color:rgba(15,107,82,.12)}.paid b{color:#0F6B52}
.timeline{background:#fff;border:1px solid #E2E8E6}.tplay{background:#0F6B52;color:#fff}.tl{background:#E2E8E6}.tl-fill{background:#0F6B52}.tl b{background:#0E1A17}
""")
T['3-midnight'] = ('3 · Midnight Pro', 'A dark motion-tool look, like video software: charcoal cards, gold accent taken from the coin.', """
body{background:#0E0E10;font-family:'Inter Tight',sans-serif;color:#ECEAE4}
.top{background:#141416;border-bottom:1px solid #232327}.mark{background:radial-gradient(circle at 35% 30%,#FFF0B8,#D4A53C 55%,#8E6A1E)}
.btn{background:#1C1C20;border:1px solid #2C2C31}.btn.cta{background:linear-gradient(180deg,#E9C46A,#C9993A);color:#1A1406;border:0}
.panel{background:#0E0E10}.card{background:#17171A;border:1px solid #26262B}.card header{border-bottom:1px solid #232327}
.num{background:#2A2414;color:#E9C46A;border:1px solid #4A3F1F}.inf{color:#8C8A84}
.seg{background:#0F0F11;border:1px solid #232327}.seg .on{background:#2A2A30;font-weight:650}
.tile{background:#1C1C20;border:1px solid #2A2A2F}.tile.on{border:1.5px solid #E9C46A;padding:9.5px 10.5px}.tile.on svg{color:#E9C46A;opacity:1}
.trk{background:#2A2A2F}.trk i{background:#E9C46A}.trk b{background:#ECEAE4;box-shadow:0 0 0 4px rgba(233,196,106,.18)}
.chips5 span{background:#1C1C20;border:1px solid #2A2A2F}.chips5 .on{border:1.5px solid #E9C46A;color:#E9C46A}
.sw{background:#34343A}.pills span{background:#1C1C20;border:1px solid #2A2A2F}.pills .on{background:#E9C46A;color:#1A1406}
.metals span{background:#1C1C20;border:1px solid #2A2A2F}.metals .on{border:1.5px solid #E9C46A}
.stage{background:radial-gradient(600px 420px at 50% 45%,rgba(233,196,106,.12),transparent 70%)}
.chips-sum span{background:#1C1C20;border:1px solid #2A2A2F}.replay{border:1px solid #3A3A40}
.phone{background:#000;box-shadow:0 0 0 1px #2C2C31,0 50px 100px -30px rgba(0,0,0,.8)}.phone::before{content:'';position:absolute;inset:12px;border-radius:36px;background:#F5F3EE}.island{background:#000}
.rip{border:1.5px solid rgba(212,165,60,.4)}.r2{border-color:rgba(212,165,60,.16)}.paid{color:#121211}
.timeline{background:#17171A;border:1px solid #26262B}.tplay{background:#E9C46A;color:#1A1406}.tl{background:#2A2A2F}.tl-fill{background:#E9C46A}.tl b{background:#fff}
""")
T['4-editorial'] = ('4 · Atelier', 'Warm and premium, like a jeweller: cream paper, serif headings, gold used sparingly.', """
body{background:#F5EFE4;font-family:'Inter Tight',sans-serif;color:#1E1A14}
.top{background:#FBF7EF;border-bottom:1px solid #E8DFCD}.brand b{font-family:'Fraunces',serif;font-size:20px;font-weight:600;letter-spacing:-.01em}
.mark{background:radial-gradient(circle at 35% 30%,#FFF0B8,#D4A53C 55%,#8E6A1E);box-shadow:0 0 0 3px #FBF7EF,0 0 0 4px #D4A53C}
.btn{border:1px solid #DCCFB6;background:#FFFCF6}.btn.cta{background:#1E1A14;color:#F6E3A9;border-color:#1E1A14}
.card{background:#FFFCF6;border:1px solid #EADFCB;border-radius:14px}.card header{border-bottom:1px solid #F0E7D6}
.card h2{font-family:'Fraunces',serif;font-weight:600;font-size:17px}
.num{background:none;border:1px solid #C9A659;color:#8A6A22;font-family:'Fraunces',serif;font-weight:600}.inf{color:#9A8B6D}
.seg{background:#F3EBDC}.seg .on{background:#FFFCF6;font-weight:650;box-shadow:0 1px 2px rgba(80,60,20,.12)}
.tile{border:1px solid #EADFCB}.tile.on{border:1.5px solid #1E1A14;padding:9.5px 10.5px}
.trk{background:#E8DECB}.trk i{background:linear-gradient(90deg,#B8892E,#E3BE62)}.trk b{background:#FFFCF6;border:2px solid #B8892E}
.chips5 span{border:1px solid #EADFCB}.chips5 .on{border:1.5px solid #1E1A14;font-weight:650}
.sw{background:#DDD0B8}.pills span{border:1px solid #E3D6BE}.pills .on{background:#1E1A14;color:#F6E3A9}
.metals span{border:1px solid #EADFCB}.metals .on{border:1.5px solid #1E1A14}
.chips-sum span{background:#FFFCF6;border:1px solid #E3D6BE}.replay{border:1px solid #CDBC98;background:#FFFCF6}
.phone{background:#1E1A14;box-shadow:0 40px 80px -36px rgba(80,55,15,.55)}.phone::before{content:'';position:absolute;inset:12px;border-radius:36px;background:#FFFDF8}.island{background:#1E1A14}
.rip{border:1.5px solid rgba(184,137,46,.35)}.r2{border-color:rgba(184,137,46,.14)}.paid b{font-family:'Fraunces',serif;font-weight:600;font-size:22px}
.timeline{background:#FFFCF6;border:1px solid #EADFCB}.tplay{background:#1E1A14;color:#F6E3A9}.tl{background:#E8DECB}.tl-fill{background:#B8892E}.tl b{background:#1E1A14}
""")
T['5-glow'] = ('5 · Glow', 'Bad Day Lens family: frosted-glass cards on soft warm light, a sibling to the Spectrum theme.', """
body{font-family:'Manrope',sans-serif;color:#17130E}
.app{background:radial-gradient(900px 640px at 0% 0%,#FFE1C2,transparent 60%),radial-gradient(900px 600px at 100% 0%,#FFF1C9,transparent 60%),radial-gradient(1000px 700px at 50% 110%,#F3DCCB,transparent 60%),#FAF4EC}
.top{background:rgba(255,255,255,.45);backdrop-filter:blur(20px);border-bottom:1px solid rgba(255,255,255,.8)}
.mark{background:conic-gradient(from 200deg,#FFE7A3,#D4A53C,#8E6A1E,#E8C46A,#FFE7A3);box-shadow:0 4px 10px -4px rgba(180,130,40,.7)}
.btn{background:rgba(255,255,255,.7);border:1px solid #fff}.btn.cta{background:#17130E;color:#fff;border:0;box-shadow:0 10px 24px -10px rgba(23,19,14,.6)}
.card{background:rgba(255,255,255,.62);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.95);border-radius:18px;box-shadow:0 12px 32px -20px rgba(120,80,30,.4)}.card header{border-bottom:1px solid rgba(23,19,14,.07)}
.card h2{font-weight:750}.num{background:#17130E;color:#fff}.inf{color:#7A6E5E}
.seg{background:rgba(23,19,14,.05)}.seg .on{background:#fff;font-weight:700;box-shadow:0 2px 6px rgba(120,80,30,.14)}
.tile{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9)}.tile.on{background:#fff;border:1.5px solid #17130E;padding:9.5px 10.5px}
.trk{background:rgba(23,19,14,.1)}.trk i{background:linear-gradient(90deg,#E8C46A,#D98B3A)}.trk b{background:#fff;box-shadow:0 0 0 1px rgba(23,19,14,.12),0 2px 6px rgba(23,19,14,.28)}
.chips5 span{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9)}.chips5 .on{background:#fff;border:1.5px solid #17130E;font-weight:700}
.sw{background:rgba(23,19,14,.16)}.pills span{background:rgba(255,255,255,.7)}.pills .on{background:#17130E;color:#fff}
.metals span{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9)}.metals .on{background:#fff;border:1.5px solid #17130E}
.chips-sum span{background:rgba(255,255,255,.7);border:1px solid #fff}.replay{background:rgba(255,255,255,.6);border:1px solid rgba(23,19,14,.14)}
.phone{background:#17130E;box-shadow:0 40px 90px -34px rgba(120,80,30,.6)}.phone::before{content:'';position:absolute;inset:12px;border-radius:36px;background:#FFFDF9}.island{background:#17130E}
.rip{border:1.5px solid rgba(217,139,58,.35)}.r2{border-color:rgba(217,139,58,.14)}
.timeline{background:rgba(255,255,255,.62);backdrop-filter:blur(20px);border:1px solid #fff}.tplay{background:#17130E;color:#fff}.tl{background:rgba(23,19,14,.1)}.tl-fill{background:linear-gradient(90deg,#E8C46A,#D98B3A)}.tl b{background:#17130E}
""")
for k, (name, note, css) in T.items():
    (OUT / f'{k}.html').write_text(page(name, note, css))
print('ok')
