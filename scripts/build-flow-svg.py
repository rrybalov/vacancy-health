#!/usr/bin/env python3
"""Build the animated "ingest -> normalize -> close the loop" SVGs for the site.

Writes two self-contained, SMIL-animated SVGs (they animate inline or as <img>):
  public/images/nextup-flow-wide.svg  (desktop, 1200 x 660)
  public/images/nextup-flow-tall.svg  (phones, 420 wide)

Run from the repo root:  python3 scripts/build-flow-svg.py
Sample data only: the provider names are made up.
"""
from pathlib import Path

T = 18.0  # seconds per loop

# Brand tokens (src/styles/global.css)
C = dict(
    shell="#FAF8F4", white="#FFFFFF", stone="#ECE8E1", moss="#56635D", body="#34433E", deep="#1F2D29",
    sage50="#EEF6F1", sage100="#D8EBDF", sage300="#A8D1B8", sage500="#6FAF8C", sage700="#2E6A50",
    sky50="#EEF5FC", sky100="#D9E9F8", sky300="#A9CBEF", sky500="#6FA4DB", sky700="#2C5F92",
    apr50="#FDF3EB", apr100="#FBE3D0", apr500="#E8945E", apr700="#9A4E22",
    lil50="#F3F2FB", lil100="#E4E1F6", lil300="#C3BCEB", lil500="#9389D6", lil700="#564A9E",
    open_bg="#E3F1E8", few_bg="#FCF1D9", few_fg="#7A5200", full_bg="#FCEAE5", full_fg="#A8432F",
    unc_bg="#F0EEE9",
)
FONT = "Manrope, system-ui, -apple-system, 'Segoe UI', sans-serif"

# ---------------------------------------------------------------- content
SOURCES = [
    dict(icon="mail", title="Email", note="\u201cWe have 4 beds open today\u201d", tint="sky"),
    dict(icon="chat", title="Text reply", note="\u201c1 left, women only\u201d", tint="sky"),
    dict(icon="doc", title="EHR census report", note="Scheduled email, 7:00 AM", tint="sky"),
    dict(icon="grid", title="Shared spreadsheet", note="Row updated: Open = 0", tint="sky"),
    dict(icon="phone", title="Check-in call", note="NextUp calls when a count is stale", tint="lil"),
]
ROWS = [
    dict(name="Riverside Recovery Center", via="Email \u00b7 9:18 AM", n="4", unit="open", pill="open"),
    dict(name="Northside Behavioral Health", via="Text reply \u00b7 9:21 AM", n="1", unit="open", pill="few"),
    dict(name="Hilltop Treatment Services", via="EHR census report \u00b7 9:24 AM", n="3", unit="open", pill="open"),
    dict(name="Maple Street Recovery", via="Shared sheet \u00b7 9:30 AM", n="0", unit="open", pill="full"),
    dict(name="Valley Crisis Stabilization", via="Check-in call by NextUp \u00b7 9:33 AM", n="2", unit="open", pill="open"),
]
PILLS = dict(
    open=("Open", C["open_bg"], C["sage700"]),
    few=("Few left", C["few_bg"], C["few_fg"]),
    full=("Full", C["full_bg"], C["full_fg"]),
    unc=("Not confirmed", C["unc_bg"], C["moss"]),
)
STEPS = [
    dict(t="Referral sent", s="To Riverside Recovery \u00b7 10:02 AM", auto=False),
    dict(t="Seen by intake", s="Opened 10:06 AM", auto=False),
    dict(t="Accepted", s="Email reply: \u201cYes, bring her at 2\u201d", auto=False),
    dict(t="Arrived", s="Check-in call: \u201cShe\u2019s here\u201d", auto=True),
]

# ---------------------------------------------------------------- timeline (seconds)
SRC_START = [0.8 + i * 1.15 for i in range(5)]
TRAVEL = 0.85
ARRIVE = [s + 0.25 + TRAVEL for s in SRC_START]  # dot reaches the board
PICK = ARRIVE[-1] + 0.6          # row 0 picked, Refer button pulses
SEND = PICK + 0.7                # referral dot leaves
STEP_ON = [SEND + 0.9, SEND + 2.0, SEND + 3.2, SEND + 4.6]
RETURN = STEP_ON[3] + 0.5        # update dot goes back to the board
CLOSED = RETURN + 0.8            # loop closed, bed count drops
RESET = T - 0.7                  # everything eases back


