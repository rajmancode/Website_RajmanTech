"""Write demo-site.js: the made-up sample site that the SurveyMap demo opens with.

The site is laid out in St Stephen's Green, Dublin, a public park. Positions are worked out from the
park's own surveyed corners (National Inventory of Architectural Heritage grid references), so pins
sit on the real paths, gates and buildings. The equipment, IPs and links are all made up.

Run:  python3 surveymap-web/make_demo_site.py   (writes surveymap-web/demo-site.js)
"""
import json, math, os
from irishgrid import ig

# Park frame from surveyed points (Irish Grid): SW = superintendent's lodge, NW = Fusiliers' Arch,
# SE = south-east gateway. u runs along the south side (SW -> SE), v up the west side (SW -> NW), in metres.
SW, NW, SE = (315826, 233327), (315915, 233542), (316125, 233190)
def unit(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); return dx / L, dy / L
U, V = unit(SW, SE), unit(SW, NW)

def at(u, v):
    E = SW[0] + u * U[0] + v * V[0]; N = SW[1] + u * U[1] + v * V[1]
    la, lo = ig(E, N)
    return round(la, 6), round(lo, 6)

# Compass bearing of a direction in the park frame (grid bearing + grid convergence at this longitude).
CONV = 1.3956
def bearing(du, dv):
    gx = du * U[0] + dv * V[0]; gy = du * U[1] + dv * V[1]
    return round((math.degrees(math.atan2(gx, gy)) + CONV) % 360)

def pin(pid, name, u, v, note, devices):
    la, lo = at(u, v)
    return {"id": pid, "lat": la, "lng": lo, "name": name, "note": note, "devices": devices, "photos": [], "files": []}

def dev(t, ip="", note="", status=None, fov=None):
    d = {"type": t, "ip": ip, "note": note, "added": ""}
    if status: d["status"] = status
    if fov: d["fov"] = fov
    return d

def box(cu, cv, hu, hv):
    return [list(at(cu + a * hu, cv + b * hv)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

def octagon(cu, cv, r):
    return [list(at(cu + r * math.cos(math.radians(22.5 + 45 * i)), cv + r * math.sin(math.radians(22.5 + 45 * i)))) for i in range(8)]

pins = [
    pin("office", "Park office", 3, 4, "Comms cabinet in the back room",
        [dev("Router / firewall", "10.20.0.1", "Internet in"), dev("Network switch", "10.20.0.2", "16-port PoE"),
         dev("Recorder / NVR", "10.20.0.10", "8 cameras, 30 days"), dev("Comms cabinet / rack", "", "12U wall cabinet")]),
    pin("maingate", "Main gate", 14, 216, "North-west entrance",
        [dev("CCTV camera", "10.20.0.21", "Entrance, looking into the park", fov={"dir": bearing(1, -1.3), "ang": 80, "rng": 40}),
         dev("Ruijie V310", "10.20.0.43", "Link back to the office"),
         dev("CCTV camera", "", "Old analogue camera", status="remove")]),
    pin("bandstand", "Bandstand pole", 133, 62, "Pole beside the bandstand",
        [dev("PTZ camera", "10.20.0.22", "Covers the south lawns", fov={"dir": 0, "ang": 360, "rng": 50}),
         dev("Wi-Fi access point", "10.20.0.31", "Public Wi-Fi"), dev("Ubiquiti M5", "10.20.0.41", "Hub for the east side")]),
    pin("lake", "Lakeside shelter", 214, 200, "Pavilion on the north side of the lake",
        [dev("CCTV camera", "10.20.0.23", "Over the lake", fov={"dir": bearing(-0.6, -1), "ang": 90, "rng": 45}),
         dev("Ubiquiti M5", "10.20.0.42", "Link to the bandstand")]),
    pin("negate", "North-east gate", 314, 220, "",
        [dev("CCTV camera", "10.20.0.24", "Gate and path", fov={"dir": bearing(-1, -0.7), "ang": 75, "rng": 40}),
         dev("Gate controller", "", "Opening times")]),
    pin("segate", "South-east gate", 312, 14, "",
        [dev("CCTV camera", "10.20.0.25", "Gate and path", fov={"dir": bearing(-1, 0.8), "ang": 75, "rng": 40}),
         dev("Ubiquiti M5", "10.20.0.44", "Link to the bandstand"), dev("Gate controller", "", "")]),
    pin("lawn", "Central lawn pole", 186, 112, "Proposed new pole",
        [dev("CCTV camera", "10.20.0.26", "", status="proposed", fov={"dir": bearing(-1, 0.4), "ang": 100, "rng": 45}),
         dev("Wi-Fi access point", "10.20.0.32", "", status="proposed"), dev("Mast / pole", "", "6 m pole", status="proposed")]),
]

links = [
    {"id": "l1", "from": "office", "to": "bandstand", "type": "Fibre", "note": "In the path ducting"},
    {"id": "l2", "from": "bandstand", "to": "lake", "type": "Wireless – Ubiquiti M5", "note": ""},
    {"id": "l3", "from": "bandstand", "to": "segate", "type": "Wireless – Ubiquiti M5", "note": ""},
    {"id": "l4", "from": "lake", "to": "negate", "type": "Ethernet cable", "note": "Along the north path"},
    {"id": "l5", "from": "office", "to": "maingate", "type": "Wireless – Ruijie V310", "note": ""},
    {"id": "l6", "from": "bandstand", "to": "lawn", "type": "Wireless – other", "note": "", "status": "proposed"},
]

# Zone names sit at the zone's centre and pin dots carry no names at park zoom: keep zone centres clear of pins.
zones = [
    {"id": "z2", "name": "Maintenance yard", "type": "Compound / yard", "note": "Staff vehicles only", "pts": box(30, 45, 13, 9)},
    {"id": "z3", "name": "Bandstand", "type": "Building", "note": "Events and summer concerts", "pts": octagon(142, 42, 7)},
]

cu, cv = 160, 112
vlat, vlng = at(cu, cv)
NAME = "Demo park (sample site)"
site = {
    "id": "demopark0001", "modified": 0, "pins": pins, "links": links, "zones": zones, "floors": [], "floor": "",
    "contacts": [{"id": "c1", "name": "Park supervisor", "role": "Site contact (sample)", "phone": "", "email": ""}],
    "anotes": [{"id": "n1", "cat": "General", "text": "A made-up layout for the SurveyMap demo. None of this equipment is real."},
               {"id": "n2", "cat": "Networking", "text": "Comms cabinet in the park office. Fibre runs in the path ducting to the bandstand."}],
    "notes": "Try it: drag pins, add devices, draw links (Shift+click a pin), mark zones, or create a report from the Data tab. Nothing is saved.",
    "fileCat": {}, "files": [], "view": {"lat": vlat, "lng": vlng, "z": 17},
}
state = {"current": NAME, "deleted": {}, "sites": {NAME: site}}

here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, "demo-site.js"), "w", encoding="utf-8") as f:
    f.write("/* Made-up sample site for the SurveyMap demo. Generated by make_demo_site.py: edit that, not this. */\n")
    f.write("window.SM_DEMO_STATE = " + json.dumps(state, ensure_ascii=False, indent=1) + ";\n")
for p in pins: print(f"{p['name']:20s} {p['lat']}, {p['lng']}")
print("view", vlat, vlng)
