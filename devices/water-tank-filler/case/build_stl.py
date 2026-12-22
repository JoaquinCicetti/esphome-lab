"""Builds case-box.stl and case-lid.stl with manifold3d, mirroring case.scad.

    pip install manifold3d numpy trimesh
    python build_stl.py

Keep the parameters below in step with case.scad.
"""
import math
from pathlib import Path
import numpy as np
import trimesh
from manifold3d import Manifold, CrossSection, JoinType

# Perfboard
board_w, board_l, board_t = 70, 50, 1.6
hole_inset, standoff_h, standoff_d, standoff_pilot = 2.5, 5, 5.5, 1.8
# Box
clear, wall, floor_t, inner_h, corner_r = 6.5, 2.2, 2.4, 32, 6
post_d, post_pilot = 7, 2.5
# Openings
usb_y, usb_w, usb_h, usb_z_above_board = 16.1, 13, 9, 13.5
gland_d, gland_x, gland_z_above_board = 12.5, [16.0, 51.5], 14
vent_n, vent_pitch = 4, 11
# Lid
lid_t, lip_h, lip_t, tol, lid_hole_d, deboss, deco_scale = 2.4, 3, 1.6, 0.3, 3.4, 0.8, 0.8
SEG = 64

inner_w, inner_l = board_w + 2*clear, board_l + 2*clear
outer_w, outer_l = inner_w + 2*wall, inner_l + 2*wall
outer_h = floor_t + inner_h
bx = by = wall + clear
board_top_z = floor_t + standoff_h + board_t
post_pos = [(x, y) for x in (wall + post_d/2, outer_w - wall - post_d/2)
                   for y in (wall + post_d/2, outer_l - wall - post_d/2)]
board_holes = [(bx + x, by + y) for x in (hole_inset, board_w - hole_inset)
                                for y in (hole_inset, board_l - hole_inset)]

def cyl(h, d, d2=None, at=(0, 0, 0)):
    r1 = d/2; r2 = (d2 if d2 is not None else d)/2
    return Manifold.cylinder(h, r1, r2, SEG).translate(at)

def rounded_box(w, l, h, r, at=(0, 0, 0)):
    cs = CrossSection.square((w - 2*r, l - 2*r)).translate((r, r)).offset(r, JoinType.Round, 2, SEG)
    return cs.extrude(h).translate(at)

def union(items):
    out = items[0]
    for m in items[1:]:
        out = out + m
    return out

def box():
    shell = rounded_box(outer_w, outer_l, outer_h, corner_r) - rounded_box(
        inner_w, inner_l, inner_h + 1, max(corner_r - wall, 1), (wall, wall, floor_t))
    solids = [shell] + [cyl(outer_h, post_d, at=(x, y, 0)) for x, y in post_pos] \
                     + [cyl(floor_t + standoff_h, standoff_d, at=(x, y, 0)) for x, y in board_holes]
    m = union(solids)
    cuts = [cyl(outer_h, post_pilot, at=(x, y, floor_t)) for x, y in post_pos]
    cuts += [cyl(standoff_h + 1, standoff_pilot, at=(x, y, floor_t)) for x, y in board_holes]
    # USB slot on the left wall (x = 0)
    usb_ends = [cyl(wall + 2, usb_h, at=(0, dy, 0)) for dy in (-(usb_w - usb_h)/2, (usb_w - usb_h)/2)]
    cuts.append(Manifold.batch_hull(usb_ends).rotate((0, 90, 0)).translate((-1, by + usb_y, board_top_z + usb_z_above_board)))
    # cable glands on the back wall (y = outer_l)
    for gx in gland_x:
        cuts.append(cyl(wall + 2, gland_d).rotate((90, 0, 0)).translate((bx + gx, outer_l + 1, board_top_z + gland_z_above_board)))
    # vents on the right wall
    for i in range(vent_n):
        cuts.append(Manifold.cube((wall + 2, 2.4, 9)).translate(
            (outer_w - wall - 1, outer_l/2 + (i - (vent_n - 1)/2)*vent_pitch - 1.2, outer_h - 14)))
    # wall mount holes with countersink from below
    for x in (outer_w/2 - 22, outer_w/2 + 22):
        cuts.append(cyl(floor_t + 2, 4.5, at=(x, outer_l/2, -1)))
        cuts.append(cyl(2.2, 9, 4.5, at=(x, outer_l/2, -1)))
    return m - union(cuts)

def drop2d():
    pts = []
    for i in range(SEG):
        a = 2*math.pi*i/SEG
        pts.append((9*math.cos(a), -3 + 9*math.sin(a)))
    pts.append((0, 13))
    return CrossSection.hull_points(pts)

def wave2d(length=40, amp=2.2, period=13, w=1.6, n=60):
    top = [(-length/2 + length*i/n, amp*math.sin(2*math.pi*(-length/2 + length*i/n)/period) + w/2) for i in range(n + 1)]
    bot = [(-length/2 + length*i/n, amp*math.sin(2*math.pi*(-length/2 + length*i/n)/period) - w/2) for i in range(n, -1, -1)]
    # Counter-clockwise, or CrossSection treats the outline as a hole and drops it.
    return CrossSection([(top + bot)[::-1]])

def lid():
    plate = rounded_box(outer_w, outer_l, lid_t, corner_r)
    lip = rounded_box(inner_w - 2*tol, inner_l - 2*tol, lip_h, max(corner_r - wall - tol, 1), (wall + tol, wall + tol, lid_t)) \
        - rounded_box(inner_w - 2*tol - 2*lip_t, inner_l - 2*tol - 2*lip_t, lip_h + 2,
                      max(corner_r - wall - tol - lip_t, 1), (wall + tol + lip_t, wall + tol + lip_t, lid_t - 1))
    lip = lip - union([cyl(lip_h + 2, post_d + 2*tol + 1, at=(x, y, lid_t - 1)) for x, y in post_pos])
    m = plate + lip
    cuts = []
    for x, y in post_pos:
        cuts.append(cyl(lid_t + 2, lid_hole_d, at=(x, y, -1)))
        cuts.append(cyl(2.6, 6.6, lid_hole_d, at=(x, y, -1)))
    for shape in [drop2d().translate((0, 12))] + [wave2d().translate((0, -14 - k*7)) for k in range(3)]:
        cuts.append(shape.scale((deco_scale, deco_scale)).mirror((1, 0)).extrude(deboss + 1).translate((outer_w/2, outer_l/2, -1)))
    return m - union(cuts)

def save(m, path):
    mesh = m.to_mesh()
    tm = trimesh.Trimesh(vertices=np.asarray(mesh.vert_properties)[:, :3], faces=np.asarray(mesh.tri_verts))
    tm.export(path)
    print(f"{path.name}: {tm.bounds[1] - tm.bounds[0]} mm, watertight={tm.is_watertight}, {len(tm.faces)} faces")

if __name__ == "__main__":
    here = Path(__file__).parent
    save(box(), here / "case-box.stl")
    save(lid(), here / "case-lid.stl")