def kt(t):
    return f"{max(0.0, min(1.0, t / T)):.4f}"


def anim(attr, frames, start=None):
    """frames: list of (seconds, value); value at 0 and T is taken from the ends."""
    frames = sorted(frames, key=lambda f: f[0])
    if frames[0][0] > 0:
        frames = [(0, frames[0][1] if start is None else start)] + frames
    if frames[-1][0] < T:
        frames = frames + [(T, frames[0][1])]
    keys = ";".join(kt(t) for t, _ in frames)
    vals = ";".join(str(v) for _, v in frames)
    return (f'<animate attributeName="{attr}" dur="{T}s" repeatCount="indefinite" '
            f'calcMode="linear" keyTimes="{keys}" values="{vals}"/>')


def show_between(on, off=RESET, fade=0.3):
    """Opacity 0 -> 1 at `on`, back to 0 at `off`."""
    return anim("opacity", [(0, 0), (on, 0), (on + fade, 1), (off, 1), (off + 0.4, 0)])


def hide_at(on, off=RESET, fade=0.3):
    return anim("opacity", [(0, 1), (on, 1), (on + fade, 0), (off, 0), (off + 0.4, 1)])


def pulse(t, dur=1.1, peak=1):
    return anim("opacity", [(0, 0), (t, 0), (t + 0.2, peak), (t + dur, 0)])


def motion(path, t0, t1):
    """A dot that rides `path` between t0 and t1 and is hidden otherwise."""
    return (
        f'<circle r="7" fill="{{fill}}" stroke="#fff" stroke-width="2.5" opacity="0">'
        f'{anim("opacity", [(0, 0), (t0 - 0.01, 0), (t0, 1), (t1, 1), (t1 + 0.15, 0)])}'
        f'<animateMotion dur="{T}s" repeatCount="indefinite" calcMode="linear" path="{path}" '
        f'keyPoints="0;0;1;1" keyTimes="0;{kt(t0)};{kt(t1)};1"/></circle>'
    )


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def text(x, y, s, size=14, weight=500, fill=None, anchor="start", extra=""):
    fill = fill or C["deep"]
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}" {extra}>{esc(s)}</text>')


def pill(x, y, key, anchor="end", size=12):
    """Pill whose right edge (anchor end) or left edge sits at x, vertical centre at y."""
    label, bg, fg = PILLS[key]
    w = len(label) * size * 0.58 + 22
    h = size + 13
    x0 = x - w if anchor == "end" else x
    return (f'<rect x="{x0:.1f}" y="{y - h / 2:.1f}" width="{w:.1f}" height="{h}" rx="{h / 2}" fill="{bg}"/>'
            + text(x0 + w / 2, y + size * 0.36, label, size, 600, fg, "middle"))


# ---------------------------------------------------------------- icons (24 x 24, centred at cx, cy)
def icon(kind, cx, cy, color):
    s = f'fill="none" stroke="{color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"'
    g = f'<g transform="translate({cx - 12},{cy - 12})" {s}>'
    if kind == "mail":
        g += '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M4 7.5l8 5.5 8-5.5"/>'
    elif kind == "chat":
        g += '<path d="M4 6.5a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8.5 9.5h7M8.5 12.5h4"/>'
    elif kind == "doc":
        g += '<path d="M6.5 3h8l4 4v12.5a1.5 1.5 0 0 1-1.5 1.5h-10.5a1.5 1.5 0 0 1-1.5-1.5v-15A1 1 0 0 1 6.5 3z"/><path d="M14 3v4.5h4.5M8.5 12h7M8.5 15.5h7"/>'
    elif kind == "grid":
        g += '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15"/>'
    elif kind == "phone":
        g += '<path d="M6.6 3.8l2.3-.3 1.6 4-1.9 1.4a11 11 0 0 0 5.5 5.5l1.4-1.9 4 1.6-.3 2.3a2 2 0 0 1-2 1.8A15.5 15.5 0 0 1 4.8 5.8a2 2 0 0 1 1.8-2z"/>'
    elif kind == "check":
        g += '<path d="M6 12.5l4 4 8-9"/>'
    return g + "</g>"


