"""Irish Grid (TM65) easting/northing -> WGS84 lat/lng (OSI parameters, Helmert position-vector)."""
import math
a, b = 6377340.189, 6356034.447          # Airy modified
F0, lat0, lon0, E0, N0 = 1.000035, math.radians(53.5), math.radians(-8), 200000, 250000
e2 = 1 - (b*b)/(a*a); n = (a-b)/(a+b)

def M(phi):
    return b*F0*((1+n+5/4*n**2+5/4*n**3)*(phi-lat0) - (3*n+3*n**2+21/8*n**3)*math.sin(phi-lat0)*math.cos(phi+lat0)
                 + (15/8*n**2+15/8*n**3)*math.sin(2*(phi-lat0))*math.cos(2*(phi+lat0)) - 35/24*n**3*math.sin(3*(phi-lat0))*math.cos(3*(phi+lat0)))

def grid_to_ll(E, N):
    phi = lat0 + (N-N0)/(a*F0)
    while abs(N-N0-M(phi)) >= 1e-5: phi += (N-N0-M(phi))/(a*F0)
    s = math.sin(phi); nu = a*F0/math.sqrt(1-e2*s*s); rho = a*F0*(1-e2)/(1-e2*s*s)**1.5; eta2 = nu/rho-1
    t = math.tan(phi); sec = 1/math.cos(phi); dE = E-E0
    VII = t/(2*rho*nu); VIII = t/(24*rho*nu**3)*(5+3*t*t+eta2-9*t*t*eta2); IX = t/(720*rho*nu**5)*(61+90*t*t+45*t**4)
    X = sec/nu; XI = sec/(6*nu**3)*(nu/rho+2*t*t); XII = sec/(120*nu**5)*(5+28*t*t+24*t**4); XIIA = sec/(5040*nu**7)*(61+662*t*t+1320*t**4+720*t**6)
    lat = phi - VII*dE**2 + VIII*dE**4 - IX*dE**6
    lon = lon0 + X*dE - XI*dE**3 + XII*dE**5 - XIIA*dE**7
    return lat, lon

def helmert(lat, lon):
    # to cartesian on Airy modified
    s = math.sin(lat); nu = a/math.sqrt(1-e2*s*s)
    x = nu*math.cos(lat)*math.cos(lon); y = nu*math.cos(lat)*math.sin(lon); z = nu*(1-e2)*s
    tx, ty, tz = 482.5, -130.6, 564.6
    rx, ry, rz = [math.radians(v/3600) for v in (-1.042, -0.214, -0.631)]
    sc = 8.15e-6
    # position vector convention
    x2 = tx + (1+sc)*(x - rz*y + ry*z); y2 = ty + (1+sc)*(rz*x + y - rx*z); z2 = tz + (1+sc)*(-ry*x + rx*y + z)
    A, B = 6378137.0, 6356752.314245; E2 = 1-(B*B)/(A*A)
    p = math.hypot(x2, y2); lat2 = math.atan2(z2, p*(1-E2))
    for _ in range(10):
        nu2 = A/math.sqrt(1-E2*math.sin(lat2)**2); lat2 = math.atan2(z2 + E2*nu2*math.sin(lat2), p)
    return math.degrees(lat2), math.degrees(math.atan2(y2, x2))

def ig(E, N):
    return helmert(*grid_to_ll(E, N))

if __name__ == "__main__":
    pts = {"Fusiliers' Arch (ref 53.33965,-6.26052)": (315915, 233542), "O'Donovan Rossa memorial": (315936, 233524),
           "Superintendent's lodge": (315826, 233327), "Bandstand": (315975, 233311), "Park ref": (316011, 233377)}
    for k, (E, N) in pts.items():
        la, lo = ig(E, N); print(f"{k:42s} {la:.6f}, {lo:.6f}")
