// Water tank filler case: box + lid for a 7 x 9 cm perfboard with a NodeMCU-32S.
// Every size is in millimetres. Change the parameters, then render each part:
//   part = "box";  or  part = "lid";  or  part = "both"; (preview only)
// The STL files next to this file were made by build_stl.py, which mirrors
// these same parameters. If you change sizes here, keep build_stl.py in step
// or just export new STLs from OpenSCAD.

part = "both";

/* [Perfboard] */
board_w      = 70;    // along the columns A..X
board_l      = 90;    // along the rows 1..30
board_t      = 1.6;
hole_inset   = 2.5;   // centre of the corner mounting holes from each edge
standoff_h   = 5;     // room for the solder side
standoff_d   = 5.5;
standoff_pilot = 1.8; // M2 self tapping screws

/* [Box] */
clear        = 6.5;   // gap between board and inner wall (room for lid screw posts)
wall         = 2.2;
floor_t      = 2.4;
inner_h      = 32;    // floor top to rim
corner_r     = 6;
post_d       = 7;     // lid screw posts in the corners
post_pilot   = 2.5;   // M3 self tapping screws

/* [Openings] */
usb_x        = 46.4;  // USB centre, measured on the board from its left (column A) edge
usb_w        = 13;    // fits a micro USB or USB-C plug overmould
usb_h        = 9;
usb_z_above_board = 13.5; // header 8.5 + dev board 1.6 + half the connector
gland_d      = 12.5;  // PG7 cable gland. Use 16 for PG9
gland_y      = [64.0, 26.0]; // on the board from its front (row 30) edge: valve+power, sensor
gland_z_above_board = 14;
vent_n       = 5;

/* [Lid] */
lid_t        = 2.4;
lip_h        = 3;
lip_t        = 1.6;
tol          = 0.3;
lid_hole_d   = 3.4;
deboss       = 0.8;   // depth of the water drop and waves on the lid

$fn = 64;

inner_w = board_w + 2*clear;
inner_l = board_l + 2*clear;
outer_w = inner_w + 2*wall;
outer_l = inner_l + 2*wall;
outer_h = floor_t + inner_h;
bx = wall + clear;              // board origin inside the box
by = wall + clear;
board_top_z = floor_t + standoff_h + board_t;

post_pos = [for (x = [wall + post_d/2, outer_w - wall - post_d/2],
                 y = [wall + post_d/2, outer_l - wall - post_d/2]) [x, y]];
board_holes = [for (x = [hole_inset, board_w - hole_inset],
                    y = [hole_inset, board_l - hole_inset]) [bx + x, by + y]];

module rounded_box(w, l, h, r) {
  hull() for (x = [r, w - r], y = [r, l - r]) translate([x, y, 0]) cylinder(r = r, h = h);
}

module box() {
  difference() {
    union() {
      difference() {
        rounded_box(outer_w, outer_l, outer_h, corner_r);
        translate([wall, wall, floor_t]) rounded_box(inner_w, inner_l, inner_h + 1, max(corner_r - wall, 1));
      }
      for (p = post_pos) translate([p[0], p[1], 0]) cylinder(d = post_d, h = outer_h);
      for (p = board_holes) translate([p[0], p[1], 0]) cylinder(d = standoff_d, h = floor_t + standoff_h);
    }
    // pilot holes
    for (p = post_pos) translate([p[0], p[1], floor_t]) cylinder(d = post_pilot, h = outer_h);
    for (p = board_holes) translate([p[0], p[1], floor_t]) cylinder(d = standoff_pilot, h = standoff_h + 1);
    // USB opening, front wall
    translate([bx + usb_x, -1, board_top_z + usb_z_above_board])
      rotate([-90, 0, 0]) hull() for (dx = [-(usb_w - usb_h)/2, (usb_w - usb_h)/2])
        translate([dx, 0, 0]) cylinder(d = usb_h, h = wall + 2);
    // cable glands, left wall
    for (gy = gland_y) translate([-1, by + gy, board_top_z + gland_z_above_board])
      rotate([0, 90, 0]) cylinder(d = gland_d, h = wall + 2);
    // vent slots, right wall
    for (i = [0 : vent_n - 1]) translate([outer_w - wall - 1, by + 20 + i*11, outer_h - 14])
      cube([wall + 2, 2.4, 9]);
    // wall mount holes in the floor
    for (y = [outer_l/2 - 22, outer_l/2 + 22]) translate([outer_w/2, y, -1]) {
      cylinder(d = 4.5, h = floor_t + 2);
      cylinder(d1 = 9, d2 = 4.5, h = 2.2);
    }
  }
}

module drop2d() {
  hull() { translate([0, -3]) circle(r = 9); translate([0, 13]) circle(r = 0.6); }
}

module wave2d(len = 40, amp = 2.2, period = 13, w = 1.6, n = 60) {
  pts_top = [for (i = [0 : n]) let(x = -len/2 + len*i/n) [x, amp*sin(360*x/period) + w/2]];
  pts_bot = [for (i = [n : -1 : 0]) let(x = -len/2 + len*i/n) [x, amp*sin(360*x/period) - w/2]];
  polygon(concat(pts_top, pts_bot));
}

module lid() {
  difference() {
    union() {
      rounded_box(outer_w, outer_l, lid_t, corner_r);
      // locating lip that drops inside the walls
      translate([0, 0, lid_t]) difference() {
        translate([wall + tol, wall + tol, 0])
          rounded_box(inner_w - 2*tol, inner_l - 2*tol, lip_h, max(corner_r - wall - tol, 1));
        translate([wall + tol + lip_t, wall + tol + lip_t, -1])
          rounded_box(inner_w - 2*tol - 2*lip_t, inner_l - 2*tol - 2*lip_t, lip_h + 2, max(corner_r - wall - tol - lip_t, 1));
        for (p = post_pos) translate([p[0], p[1], -1]) cylinder(d = post_d + 2*tol + 1, h = lip_h + 2);
      }
    }
    for (p = post_pos) translate([p[0], p[1], -1]) {
      cylinder(d = lid_hole_d, h = lid_t + 2);
      cylinder(d1 = 6.6, d2 = lid_hole_d, h = 1.6 + 1);   // countersink on the outer face
    }
    // decoration on the outer face (z = 0 is the outside, the lid prints this face down)
    translate([outer_w/2, outer_l/2 + 12, -1]) mirror([1, 0, 0]) linear_extrude(deboss + 1) drop2d();
    for (k = [0 : 2]) translate([outer_w/2, outer_l/2 - 14 - k*7, -1]) mirror([1, 0, 0]) linear_extrude(deboss + 1) wave2d();
  }
}

if (part == "box") box();
else if (part == "lid") lid();
else { box(); translate([outer_w + 10, 0, 0]) lid(); }