# ---------------------------------------------------------------- building blocks
def header(x, y, n, title, sub, color, bg, w):
    return (f'<circle cx="{x + 16}" cy="{y + 16}" r="16" fill="{bg}"/>'
            + text(x + 16, y + 21.5, n, 15, 700, color, "middle")
            + text(x + 42, y + 13, title, 17, 700, C["deep"])
            + text(x + 42, y + 33, sub, 13.5, 500, C["moss"]))


def source_card(i, x, y, w, h):
    src = SOURCES[i]
    lil = src["tint"] == "lil"
    tint_bg = C["lil100"] if lil else C["sky100"]
    tint_fg = C["lil700"] if lil else C["sky700"]
    ring = C["lil500"] if lil else C["sky500"]
    t = SRC_START[i]
    out = [f'<g>',
           f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{C["white"]}" filter="url(#{{id}}-sh)"/>',
           f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{C["lil50"] if lil else C["sky50"]}" opacity="0">'
           f'{pulse(t, 1.4)}</rect>',
           f'<rect x="{x + 1}" y="{y + 1}" width="{w - 2}" height="{h - 2}" rx="17" fill="none" stroke="{ring}" stroke-width="2" opacity="0">'
           f'{pulse(t, 1.4)}</rect>',
           f'<circle cx="{x + 32}" cy="{y + h / 2}" r="19" fill="{tint_bg}"/>',
           icon(src["icon"], x + 32, y + h / 2, tint_fg),
           text(x + 62, y + h / 2 - 4, src["title"], 14.5, 700),
           text(x + 62, y + h / 2 + 15, src["note"], 12.5, 500, C["body"])]
    if lil:
        out.append(f'<circle cx="{x + w - 18}" cy="{y + 18}" r="4.5" fill="{C["lil500"]}"/>')
    out.append("</g>")
    return "".join(out)


def board(x, y, w, row_h, gap, title_size=19, name_size=14, num_off=108):
    """The normalized dashboard. Returns (svg, list of row (top, centre-y))."""
    head_h = 82
    rows_top = y + head_h + 14
    n = len(ROWS)
    h = head_h + 14 + n * row_h + (n - 1) * gap + 16
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="{C["white"]}" filter="url(#{{id}}-sh)"/>',
           f'<path d="M{x} {y + 26}a26 26 0 0 1 26-26h{w - 52}a26 26 0 0 1 26 26v{head_h - 26}h-{w}z" fill="{C["sage100"]}"/>',
           text(x + 22, y + 30, "Withdrawal management \u00b7 today \u00b7 Medicaid", 12.5, 600, C["sage700"])]
    # headline: "Checking 5 places..." -> "4 places can take them today."
    out.append(f'<g>{hide_at(ARRIVE[-1] + 0.1)}'
               + text(x + 22, y + 60, "Updating counts\u2026", title_size, 600) + "</g>")
    out.append(f'<g opacity="0">{show_between(ARRIVE[-1] + 0.1, CLOSED)}'
               + text(x + 22, y + 60, "4 places can take them today.", title_size, 600) + "</g>")
    out.append(f'<g opacity="0">{show_between(CLOSED)}'
               + text(x + 22, y + 60, "Placed. 3 beds left at Riverside.", title_size, 600) + "</g>")
    centres = []
    for i, r in enumerate(ROWS):
        ry = rows_top + i * (row_h + gap)
        cy = ry + row_h / 2
        centres.append((ry, cy))
        rx0, rw = x + 12, w - 24
        a = ARRIVE[i]
        out.append(f'<rect x="{rx0}" y="{ry}" width="{rw}" height="{row_h}" rx="14" fill="{C["shell"]}"/>')
        # arrival flash
        flash = C["lil100"] if i == 4 else C["sky100"]
        out.append(f'<rect x="{rx0}" y="{ry}" width="{rw}" height="{row_h}" rx="14" fill="{flash}" opacity="0">{pulse(a, 1.2)}</rect>')
        if i == 0:  # the row we refer to
            out.append(f'<rect x="{rx0}" y="{ry}" width="{rw}" height="{row_h}" rx="14" fill="{C["sage50"]}" stroke="{C["sage500"]}" stroke-width="2" opacity="0">'
                       f'{show_between(PICK, RESET)}</rect>')
        out.append(text(rx0 + 16, cy - 4, r["name"], name_size, 700))
        # sub line: stale -> fresh source
        out.append(f'<g>{hide_at(a)}' + text(rx0 + 16, cy + 15, "Last update: yesterday", 12, 500, C["moss"]) + "</g>")
        via_fill = C["lil700"] if i == 4 else C["moss"]
        out.append(f'<g opacity="0">{show_between(a)}' + text(rx0 + 16, cy + 15, r["via"], 12, 600 if i == 4 else 500, via_fill) + "</g>")
        right = rx0 + rw - 14
        # count + pill: stale -> fresh
        out.append(f'<g>{hide_at(a)}' + pill(right, cy, "unc") + "</g>")
        num_x = right - num_off
        if i == 0:
            out.append(f'<g opacity="0">{anim("opacity", [(0, 0), (a, 0), (a + 0.3, 1), (CLOSED, 1), (CLOSED + 0.25, 0), (RESET, 0)])}'
                       + text(num_x, cy + 7, r["n"], 22, 700, anchor="end") + "</g>")
            out.append(f'<g opacity="0">{show_between(CLOSED + 0.2)}'
                       + text(num_x, cy + 7, "3", 22, 700, C["sage700"], anchor="end") + "</g>")
        else:
            out.append(f'<g opacity="0">{show_between(a)}' + text(num_x, cy + 7, r["n"], 22, 700, anchor="end") + "</g>")
        out.append(f'<g opacity="0">{show_between(a)}' + pill(right, cy, r["pill"]) + "</g>")
    # Refer button on row 0 (appears at PICK)
    ry, cy = centres[0]
    bx = x + w - 12 - 14 - 96
    out.append(f'<g opacity="0">{anim("opacity", [(0, 0), (PICK, 0), (PICK + 0.3, 1), (SEND + 0.6, 1), (SEND + 0.9, 0)])}'
               f'<rect x="{bx}" y="{cy - 15}" width="96" height="30" rx="15" fill="{C["sage700"]}"/>'
               + text(bx + 48, cy + 5, "Refer", 13.5, 700, "#fff", "middle")
               + f'<rect x="{bx - 4}" y="{cy - 19}" width="104" height="38" rx="19" fill="none" stroke="{C["sage500"]}" stroke-width="2">'
               + anim("opacity", [(0, 0), (PICK + 0.3, 0), (PICK + 0.5, 1), (SEND + 0.2, 0)]) + "</rect></g>")
    return "".join(out), centres, h


