"""Finite planar support using exact binary coordinates, without gap tolerances.

Subtract each closed triangle from the queried rectangle. Positive remaining
area is unsupported, however small. Overlapping triangles cannot compensate
for a hole. Fractions preserve the input binary floats exactly; no rounding,
coordinate epsilon, clipped-area tolerance or sampled admission is used.
"""
from fractions import Fraction


def rational(value):
    if isinstance(value, Fraction):
        return value
    if isinstance(value, int):
        return Fraction(value)
    return Fraction(float(value))


def point(value):
    return tuple(rational(v) for v in value[:2])


def area2(poly):
    return sum((a[0] * b[1] - a[1] * b[0]
                for a, b in zip(poly, poly[1:] + poly[:1])), Fraction())


def side(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])


def clip(poly, a, b, inside):
    if not poly:
        return []
    result = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        sp, sq = side(a, b, p), side(a, b, q)
        ip, iq = (sp >= 0, sq >= 0) if inside else (sp <= 0, sq <= 0)
        if ip:
            result.append(p)
        if ip != iq:
            t = sp / (sp - sq)
            result.append(tuple(p[k] + t * (q[k] - p[k]) for k in range(2)))
    clean = []
    for p in result:
        if not clean or p != clean[-1]:
            clean.append(p)
    if len(clean) > 1 and clean[0] == clean[-1]:
        clean.pop()
    return clean if len(clean) >= 3 and area2(clean) != 0 else []


def subtract(poly, triangle):
    triangle = [point(p) for p in triangle]
    orientation = area2(triangle)
    if orientation == 0:
        return [poly]
    if orientation < 0:
        triangle.reverse()
    outside = []
    remaining = poly
    for a, b in zip(triangle, triangle[1:] + triangle[:1]):
        piece = clip(remaining, a, b, False)
        if piece:
            outside.append(piece)
        remaining = clip(remaining, a, b, True)
        if not remaining:
            break
    return outside


def uncovered_area(rect, triangles):
    x0, y0, x1, y1 = map(rational, rect)
    if not (x0 < x1 and y0 < y1):
        raise ValueError('Support requires a positive rectangle')
    remaining = [[(x0, y0), (x1, y0), (x1, y1), (x0, y1)]]
    for triangle in triangles:
        remaining = [piece for poly in remaining for piece in subtract(poly, triangle)]
        if not remaining:
            return Fraction()
    return sum((abs(area2(poly)) / 2 for poly in remaining), Fraction())


def full_support(rect, triangles):
    return uncovered_area(rect, triangles) == 0


def area_record(value):
    return dict(numerator=str(value.numerator), denominator=str(value.denominator),
                squareMetres=float(value), positive=value > 0)
