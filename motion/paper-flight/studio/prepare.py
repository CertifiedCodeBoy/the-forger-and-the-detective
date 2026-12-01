"""Make page artwork, vector type, fiber tile and the shared shot score."""
from pathlib import Path
import json
import base64
import io
import math
import random
import xml.etree.ElementTree as ET

import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFilter
from fontTools.pens.basePen import BasePen
from fontTools.svgLib.path import parse_path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "presentation" / "assets"
# Paper A (StyleGAN2, arXiv:1912.04958) lives at <project>/assets/paper.pdf.
PDF = ROOT.parents[1] / "assets" / "paper.pdf"
ASSETS.mkdir(exist_ok=True, parents=True)
rng = random.Random(191204958)

PAGE_W, PAGE_H = 612, 792          # US Letter, PDF points. Page-local X = x/306-1, Y = (396-y)/306.
VIEW_W, VIEW_H = .8, .45           # visible width/height per unit camera distance (45 mm lens, 36 mm sensor, 16:9)


def local(x, y):
    return x/(PAGE_W/2)-1, (PAGE_H/2-y)/(PAGE_W/2)


def layout(page):
    """Locate the title and the abstract on page one with PyMuPDF text blocks.
    The ratios below reproduce the original hand-keyed composition, so any
    two-column paper is framed the same way without new keys."""
    blocks = [b for b in page.get_text("dict")["blocks"] if b["type"] == 0]
    spans = [(s, l) for b in blocks for l in b["lines"] for s in l["spans"] if s["text"].strip()]
    horizontal = [(s, l) for s, l in spans if abs(l["dir"][1]) < 1e-3 and s["bbox"][1] < PAGE_H*.4]
    big = max(s["size"] for s, _ in horizontal)
    title = [s["bbox"] for s, _ in horizontal if s["size"] > big-.5]
    title = [min(b[0] for b in title), min(b[1] for b in title), max(b[2] for b in title), max(b[3] for b in title)]
    head = next(b for b in blocks
                if "".join(s["text"] for l in b["lines"] for s in l["spans"]).strip().lower() == "abstract")
    mid = PAGE_W/2
    # Left column: horizontal body blocks below the heading that stay left of the gutter.
    column = [b["bbox"] for b in blocks if b["bbox"][2] < mid and b["bbox"][1] > head["bbox"][1]
              and b["bbox"][2]-b["bbox"][0] > PAGE_W*.3]
    col_x0, col_x1 = min(b[0] for b in column), max(b[2] for b in column)
    head_y = (head["bbox"][1]+head["bbox"][3])/2
    col_cx = (col_x0+col_x1)/2

    # Title hold (frames 224/240): fit the title width with 30% margin; title centre
    # sits 57.6% down the frame, so the sheet's top edge stays in view.
    title_w = (title[2]-title[0])/(PAGE_W/2)
    title_d = title_w*1.3/VIEW_W
    title_h_pt = title_d*VIEW_H*(PAGE_W/2)
    title_focus = local((title[0]+title[2])/2, (title[1]+title[3])/2-(.576-.5)*title_h_pt)
    # Abstract hold (frames 288/306): the column fills 55% of the frame width and sits right of
    # centre (its centre at 70% of the width), leaving the left of the frame for S1's info lines.
    # The heading sits 13.8% below the top of the frame.
    col_w = (col_x1-col_x0)/(PAGE_W/2)
    abs_d = col_w/(.55*VIEW_W)
    abs_h_pt = abs_d*VIEW_H*(PAGE_W/2)
    abs_w_pt = abs_d*VIEW_W*(PAGE_W/2)
    abs_focus = local(col_cx-.20*abs_w_pt, head_y+(.5-.138)*abs_h_pt)
    # Dive / glyph-release target: column centre, 70 pt under the heading (inside the abstract body).
    target_pt = (col_cx, head_y+70.4)
    return dict(title_bbox=title, title_focus=title_focus, title_dist=title_d,
                column=(col_x0, col_x1), heading_y=head_y, abs_focus=abs_focus, abs_dist=abs_d,
                target_pt=target_pt, target=local(*target_pt))