def tracker(x, y, w, step_gap=78):
    head_h = 70
    h = head_h + 34 + 3 * step_gap + 44 + 20 + 22
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="{C["white"]}" filter="url(#{{id}}-sh)"/>',
           f'<path d="M{x} {y + 26}a26 26 0 0 1 26-26h{w - 52}a26 26 0 0 1 26 26v{head_h - 26}h-{w}z" fill="{C["apr50"]}"/>',
           text(x + 22, y + 29, "Referral \u00b7 J.M., 34", 12.5, 600, C["apr700"]),
           text(x + 22, y + 53, "Riverside Recovery Center", 16.5, 700)]
    sx = x + 38
    top = y + head_h + 34
    anchors = []
    for i, st in enumerate(STEPS):
        cy = top + i * step_gap
        anchors.append(cy)
        on = STEP_ON[i]
        col = C["lil500"] if st["auto"] else C["sage700"]
        if i < 3:  # connector
            out.append(f'<line x1="{sx}" y1="{cy + 15}" x2="{sx}" y2="{cy + step_gap - 15}" stroke="{C["stone"]}" stroke-width="3" stroke-linecap="round"/>')
            out.append(f'<line x1="{sx}" y1="{cy + 15}" x2="{sx}" y2="{cy + step_gap - 15}" stroke="{C["sage500"]}" stroke-width="3" stroke-linecap="round" '
                       f'stroke-dasharray="{step_gap - 30}" stroke-dashoffset="{step_gap - 30}">'
                       f'{anim("stroke-dashoffset", [(0, step_gap - 30), (on + 0.2, step_gap - 30), (STEP_ON[i + 1], 0), (RESET, 0), (RESET + 0.4, step_gap - 30)])}</line>')
        out.append(f'<circle cx="{sx}" cy="{cy}" r="14" fill="{C["white"]}" stroke="{C["stone"]}" stroke-width="2.5"/>')
        out.append(f'<g opacity="0">{show_between(on, fade=0.25)}<circle cx="{sx}" cy="{cy}" r="14" fill="{col}"/>'
                   + icon("check", sx, cy, "#fff").replace('stroke-width="1.9"', 'stroke-width="2.6"') + "</g>")
        out.append(f'<circle cx="{sx}" cy="{cy}" r="14" fill="none" stroke="{col}" stroke-width="2">'
                   f'<animate attributeName="r" dur="{T}s" repeatCount="indefinite" keyTimes="0;{kt(on)};{kt(on + 0.8)};1" values="14;14;26;26"/>'
                   f'{anim("opacity", [(0, 0), (on, 0), (on + 0.05, 0.9), (on + 0.8, 0)])}</circle>')
        # label: grey until on, then dark
        out.append(f'<g>{hide_at(on)}' + text(sx + 28, cy - 3, st["t"], 15, 700, "#A3ACA8")
                   + text(sx + 28, cy + 16, st["s"], 12.5, 500, "#B9BFBC") + "</g>")
        sub_fill = C["lil700"] if st["auto"] else C["body"]
        out.append(f'<g opacity="0">{show_between(on)}' + text(sx + 28, cy - 3, st["t"], 15, 700)
                   + text(sx + 28, cy + 16, st["s"], 12.5, 600 if st["auto"] else 500, sub_fill) + "</g>")
    # Loop closed badge
    by = top + 3 * step_gap + 44
    out.append(f'<g opacity="0">{show_between(CLOSED)}'
               f'<rect x="{x + 16}" y="{by - 20}" width="{w - 32}" height="40" rx="20" fill="{C["sage100"]}"/>'
               + icon("check", x + 40, by, C["sage700"])
               + text(x + 58, by + 5, "Loop closed. Board updated.", 14, 700, C["sage700"]) + "</g>")
    return "".join(out), anchors, h


