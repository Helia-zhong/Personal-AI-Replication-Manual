"""Planar four-bar position analysis. Lengths in mm, angles in radians."""
from math import acos, atan2, cos, hypot, isfinite, pi, sin


def classify(lengths):
    if len(lengths) != 4 or any(not isfinite(v) or v <= 0 for v in lengths):
        raise ValueError("Four finite positive lengths are required")
    ground, crank, coupler, rocker = lengths
    shortest, longest = min(lengths), max(lengths)
    assemblable = longest < sum(lengths) - longest
    grashof = shortest + longest <= sum(lengths) - shortest - longest + 1e-9
    full = assemblable and abs(ground - crank) >= abs(coupler - rocker) - 1e-9 and ground + crank <= coupler + rocker + 1e-9
    if not assemblable:
        kind = "无法构成非退化四杆机构"
    elif not grashof:
        kind = "非 Grashof 双摇杆"
    elif ground == shortest:
        kind = "双曲柄"
    elif coupler == shortest:
        kind = "双摇杆（最短杆为连杆）"
    else:
        kind = "曲柄摇杆"
    return {"assemblable": assemblable, "grashof": grashof, "full_rotation": full, "kind": kind,
            "critical": abs(shortest + longest - (sum(lengths) - shortest - longest)) < 1e-9}


def solve_pose(lengths, angle, branch=-1):
    classify(lengths)
    ground, crank, coupler, rocker = lengths
    bx, by = crank * cos(angle), crank * sin(angle)
    distance = hypot(bx - ground, by)
    # No clipping of an impossible triangle into a fake solution.
    if distance < 1e-10 or distance > coupler + rocker + 1e-9 or distance < abs(coupler - rocker) - 1e-9:
        return None
    cosine = (rocker * rocker + distance * distance - coupler * coupler) / (2 * rocker * distance)
    alpha = acos(max(-1, min(1, cosine)))
    theta4 = atan2(by, bx - ground) + (1 if branch > 0 else -1) * alpha
    cx, cy = ground + rocker * cos(theta4), rocker * sin(theta4)
    theta3 = atan2(cy - by, cx - bx)
    gamma = acos(min(1, abs(cos(theta3 - theta4)))) * 180 / pi
    return {"B": (bx, by), "C": (cx, cy), "P": ((bx + cx) / 2, (by + cy) / 2),
            "theta3": theta3, "theta4": theta4, "gamma": gamma,
            "closure_error": max(abs(hypot(cx - bx, cy - by) - coupler), abs(hypot(cx - ground, cy) - rocker))}