class Contours(BasePen):
    """Sample each original font outline for editable Blender curve splines."""
    def __init__(self):
        super().__init__(None)
        self.rings = []

    def _moveTo(self, p):
        self.rings.append([p])

    def _lineTo(self, p):
        self.rings[-1].append(p)

    def _curveToOne(self, b, c, d):
        a = self.rings[-1][-1]
        for i in range(1, 7):
            t = i / 6
            self._lineTo(tuple((1-t)**3*a[j] + 3*(1-t)**2*t*b[j] +
                               3*(1-t)*t*t*c[j] + t**3*d[j] for j in (0, 1)))

    def _closePath(self):
        pass

    def _endPath(self):
        pass


def page_assets(geo):
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
    doc = pymupdf.open(PDF)
    page = doc[0]
    tx, ty = geo["target_pt"]
    root = ET.fromstring(page.get_svg_image(text_as_path=True))
    paths = {el.get("id"): el.get("d") for el in root.iter() if el.get("d")}
    outlines, ink = {}, []
    # Traverse every printed glyph, including rotated margin type and the link.
    for parent in list(root.iter()):
        for el in list(parent):
            ch = el.get("data-text", "")
            if not ch.strip() or not el.tag.endswith("}use"):
                continue
            a, b, _, _, x, y = map(float, el.get("transform")[7:-1].split(","))
            radius = math.hypot((x-tx)/43, (y-ty)/29)
            font_key = el.get("{http://www.w3.org/1999/xlink}href")[1:]
            color = el.get("fill", "#000000")
            key = font_key + color
            path = paths[font_key]
            if key not in outlines:
                pen = Contours()
                parse_path(path, pen)
                points = [p for ring in pen.rings for p in ring]
                bounds = [min(p[i] for p in points)-.035 for i in (0,1)]
                bounds += [max(p[i] for p in points)+.035 for i in (0,1)]
                outlines[key] = dict(path=path, rings=pen.rings, bounds=bounds, color=color)
            start = round(305 + min(19,radius*2.7) + rng.uniform(0,7))
            ink.append(dict(key=key, char=ch, x=x, y=y, size=math.hypot(a,b), yaw=math.atan2(-b,a), start=start,
                            end=start+rng.randint(32,50), turn=rng.uniform(-.85,.85),
                            drift=rng.uniform(-.10,.10), rise=rng.uniform(.65,1.3)))
    expected = sum(bool(e.get("data-text","").strip()) for e in root.iter())
    assert len(ink) == expected and expected > 0
    # Must also match the PDF's own non-whitespace glyph count.
    in_pdf = sum(1 for b in page.get_text("rawdict")["blocks"] if b["type"] == 0
                 for l in b["lines"] for s in l["spans"] for c in s["chars"] if c["c"].strip())
    print(f"Glyphs: {len(ink)} in SVG, {in_pdf} non-whitespace in PDF text layer")
    assert len(ink) == in_pdf, (len(ink), in_pdf)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(4,4), alpha=False)
    pix.save(ASSETS / "page.png")
    # Page one must contain only type: the clean substrate below would drop any figure.
    assert not page.get_image_info() and not page.get_drawings(), "page 1 has figures; lifted.png must keep them"
    Image.new("RGB",(16,16),"white").save(ASSETS/"lifted.png")
    return outlines, ink