def strap(x, y, w, items, size=14, stacked=False):
    out = []
    if not stacked:
        out.append(f'<rect x="{x}" y="{y}" width="{w}" height="56" rx="28" fill="{C["deep"]}"/>')
        out.append(text(x + 30, y + 34, "No EHR integrations.", 16, 700, "#fff"))
        cx = x + 232
        for it in items:
            out.append(f'<circle cx="{cx + 9}" cy="{y + 28}" r="10" fill="{C["sage500"]}"/>'
                       f'<g transform="translate({cx + 9 - 7.2},{y + 28 - 7.2}) scale(.6)" fill="none" stroke="{C["deep"]}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5l4 4 8-9"/></g>')
            out.append(text(cx + 26, y + 33, it, size, 600, "#E7ECE9"))
            cx += 26 + len(it) * size * 0.56 + 30
        return "".join(out)
    h = 40 + 34 * len(items) + 14
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="24" fill="{C["deep"]}"/>')
    out.append(text(x + 26, y + 36, "No EHR integrations.", 18, 700, "#fff"))
    for k, it in enumerate(items):
        cy = y + 70 + k * 34
        out.append(f'<circle cx="{x + 36}" cy="{cy}" r="10" fill="{C["sage500"]}"/>'
                   f'<g transform="translate({x + 36 - 7.2},{cy - 7.2}) scale(.6)" fill="none" stroke="{C["deep"]}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5l4 4 8-9"/></g>')
        out.append(text(x + 56, cy + 5, it, 14.5, 600, "#E7ECE9"))
    return "".join(out)


def wire(path, color, t_on):
    """Faint track plus a bright track that draws on as the dot travels."""
    return (f'<path d="{path}" fill="none" stroke="{C["stone"]}" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>'
            f'<path d="{path}" fill="none" stroke="{color}" stroke-width="2.5" stroke-linecap="round" pathLength="100" '
            f'stroke-dasharray="100" stroke-dashoffset="100" opacity="0.55">'
            f'{anim("stroke-dashoffset", [(0, 100), (t_on, 100), (t_on + TRAVEL, 0), (RESET, 0), (RESET + 0.4, 100)])}</path>')


