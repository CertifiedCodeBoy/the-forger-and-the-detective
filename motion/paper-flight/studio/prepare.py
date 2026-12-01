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
PDF = ROOT / "docs" / "scale_embodiment_research_paper.pdf"
ASSETS.mkdir(exist_ok=True, parents=True)
rng = random.Random(251101177)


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


def page_assets():
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
    doc = pymupdf.open(PDF)
    page = doc[0]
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
            radius = math.hypot((x-177)/43, (y-281)/29)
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
    pix = page.get_pixmap(matrix=pymupdf.Matrix(4,4), alpha=False)
    pix.save(ASSETS / "page.png")
    # This first page contains only type. Keep a single clean substrate.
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
CAMERA = [
    [1,-.20,.21,.38,8.5,20],[53,-.20,.21,.38,8.5,20],[94,-.20,.21,.38,8.5,20],
    [112,.06,.11,.27,5.55,31],[144,0,.08,.16,5.35,36],
    [169,0,.08,.045,4.65,26],[186,0,.24,.016,3.95,16],
    [224,0,1.12,.012,2.62,1.5],[240,0,1.12,.012,2.62,1.5],
    [288,-.419,.417,.012,1.16,.5],[306,-.419,.417,.012,1.16,.5],
    [330,-.429,.359,.012,.68,4],[350,-.422,.373,.012,.26,8],
    [374,-.42157,.37582,.012,.058,14],[396,-.42157,.37582,.012,.012,21],
    [408,-.42157,.37582,.012,.0085,23],[424,-.42157,.37582,.012,.0085,23]]
# Sheet rows: frame, position XYZ, Euler XYZ (degrees), two bend amplitudes.
def landscape_fall():
    rows = [[f,1.16,.08,.88,10,-14,80,.20,-.12] for f in (1,55,90)]
    rows.append([99,.97,.47,2.74,18,-8,77,.23,.04])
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
        rx = decay*(14*math.cos(phase+.48)+3*math.sin(phase*2))
        ry = decay*(23*math.sin(phase-.34))
        rz = 90+decay*(-11*math.cos(phase)+5*math.sin(phase*1.5))
        a = .22*decay*math.cos(phase-.72)
        b = .16*decay*math.sin(phase-.96)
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
    outlines, ink = page_assets()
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
    data = dict(camera=CAMERA,sheet=landscape_fall(),cameraTurn=[[1,0],[180,0],[224,90],[424,90]],ink=ink,outlines=outlines,width=612,height=792,
                end=424, fps=24)
    (ASSETS/"score.js").write_text("window.SHOT = "+json.dumps(data,separators=(",",":"))+";\n",encoding="utf-8")
    print(f"Prepared page one and {len(ink)} individually registered letters.")