def fiber_tile():
    # Periodic albedo with raised, twisted cellulose strands and a shadow
    # on one edge. Wrap every stroke so even the extreme closeup can tile.
    n = 768
    noise = np.random.default_rng(810)
    base = noise.normal(0,1.9,(n,n))
    for freq, strength in [(6,2.4),(20,2.1),(64,1.1)]:
        samples = noise.normal(128,24,(freq,freq)).clip(0,255).astype("uint8")
        expanded = Image.fromarray(np.tile(samples,(3,3))).resize((3*n,3*n),Image.Resampling.BICUBIC)
        base += (np.asarray(expanded.crop((n,n,2*n,2*n))).astype(float)-128)*strength/24
    relief = Image.new("L",(n,n),128)
    draw = ImageDraw.Draw(relief)
    for _ in range(8800):
        x,y = rng.randrange(n),rng.randrange(n)
        angle = rng.uniform(-math.pi, math.pi)
        length = rng.uniform(6,73)
        bend = rng.uniform(-.45,.45)
        pts = [(x,y)]
        for k in range(6):
            t = angle+bend*math.sin(k*.65)
            x += length/6*math.cos(t)
            y += length/6*math.sin(t)
            pts.append((x,y))
        for dx in (-n,0,n):
            for dy in (-n,0,n):
                if not (-length < x+dx < n+length and -length < y+dy < n+length):
                    continue
                p = [(a+dx,b+dy) for a,b in pts]
                shade = rng.randrange(98,126)
                draw.line([(a+1,b+1) for a,b in p],fill=shade,width=2)
                draw.line(p,fill=256-shade,width=1)
    relief = np.asarray(relief.filter(ImageFilter.GaussianBlur(.45))).astype(float)-128
    gray = (229+base+relief*.68).clip(0,255)
    grain = np.stack([gray+2,gray+1,gray-2],axis=2).clip(0,255)
    Image.fromarray(grain.astype("uint8")).save(ASSETS/"fibers.jpg",quality=94)
    # A two-tile macro insert also shows the pulp in Blender's Solid view.
    y,x = np.mgrid[-1:1:complex(n*2),-1:1:complex(n*2)]
    fade = np.clip((1-np.maximum(abs(x),abs(y)))*5,0,1)[:,:,None]
    patch = 255 + (np.tile(grain,(2,2,1))-255)*fade
    Image.fromarray(patch.astype("uint8")).save(ASSETS/"macro.jpg",quality=95)


# Camera rows: frame, focus X/Y/Z, distance, tilt (degrees). Paper width = 2.
# Exponential distance interpolation keeps the macro dive moving smoothly.
# Rows 1-186 (fall and settle) do not depend on the page; 224+ are computed by layout().
def camera_rows(geo):
    (title_x, title_y), (abs_x, abs_y), (tx, ty) = geo["title_focus"], geo["abs_focus"], geo["target"]
    td, ad = geo["title_dist"], geo["abs_dist"]
    return [
        [1,0,0,.012,7.4,48],[180,0,0,.012,7.4,48],
        [224,title_x,title_y,.012,td,1.5],[240,title_x,title_y,.012,td,1.5],
        [288,abs_x,abs_y,.012,ad,.5],[306,abs_x,abs_y,.012,ad,.5],
        [330,tx-.0074,ty-.0168,.012,.68,4],[350,tx-.0004,ty-.0028,.012,.26,8],
        [374,tx,ty,.012,.058,14],[396,tx,ty,.012,.012,21],
        [408,tx,ty,.012,.0085,23],[424,tx,ty,.012,.0085,23]]