def hcurve(x1, y1, x2, y2):
    mx = (x1 + x2) / 2
    return f"M{x1} {y1}C{mx} {y1} {mx} {y2} {x2} {y2}"


def vcurve(x1, y1, x2, y2):
    my = (y1 + y2) / 2
    return f"M{x1} {y1}C{x1} {my} {x2} {my} {x2} {y2}"


def wrap(vid, w, h, body):
    desc = ("Animation with sample data. Providers send updates the way they already work: email, text replies, "
            "scheduled EHR census reports, a shared spreadsheet, or an automated check-in call. NextUp turns each one "
            "into the same simple open-bed count on one board. A caseworker refers to a place with room, and NextUp "
            "tracks the referral from sent, to seen, to accepted by email reply, to arrival confirmed by a check-in call. "
            "No EHR integrations.")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" '
            f'aria-labelledby="{vid}-t {vid}-d" font-family="{FONT}">'
            f'<title id="{vid}-t">How NextUp turns provider updates into placements, with no integrations</title>'
            f'<desc id="{vid}-d">{desc}</desc>'
            f'<defs><filter id="{vid}-sh" x="-10%" y="-10%" width="120%" height="130%">'
            f'<feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#1F2D29" flood-opacity="0.07"/>'
            f'<feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#141B2D" flood-opacity="0.05"/></filter></defs>'
            f'<rect width="{w}" height="{h}" rx="32" fill="{C["shell"]}"/>'
            + body.replace("{id}", vid) + "</svg>\n")


STRAP_ITEMS = ["No IT projects", "Nothing new for providers to learn", "Every referral followed to the door"]


# ---------------------------------------------------------------- layouts
def wide():
    W, H = 1200, 690
    out = []
    lx, lw = 36, 300
    bx, bw = 410, 400
    tx, tw = 884, 280
    out.append(header(lx, 34, "1", "Take in updates", "However providers already work", C["sky700"], C["sky100"], lw))
    out.append(header(bx, 34, "2", "Normalize", "One simple board everyone trusts", C["sage700"], C["sage100"], bw))
    out.append(header(tx, 34, "3", "Close the loop", "Follow every referral to the door", C["apr700"], C["apr100"], tw))
    board_svg, rows, bh = board(bx, 104, bw, 64, 8)
    trk_svg, steps, th = tracker(tx, 104, tw)
    # sources aligned to board rows
    card_h = 66
    wires, dots = [], []
    out.append(text(lx + 4, rows[0][1] - card_h / 2 - 16, "This morning\u2019s updates (sample)", 12.5, 600, C["moss"]))
    for i in range(5):
        ry, cy = rows[i]
        out.append(source_card(i, lx, cy - card_h / 2, lw, card_h))
        p = hcurve(lx + lw, cy, bx + 12, cy)
        col = C["lil500"] if i == 4 else C["sky500"]
        wires.append(wire(p, col, SRC_START[i] + 0.25))
        dots.append(motion(p, SRC_START[i] + 0.25, ARRIVE[i]).replace("{fill}", col))
    # referral: row 0 -> tracker step 1
    r0 = rows[0][1]
    p_send = hcurve(bx + bw - 12, r0, tx, steps[0])
    wires.append(wire(p_send, C["sage500"], SEND))
    dots.append(motion(p_send, SEND, SEND + TRAVEL).replace("{fill}", C["sage700"]))
    # arrival confirmed -> back to the board (under the cards)
    yb = 104 + max(bh, th) + 26
    p_back = (f"M{tx + 38} {steps[3] + 14}L{tx + 38} {yb - 18}Q{tx + 38} {yb} {tx + 20} {yb}"
              f"L{bx + bw / 2 + 18} {yb}Q{bx + bw / 2} {yb} {bx + bw / 2} {yb - 18}L{bx + bw / 2} {104 + bh}")
    wires.append(f'<path d="{p_back}" fill="none" stroke="{C["lil300"]}" stroke-width="2.5" stroke-linecap="round" pathLength="100" '
                 f'stroke-dasharray="100" stroke-dashoffset="100">'
                 f'{anim("stroke-dashoffset", [(0, 100), (RETURN, 100), (CLOSED, 0), (RESET, 0), (RESET + 0.4, 100)])}</path>')
    dots.append(motion(p_back, RETURN, CLOSED).replace("{fill}", C["lil500"]))
    body = "".join(wires) + "".join(out) + board_svg + trk_svg + "".join(dots)
    sy = yb + 22
    body += strap(36, sy, W - 72, STRAP_ITEMS)
    H = sy + 56 + 30
    return wrap("nf-w", W, H, body)


