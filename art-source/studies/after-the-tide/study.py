"""Personal, editable folded-vessel sculptures. Run from the project root."""
from pathlib import Path
import json
import math
import sys
import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/"tools/art"))
from render_kit import raster,font
from build_hellmouth import normals

HERE=Path(__file__).resolve().parent
TEX=ROOT/"assets/rooms/hellmouth/materials/painterly-atlas-v1.png"
TAU=math.tau


def vessel(u,v,phase):
    # A spiral ribbon with a scalloped folded rim, not a closed biological shell.
    angle=u*(TAU*[1.16,1.85,1.40][phase])-.7
    r=.18+[1.55,1.40,1.90][phase]*u
    thickness=.18+[.78,.65,1.15][phase]*(math.sin(math.pi*u)**.45)
    radius=r+(v-.5)*thickness
    h=.10+.20*u+[1.15,1.60,.48][phase]*(math.sin(math.pi*v)**1.4)
    h+=.16*math.sin(6*angle+phase)*math.sin(math.pi*v)*math.sin(math.pi*u)
    h+=.075*math.cos(13*angle)*(v**5)*math.sin(math.pi*u)
    h+=.28*(u**3)*v
    return [radius*math.cos(angle),radius*math.sin(angle),h]


def form(phase,rows):
    cols=14
    pos=np.array([vessel(i/rows,j/cols,phase) for i in range(rows+1) for j in range(cols+1)],dtype=np.float32)
    uv=np.array([[.52+.46*i/rows,.02+.46*j/cols] for i in range(rows+1) for j in range(cols+1)],dtype=np.float32)
    faces=[]
    for i in range(rows):
        for j in range(cols):
            a=i*(cols+1)+j
            faces.extend([[a,a+cols+1,a+1],[a+1,a+cols+1,a+cols+2]])
    faces=np.array(faces,dtype=np.uint32)
    return pos,uv,faces


def write_obj(path,pos,uv,faces):
    with path.open("w",encoding="utf-8",newline="\n") as f:
        f.write("# After the Tide / personal study / XYH metres / open ribbon surface\n")
        for p in pos:f.write("v "+" ".join(f"{x:.7f}" for x in p)+"\n")
        for t in uv:f.write("vt "+" ".join(f"{x:.7f}" for x in t)+"\n")
        for face in faces:f.write("f "+" ".join(f"{i+1}/{i+1}" for i in face)+"\n")


def main():
    tex=np.array(Image.open(TEX).convert("RGBA"),dtype=np.float32)/255
    canvas=Image.new("RGB",(2400,1210),(22,29,33))
    draw=ImageDraw.Draw(canvas)
    draw.text((58,42),"AFTER THE TIDE",font=font(58,True),fill=(225,216,191))
    draw.text((62,116),"Three imagined vessels, returning to an open edge.",font=font(24),fill=(155,176,172))
    reports=[]
    for i,title in enumerate(["I. An open lip","II. A returning wall","III. A low pool"]):
        dense,highuv,highfaces=form(i,288)
        # Selection is from the retained dense sculpture, not a separately invented low form.
        low=dense.reshape(289,15,3)[::3].reshape(-1,3).copy()
        _,uv,faces=form(i,96)
        write_obj(HERE/f"vessel-{i+1}-source.obj",dense,highuv,highfaces)
        write_obj(HERE/f"vessel-{i+1}-production.obj",low,uv,faces)
        tint=[[1.02,.97,.88,1],[.79,.98,1,1],[1.05,.79,.72,1]][i]
        rec={"name":"folded-vessel","module":"personal-study","pos":low,"normal":normals(low,faces),"uv":uv,"faces":faces,"factor":np.array(tint),"texture":tex,"alpha":False}
        im=raster([rec],[4,-6,4.8],[0,0,.45],4.7,size=(780,780))
        canvas.paste(im,(30+790*i,210))
        draw.text((66+790*i,1002),title,font=font(28,True),fill=(225,216,191))
        draw.text((66+790*i,1044),"2,688 triangles / source 8,064",font=font(19),fill=(155,176,172))
        reports.append({"vessel":i+1,"sourceTriangles":len(highfaces),"productionTriangles":len(faces),"fraction":len(faces)/len(highfaces)})
    draw.line((62,1110,2338,1110),fill=(92,111,111),width=2)
    draw.text((62,1140),"PERSONAL STUDY  /  NOT GAME CONTENT  /  EDITABLE PARAMETRIC SOURCE + UV OBJ",font=font(20),fill=(155,176,172))
    canvas.save(HERE/"after-the-tide.png")
    # The open line in plan is the reason for the sculpture. Keep it as editable SVG.
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="760" viewBox="0 0 1800 760">',
         '<rect width="1800" height="760" fill="#161d21"/>',
         '<text x="48" y="68" font-size="36" font-family="Georgia" fill="#e1d8bf">AFTER THE TIDE / RETURNING LINES</text>']
    for phase in range(3):
        for k in range(15):
            points=[]
            for t in range(361):
                x,y,h=vessel(t/360,k/14,phase)
                points.append(f"{300+600*phase+x*104:.2f},{390+y*104:.2f}")
            svg.append(f'<polyline points="{" ".join(points)}" fill="none" stroke="{["#cabc9f","#9fb4ae","#cb9e8e"][phase]}" stroke-opacity="{.30+.45*(k/14):.2f}" stroke-width="2"/>')
        svg.append(f'<text x="{78+600*phase}" y="700" font-size="25" font-family="Georgia" fill="#e1d8bf">{["I. An open lip","II. A returning wall","III. A low pool"][phase]}</text>')
    svg.append('</svg>')
    (HERE/"returning-lines.svg").write_text("\n".join(svg)+"\n",encoding="utf-8")
    (HERE/"measurements.json").write_text(json.dumps(reports,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(reports))


if __name__=="__main__":main()