# Sheet rows: frame, position XYZ, Euler XYZ (degrees), two bend amplitudes.
def landscape_fall():
    # Keep the sheet above the composition until the first falling beat.
    rows = [[f,.95,.4,5.7,18,-8,77,.23,.04] for f in (1, 90)]
    rows.append([99,.80,.43,4.75,16,-8,77,.23,.04])
    grid_x,grid_y = np.meshgrid(np.linspace(-1,1,39),np.linspace(-1,1,49))
    h = 792/612
    base = .85*grid_x**2+.42*np.sin(2.6*grid_y+.75*grid_x)
    twist = grid_x*grid_y+.45*np.sin(3.3*grid_x-1.6*grid_y)
    for f in range(105,181):
        t = (f-105)/75
        phase = 2*math.pi*(1.50*t+.16*t*t)
        decay = (1-t)**1.42
        x = .71*decay*math.cos(phase-.12)
        y = .31*(1-t)**2+.20*decay*math.sin(phase+.53)
        # Wind catches the corners once the leading edge enters the picture.
        # Fade the gust in so the entry joins the first keyed pose smoothly.
        gust = math.sin(math.pi * min(1, t / .94)) ** 1.25
        rx = decay*(14*math.cos(phase+.48)+3*math.sin(phase*2)) + 22*gust*math.sin(phase+.42)
        ry = decay*(23*math.sin(phase-.34)) + 26*gust*math.sin(phase-.34)
        rz = 90+decay*(-11*math.cos(phase)+5*math.sin(phase*1.5)) + 12*gust*math.sin(phase+.2)
        a = .22*decay*math.cos(phase-.72) + .12*gust*math.cos(phase-.72)
        b = .16*decay*math.sin(phase-.96) + .16*gust*math.sin(phase-.96)
        # Height of the lowest bent edge sets clearance. The edge lands first
        # and follows the ground as the residual bend relaxes into the sheet.
        angle_x,angle_y = map(math.radians,(rx,ry))
        bent = a*base+b*twist
        local_z = -math.sin(angle_y)*grid_x+math.cos(angle_y)*(math.sin(angle_x)*h*grid_y+math.cos(angle_x)*bent)
        flight = min(1,(f-105)/63)
        clearance = 2.75*(1-flight)**2*(1+1.55*flight)
        rows.append([f,x,y,.012+clearance-float(local_z.min()),rx,ry,rz,a,b])
    return rows+[[424,0,0,.012,0,0,90,0,0]]

if __name__ == "__main__":
    page = pymupdf.open(PDF)[0]
    assert (round(page.rect.width), round(page.rect.height)) == (PAGE_W, PAGE_H), page.rect
    geo = layout(page)
    print(f"Layout: title {[round(v,1) for v in geo['title_bbox']]}, abstract column {[round(v,1) for v in geo['column']]}, "
          f"heading y {geo['heading_y']:.1f}, target {tuple(round(v,1) for v in geo['target_pt'])}")
    CAMERA = camera_rows(geo)
    outlines, ink = page_assets(geo)
    fiber_tile()
    # Inline-origin image sources keep the review site usable by double-click
    # even in browsers which isolate each file:// texture as a separate origin.
    textures = {}
    for name in ("page.png","lifted.png","fibers.jpg"):
        im = Image.open(ASSETS/name)
        im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
        stream = io.BytesIO()
        im.save(stream,"WEBP",lossless=True,method=3)
        textures[name] = "data:image/webp;base64,"+base64.b64encode(stream.getvalue()).decode("ascii")
    (ASSETS/"textures.js").write_text("window.LOCAL_ART = "+json.dumps(textures)+";",encoding="ascii")
    t = geo["title_bbox"]
    c0, c1 = geo["column"]
    data = dict(camera=CAMERA,sheet=landscape_fall(),cameraTurn=[[1,0],[180,0],[224,90],[424,90]],ink=ink,outlines=outlines,width=612,height=792,
                end=424, fps=24, target=list(geo["target"]),
                # PDF-point landmarks that must be in frame at the title and abstract holds (check_scene.py).
                landmarks={"224":[[t[0],t[1]],[t[2],t[3]]], "288":[[c0,geo["heading_y"]],[c1,geo["heading_y"]]]})
    (ASSETS/"score.js").write_text("window.SHOT = "+json.dumps(data,separators=(",",":"))+";\n",encoding="utf-8")
    # The presentation app reads the same score and textures (HANDOFF §4.7a, "Port into the app").
    app = ROOT.parents[1] / "public" / "paper" / "flight"
    app.mkdir(parents=True, exist_ok=True)
    (app/"score.json").write_text(json.dumps(data,separators=(",",":")),encoding="utf-8")
    for name in ("page.png","lifted.png","fibers.jpg"):
        (app/name).write_bytes((ASSETS/name).read_bytes())
    print(f"Prepared page one and {len(ink)} individually registered letters.")