def tall():
    W = 420
    x, w = 24, W - 48
    out, wires, dots = [], [], []
    y = 30
    out.append(header(x, y, "1", "Take in updates", "However providers already work", C["sky700"], C["sky100"], w))
    y += 62
    card_h, gap = 64, 10
    src_bottom = []
    for i in range(5):
        cy0 = y + i * (card_h + gap)
        out.append(source_card(i, x, cy0, w - 40, card_h))
        src_bottom.append((x + w - 40, cy0 + card_h / 2))
    y += 5 * (card_h + gap) + 34
    out.append(header(x, y, "2", "Normalize", "One simple board everyone trusts", C["sage700"], C["sage100"], w))
    y += 66
    by = y
    board_svg, rows, bh = board(x, by, w, 64, 8, title_size=19, name_size=13, num_off=90)
    # wires: each source feeds one trunk that drops into the top of the board
    trunk = x + w - 16
    for i in range(5):
        sx, sy = src_bottom[i]
        r = 10
        p = f"M{sx} {sy}L{trunk - r} {sy}Q{trunk} {sy} {trunk} {sy + r}L{trunk} {by + 2}"
        col = C["lil500"] if i == 4 else C["sky500"]
        wires.append(wire(p, col, SRC_START[i] + 0.25))
        dots.append(motion(p, SRC_START[i] + 0.25, ARRIVE[i]).replace("{fill}", col))
    y = by + bh + 40
    out.append(header(x, y, "3", "Close the loop", "Follow every referral to the door", C["apr700"], C["apr100"], w))
    y += 66
    ty = y
    trk_svg, steps, th = tracker(x, ty, w, step_gap=74)
    # referral: from row 0 down the left rail to step 1
    r0 = rows[0][1]
    lr = x - 12
    p_send = (f"M{x + 12} {r0}L{lr + 12} {r0}Q{lr} {r0} {lr} {r0 + 12}L{lr} {steps[0] - 12}"
              f"Q{lr} {steps[0]} {lr + 12} {steps[0]}L{x + 24} {steps[0]}")
    wires.append(wire(p_send, C["sage500"], SEND))
    dots.append(motion(p_send, SEND, SEND + TRAVEL).replace("{fill}", C["sage700"]))
    # back to the board: up the right side
    rr = x + w + 4
    p_back = (f"M{x + w} {steps[3]}L{rr - 12} {steps[3]}Q{rr} {steps[3]} {rr} {steps[3] - 12}"
              f"L{rr} {rows[0][1] + 12}Q{rr} {rows[0][1]} {rr - 12} {rows[0][1]}L{x + w - 12} {rows[0][1]}")
    wires.append(f'<path d="{p_back}" fill="none" stroke="{C["lil300"]}" stroke-width="2.5" stroke-linecap="round" pathLength="100" '
                 f'stroke-dasharray="100" stroke-dashoffset="100">'
                 f'{anim("stroke-dashoffset", [(0, 100), (RETURN, 100), (CLOSED, 0), (RESET, 0), (RESET + 0.4, 100)])}</path>')
    dots.append(motion(p_back, RETURN, CLOSED).replace("{fill}", C["lil500"]))
    y = ty + th + 30
    st = strap(x, y, w, STRAP_ITEMS, stacked=True)
    H = y + 40 + 34 * 3 + 14 + 28
    body = "".join(wires) + "".join(out) + board_svg + trk_svg + "".join(dots) + st
    return wrap("nf-t", W, H, body)


if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "public" / "images"
    out.mkdir(parents=True, exist_ok=True)
    (out / "nextup-flow-wide.svg").write_text(wide(), encoding="utf-8")
    (out / "nextup-flow-tall.svg").write_text(tall(), encoding="utf-8")
    print("wrote", out / "nextup-flow-wide.svg", "and", out / "nextup-flow-tall.svg")
