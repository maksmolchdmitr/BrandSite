"""Rebuild the pavement from local metre coordinates. Run with Shapely 2.0.7.
Centre lines © OpenStreetMap contributors, ODbL. Widths, apron outlines and
kerb radii estimated from the street views linked in src/items/README.md.
The client only needs the baked polygon rings, with no GIS dependency.
"""
from pathlib import Path
import json
from shapely import LineString, Polygon, box, union_all, get_parts, set_precision

base = Polygon([(-122,-20),(-60,-80),(106,-80),(144,-42),(144,40),(57,137),(-60,137),(-122,47)])
# The apron and curved return at the swing share the exact same kerb line
# as the carriageway. Negative z is the street in front of the fire station.
apron = Polygon([(-49,25),(-49,-17),(-48,-21),(-44,-25),(31,-25),
                 (34,-24.4),(36.5,-22.3),(39.1,-18.4),(42.7,-13.5),
                 (44.7,-7.42),(49.87,-5.4),(49.87,25)])
apron = apron.buffer(-1.45).buffer(1.45,12)
# Ways 164630223, 114688956, 137706387, 164630221, 164630224,
# 214700134, 1076995311, 57836962, 1466161931 and 214700128.
lines = [
    (9.5,[(-64,141),(-60.8,115.1),(-59.5,85.8),(-57.8,48.5),(-56.4,18.9),
          (-54.8,-16.7),(-53.9,-20.9),(-52.1,-24.7),(-47.5,-27.9),
          (-41.4,-29.5),(25.3,-29.7),(31,-29.5),(34.2,-28.9),(37.3,-27.3),
          (40,-25),(70.8,17),(74,21.4)]),
    (8.35,[(-52.1,-24.7),(-131,-97)]),
    (10,[(25.3,-29.7),(23,-104)]),
    (10,[(74,21.4),(80.4,112.2)]),
    (10.4,[(70.8,17),(92.7,-23.3),(97.7,-31.6),(102.9,-38.3),(140,-78)]),
    (9,[(74,21.4),(79,26.7),(84.5,32.6),(90.4,36.9),(95.2,39.4),(99.8,40.7),(150,50)]),
    (7,[(95.2,39.4),(98.1,111.4)]),
    (8,[(-57.8,48.5),(-135,50.6)]),
    (5.3,[(-56.4,18.9),(-81,18.7)]),
    (9,[(-60.8,115.1),(20.7,112.9),(100,112)]),
    (5.5,[(64.8,29),(64.8,78),(67,91)]),
]
# Flared parking bays, fire station forecourt and square.
paving = [
    Polygon([(32,-31),(50,-25),(66,1),(64,25),(48,25),(44,0)]),
    Polygon([(-54,-30),(-53.2,-55.1),(-46,-55.1),(-46,-57.2),(-32,-57.2),
             (-32,-54.7),(-16,-54.7),(-16,-30)]),
    Polygon([(64,15),(88,-36),(106.8,-36),(106.8,33),(92,38),(77,24)]),
    box(-56,87.6,64,138), box(-54,82,-49,90), box(55,88,80,99),
    Polygon([(87,-39.4),(101,-39.4),(99,-32),(78,-9),(72,-13)])
]
raw = union_all(paving+[LineString(path).buffer(w/2,8) for w,path in lines])
# Fillet the inside corners of the junctions, then soften the outside corners.
def smooth(p, radius):
    return p.buffer(radius,8).buffer(-radius,8)
raw = smooth(raw,4.2).buffer(-1.6,8).buffer(1.6,8)
# The planted median separates the theatre access from the main street.
median = Polygon([(68,29),(70,31),(73.5,79),(69.1,79)]).buffer(-.7).buffer(.7,8)
raw = raw.difference(apron)
# Round the inside of the turn at the school and at the fire station.
raw = smooth(raw,1.65).difference(apron).difference(median)
# Planted wedge and taper at the station, island for the flags.
flags = Polygon([(-29.5,-47),(-16,-47),(-16,-35.8),(-23.6,-35.8)]).buffer(-1.3).buffer(1.3)
raw = raw.difference(flags)
# The school forecourt, behind the gates, is paved up to the recess.
yard = Polygon([(-88.6,1),(-67,1),(-67,42),(-88.6,42),(-88.6,26.6),(-102.45,26.6),(-102.45,13.3),(-88.6,13.3)])
def clean(p):
    return set_precision(p.simplify(.035),.001)
roads = clean(raw.intersection(base.buffer(-.012)))
assert roads.geom_type == "Polygon" and roads.is_valid
# Test the whole length, including short segments between surveyed points.
for width, points in lines:
    assert roads.covers(LineString(points).intersection(base.buffer(-.05))), points
# Single continuous kerb around islands. Leave the station entrances, square,
# crossings and the school drive clear and stop exactly at the cut faces.
cuts = union_all([box(-54,-59,-15,-53),box(-16,-42,-12,-34),box(-84,14,-78,23),box(-54,84,66,141),
                  box(-43,-36,-38,-24),box(18,-36,23,-24),box(47,24,66,27),
                  box(-64,15,-58,22),box(103,-40,108,36)])
edge = roads.boundary.intersection(base.buffer(-.42)).difference(cuts)
kerb = clean(edge.buffer(.097,4,cap_style='flat'))
# The gutter is a separate inset band with a darker, smoother surface.
gutter = clean(edge.buffer(.44,4,cap_style='flat').intersection(roads))
def rings(poly):
    return [[[round(x,3),round(z,3)] for x,z in list(r.coords)[:-1]]
            for r in [poly.exterior,*poly.interiors]]
def encode(geometry):
    return [rings(g) for g in get_parts(geometry) if g.area>.012]
out = Path(__file__).resolve().parents[1]/'src/items/semenovStreets.json'
# Fill the verge to the real back of the kerb, including the curved end.
# Join the corner lawn to the verge in one slab. The footpath used to
# remain visible as a red seam between the two slightly raised pieces.
corner = Polygon([(-52,-21.5),(-47.5,-21.5),(-45.2,-20.4),(-44.1,-18.7),(-44.1,14.4),(-43.5,17.3),
                  (-41.7,20.1),(-39,21.9),(-33,23.5),(-29,24.8),(-29,26),(-52,26)])
verge = clean(box(-56,-27,-37,81).difference(apron.buffer(-.1)).union(corner).difference(roads))
data = dict(verge=encode(verge),yard=encode(yard.difference(raw)),apron=rings(clean(apron))[0], roads=encode(roads), kerb=encode(kerb), gutter=encode(gutter))
out.write_text(json.dumps(data,separators=(',',':'))+'\n')
print(out, roads.area, len(roads.interiors), kerb.area)
