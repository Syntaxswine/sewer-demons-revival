"""Paint staggered masonry, grime and chipped paint marks into flat color skins."""
import numpy as np
from PIL import Image

from geom import mesh

SKINS = {
    'brick-skin': ((111, 66, 47), .80, 0, 309),
    'curing-skin': ((103, 90, 72), .79, 0, 321),
}


def painted_masonry(directory):
    """Mortar, stains and edge wear live in the same sRGB image as each block."""
    for role, (base, _, _, seed) in SKINS.items():
        dark = np.array((48,39,31) if role == 'brick-skin' else (52,44,36))
        rows, columns = (11, 7) if role == 'brick-skin' else (7, 5)
        rng = np.random.default_rng(seed)
        v, u = np.meshgrid(np.arange(768) / 768, np.arange(640) / 640, indexing='ij')
        paint_grain = rng.normal(0,1.65,u.shape)
        pigment = np.sin(2*np.pi*(4*u+2*v)+1.3*np.cos(2*np.pi*(2*u-v)))
        pigment += .44*np.sin(2*np.pi*(17*u-11*v)+2*np.cos(2*np.pi*4*u))
        scumble = 1.4*np.sin(2*np.pi*(2*u-3*v)) + .33*np.cos(2*np.pi*(41*u+23*v))

        course = v*rows + .045*np.sin(2*np.pi*3*u) + .024*np.sin(2*np.pi*17*u)
        row = np.floor(course).astype(int)
        seam_z = course - row
        across = u*columns + .5*(row % 2) + .055*np.sin(2*np.pi*7*v + row) + .025*np.cos(2*np.pi*29*v)
        column = np.floor(across).astype(int)
        seam_x = across - column
        random_block = np.sin((row*5+column*13+seed)*34.135) + .47*np.cos((row+column*2)*20.7)
        seam = np.minimum(np.minimum(seam_z, 1-seam_z), np.minimum(seam_x, 1-seam_x))
        inside = np.clip((seam-.019-.006*pigment)*50, 0, 1)
        stone = np.array(base) + (random_block*15 + pigment*8 + scumble*4 + paint_grain)[...,None]
        edge_paint = np.exp(-((seam_z-.043)/.021)**2) * (6+3*pigment)
        edge_paint -= np.exp(-((seam_z-.96)/.025)**2) * (7+3*scumble)
        mineral = np.maximum(0, np.sin(2*np.pi*(5*u + 11*v) + 3*pigment) + .56*scumble - 1.23)
        stone += edge_paint[...,None] + mineral[...,None]*np.array([18,15,8])

        drained = np.maximum(0, np.sin(2*np.pi*(13*u + .23*v) + 1.7*np.sin(2*np.pi*5*u))-.52)
        wet = (1-v)**2 * (.24+.64*drained) + .03*np.maximum(0,scumble)
        stone = stone*(1-wet[...,None]*.44) + np.array((2,8,5))*wet[...,None]
        mortar = dark + (pigment*5+paint_grain)[...,None]
        result = mortar*(1-inside[...,None]) + stone*inside[...,None]
        Image.fromarray(np.uint8(result.clip(0,255))).save(directory/f'{role}.png')


def skin_structure(part, role, query_material=None):
    vertices, normals = np.asarray(part['vertices']), np.asarray(part['normals'])
    x, y, h = vertices.T
    # Project all coplanar faces in shared metre coordinates so the paint joins
    # across a gable or between adjacent wall modules.
    side = np.abs(normals[:,0]) > np.abs(normals[:,1])
    top = np.abs(normals[:,2]) > .7
    uv = np.column_stack([np.where(side,y,x)*.5, np.where(top,y,h)/3.04])
    painted = mesh(part['id'],vertices,part['triangles'],role,uv,normals)
    painted['queryPartId'] = part.get('queryPartId',part['id'])
    if query_material:
        painted['queryMaterial'] = query_material
    return painted
