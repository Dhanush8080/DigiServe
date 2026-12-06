# -*- coding: utf-8 -*-
"""
SAANS - Smart Air Alert & Notification System
================================================
AI-powered PM2.5/PM10 air quality forecasting, public health alerts, and
industrial emission recommendations for Indian cities.

Built for: PS-1A - Air Quality Forecasting & Public Health Alert
Aligned SDGs: 3 (Good Health), 6 (Clean Water), 7 (Clean Energy),
              11 (Sustainable Cities - CORE), 12 (Responsible Consumption),
              13 (Climate Action), 15 (Life on Land)

IMPORTANT - READ BEFORE A DEMO / SUBMISSION:
This app generates SIMULATED forecast + weather data (seeded per city+day,
so it is stable across refreshes) because it has no live connection to
CPCB/IMD sensor networks. This is clearly labeled in the UI everywhere:
the terms page, the demo watermark banner, the header pill, and the
footer. Before presenting to judges, say explicitly that the numbers are
simulated for demonstration, not live readings. If you get access to a
real CPCB/IMD/OpenAQ API key, swap out `generate_forecast()` for a real
HTTP call and keep everything else (AQI math, alerts, AI agent) as-is.

Run:
    pip install flask
    python app.py
Then open http://127.0.0.1:5000 in a browser.
"""

from flask import Flask, request, redirect, url_for, session, jsonify, render_template_string
import random
import math
import hashlib
import datetime

app = Flask(__name__)
app.secret_key = "saans-hackathon-demo-secret-key"  # fine for a local demo; change for real deployment

# ----------------------------------------------------------------------------
# 1. REFERENCE DATA - CPCB National AQI breakpoints
# ----------------------------------------------------------------------------
# Source: CPCB National Air Quality Index framework (24-hr average, ug/m3).
# These are the widely published standard breakpoints. Double-check against
# the latest official CPCB notification before using this for anything beyond
# a hackathon demo.
#
# Each tuple: (conc_low, conc_high, aqi_low, aqi_high)
PM25_BREAKPOINTS = [
    (0, 30, 0, 50),
    (31, 60, 51, 100),
    (61, 90, 101, 200),
    (91, 120, 201, 300),
    (121, 250, 301, 400),
    (251, 380, 401, 500),
]

PM10_BREAKPOINTS = [
    (0, 50, 0, 50),
    (51, 100, 51, 100),
    (101, 250, 101, 200),
    (251, 350, 201, 300),
    (351, 430, 301, 400),
    (431, 510, 401, 500),
]

# (max_aqi_in_category, label, color, short_health_advisory)
AQI_CATEGORIES = [
    (50, "Good", "#2e7d32", "Minimal health impact. Safe for all outdoor activity."),
    (100, "Satisfactory", "#8bc34a", "Minor breathing discomfort possible for unusually sensitive people."),
    (200, "Moderate", "#fbc02d", "Breathing discomfort for people with lung disease, children, and older adults."),
    (300, "Poor", "#f57c00", "Breathing discomfort to most people on prolonged exposure."),
    (400, "Very Poor", "#d32f2f", "Respiratory illness risk on prolonged exposure. Limit outdoor activity."),
    (500, "Severe", "#6a1b1a", "Affects healthy people; serious risk for people with existing disease."),
]

CPCB_PM25_24H_STANDARD = 60  # ug/m3, used as the reference line on the chart

# ----------------------------------------------------------------------------
# 2. CITIES - baseline pollution profile (rough, illustrative only)
# ----------------------------------------------------------------------------
CITIES = {
    "Delhi-NCR":  {"pm25_base": 145, "pm10_ratio": 1.8, "industrial_zone": True,  "zone_name": "Wazirpur / Mundka Industrial Belt"},
    "Mumbai":     {"pm25_base": 78,  "pm10_ratio": 1.7, "industrial_zone": True,  "zone_name": "Mahape-Taloja Industrial Corridor"},
    "Bengaluru":  {"pm25_base": 52,  "pm10_ratio": 1.6, "industrial_zone": False, "zone_name": "Peenya Industrial Estate"},
    "Chennai":    {"pm25_base": 58,  "pm10_ratio": 1.6, "industrial_zone": True,  "zone_name": "Manali-Ennore Industrial Belt"},
    "Kolkata":    {"pm25_base": 118, "pm10_ratio": 1.75,"industrial_zone": True,  "zone_name": "Howrah Industrial Belt"},
    "Hyderabad":  {"pm25_base": 64,  "pm10_ratio": 1.65,"industrial_zone": True,  "zone_name": "Patancheru-Bollaram Industrial Area"},
    "Pune":       {"pm25_base": 60,  "pm10_ratio": 1.6, "industrial_zone": False, "zone_name": "Pimpri-Chinchwad Industrial Belt"},
    "Ahmedabad":  {"pm25_base": 112, "pm10_ratio": 1.7, "industrial_zone": True,  "zone_name": "Naroda-Odhav Industrial Estate"},
}

WIND_DIRECTIONS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                    "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]


# ----------------------------------------------------------------------------
# 3. AQI MATH
# ----------------------------------------------------------------------------
def sub_index(conc, breakpoints):
    """Linear interpolation of a pollutant's sub-index, per CPCB formula."""
    conc = max(0, conc)
    for c_lo, c_hi, a_lo, a_hi in breakpoints:
        if c_lo <= conc <= c_hi:
            return a_lo + (a_hi - a_lo) * (conc - c_lo) / (c_hi - c_lo)
    # above table range -> extrapolate off the last band
    c_lo, c_hi, a_lo, a_hi = breakpoints[-1]
    if conc > c_hi:
        return a_hi + (conc - c_hi) * (a_hi - a_lo) / (c_hi - c_lo)
    return 0


def overall_aqi(pm25, pm10):
    """Combined AQI = worst (max) sub-index across pollutants, per CPCB method."""
    return round(max(sub_index(pm25, PM25_BREAKPOINTS), sub_index(pm10, PM10_BREAKPOINTS)))


def classify(aqi):
    for max_aqi, label, color, advisory in AQI_CATEGORIES:
        if aqi <= max_aqi:
            return {"label": label, "color": color, "advisory": advisory}
    return {"label": "Severe", "color": "#6a1b1a", "advisory": AQI_CATEGORIES[-1][3]}


# ----------------------------------------------------------------------------
# 4. FORECAST + WEATHER SIMULATION
#    Pipeline (per PS-1A): Air Quality + Weather data -> AI/ML model ->
#    24-hr prediction -> risk assessment -> alerts / industrial recs
# ----------------------------------------------------------------------------
def diurnal_factor(hour):
    """Two traffic-linked peaks (morning ~8am, evening ~8pm), trough at night."""
    morning = math.exp(-((hour - 8) ** 2) / 8)
    evening = math.exp(-((hour - 20) ** 2) / 10)
    return 0.55 + 0.55 * morning + 0.65 * evening


def pbl_depth(hour):
    """
    Planetary Boundary Layer depth (metres) - smooth diurnal bell centred at
    13:00. Peaks ~1300m midday, collapses to ~180m at night, which is the
    physical mechanism that traps surface emissions after dusk.
    """
    angle = (hour - 13) * 15
    val = 740 + 560 * math.cos(math.radians(angle))
    return max(160, round(val))


def wind_speed_for(hour, rng):
    """Wind tends to be stronger midday, calmer (stagnant) at night."""
    base = 1.3 + 2.0 * max(0, math.cos(math.radians((hour - 13) * 15)))
    return round(max(0.3, base + rng.uniform(-0.3, 0.3)), 1)


def temperature_for(hour, rng):
    base = 24 + 7 * math.cos(math.radians((hour - 14) * 15))
    return round(base + rng.uniform(-0.5, 0.5), 1)


def humidity_for(temp, rng):
    val = 85 - (temp - 20) * 2.2 + rng.uniform(-3, 3)
    return int(max(30, min(95, val)))


def generate_forecast(city):
    """
    Deterministic-per-day synthetic forecast + weather. Seeded by city +
    today's date so the numbers stay stable across page refreshes on the
    same day, then change tomorrow - mimics a real forecast without needing
    a live feed. Each hour also carries a simulated uncertainty band
    (pm25_low/pm25_high) that widens further into the forecast horizon.
    """
    profile = CITIES.get(city, CITIES["Delhi-NCR"])
    today_str = datetime.date.today().isoformat()
    seed = int(hashlib.md5(f"{city}-{today_str}".encode()).hexdigest(), 16) % (2**32)
    rng = random.Random(seed)

    hours = []
    for h in range(24):
        noise = rng.uniform(-0.12, 0.12)
        pm25 = max(5, profile["pm25_base"] * diurnal_factor(h) * (1 + noise))
        pm10 = max(8, pm25 * profile["pm10_ratio"] * (1 + rng.uniform(-0.05, 0.05)))
        aqi = overall_aqi(pm25, pm10)
        cat = classify(aqi)

        band = 0.10 + 0.006 * h  # uncertainty widens across the horizon
        pm25_low = round(max(0, pm25 * (1 - band)), 1)
        pm25_high = round(pm25 * (1 + band), 1)

        temp = temperature_for(h, rng)
        hours.append({
            "hour": h,
            "label": f"{h:02d}:00",
            "pm25": round(pm25, 1),
            "pm10": round(pm10, 1),
            "pm25_low": pm25_low,
            "pm25_high": pm25_high,
            "aqi": aqi,
            "category": cat["label"],
            "color": cat["color"],
            "advisory": cat["advisory"],
            "temp": temp,
            "humidity": humidity_for(temp, rng),
            "wind_speed": wind_speed_for(h, rng),
            "wind_dir": WIND_DIRECTIONS[(h * 3 + seed) % len(WIND_DIRECTIONS)],
            "pbl": pbl_depth(h),
        })
    return hours


def build_industrial_recommendation(city, hours):
    profile = CITIES.get(city, CITIES["Delhi-NCR"])
    peak_hours = [h for h in hours if h["aqi"] >= 201]  # Poor or worse
    if not profile["industrial_zone"]:
        return {
            "flag": False,
            "message": "No major industrial cluster mapped for this city in the current demo dataset.",
            "windows": [],
            "zone_name": None,
        }
    if not peak_hours:
        return {
            "flag": False,
            "message": "No forecasted spike windows above the 'Poor' threshold today. No industrial action needed.",
            "windows": [],
            "zone_name": profile["zone_name"],
        }
    windows = f"{peak_hours[0]['label']}\u2013{peak_hours[-1]['label']}"
    return {
        "flag": True,
        "message": (
            f"Forecast shows AQI crossing 'Poor' or worse during {windows} near {profile['zone_name']}. "
            "Recommend that high-emission industrial operations in this zone stagger or "
            "reduce output during this window, prioritize the largest contributing units first, "
            "and avoid diesel generator use where grid power is available - subject to applicable "
            "state pollution control board rules."
        ),
        "windows": [h["label"] for h in peak_hours],
        "zone_name": profile["zone_name"],
    }


def build_public_alert(hours):
    current_hour = datetime.datetime.now().hour
    current = hours[current_hour]
    worst = max(hours, key=lambda h: h["aqi"])
    return {
        "current": current,
        "worst_of_day": worst,
        "headline": f"{worst['category']} air expected around {worst['label']} today (AQI {worst['aqi']}).",
        "advisory": classify(worst["aqi"])["advisory"],
    }


def compute_momentum(hours, current_hour):
    now_pm25 = hours[current_hour]["pm25"]
    future = hours[(current_hour + 2) % 24]
    pct = ((future["pm25"] - now_pm25) / now_pm25 * 100) if now_pm25 else 0
    if pct > 4:
        trend = "rising"
    elif pct < -4:
        trend = "falling"
    else:
        trend = "steady"
    return {"pct": round(pct, 1), "trend": trend, "future_hour": future["label"]}


def compute_uncertainty(hours):
    worst = max(hours, key=lambda h: h["aqi"])
    threshold = CPCB_PM25_24H_STANDARD
    raw = ((worst["pm25"] - threshold) / threshold) * 60 + 50
    prob = int(min(97, max(3, raw)))
    return {"peak": worst, "prob": prob, "threshold": threshold}


def build_weather_insights(hours, current_hour):
    current = hours[current_hour]
    stagnant = current["wind_speed"] < 2.0 or current["pbl"] < 500
    insight1 = (
        f"Wind speed is currently {current['wind_speed']} m/s ({current['wind_dir']}) with boundary-layer "
        f"depth at {current['pbl']} m. " +
        ("Low wind combined with a shallow boundary layer is limiting vertical dispersion, letting "
         "particulates concentrate near ground level."
         if stagnant else
         "These conditions currently support reasonable vertical dispersion of surface pollutants.")
    )
    low_pbl_hours = [h for h in hours if h["pbl"] < 400]
    if low_pbl_hours:
        window = f"{low_pbl_hours[0]['label']}\u2013{low_pbl_hours[-1]['label']}"
        insight2 = (
            f"Boundary-layer depth is projected to collapse below 400m during {window} - the window most "
            "likely to trap traffic and industrial emissions near the surface and drive the day's peak."
        )
    else:
        insight2 = "Boundary-layer depth stays above 400m for the full forecast window today, supporting continuous dispersion."
    return [insight1, insight2]


def build_explanations(city, hours, current_hour):
    worst = max(hours, key=lambda h: h["aqi"])
    uncertainty = compute_uncertainty(hours)
    return [
        {
            "q": f"Why is air quality expected to peak around {worst['label']} in {city}?",
            "a": (
                f"The forecast shows boundary-layer depth dropping to about {worst['pbl']} m near {worst['label']}, "
                f"with wind easing to {worst['wind_speed']} m/s ({worst['wind_dir']}). That combination limits "
                "vertical mixing, so PM2.5 from traffic and (where mapped) nearby industrial sources concentrates "
                "faster than it can disperse."
            ),
        },
        {
            "q": f"What does the uncertainty band ({worst['pm25_low']}\u2013{worst['pm25_high']} \u00b5g/m\u00b3) mean?",
            "a": (
                "It's the plausible range around the predicted PM2.5 value at the peak hour, reflecting natural "
                "variability in the simulated weather and traffic inputs. Estimated probability of exceeding the "
                f"CPCB 24-hour PM2.5 standard ({uncertainty['threshold']} \u00b5g/m\u00b3) during this window: "
                f"{uncertainty['prob']}%."
            ),
        },
        {
            "q": "How is this forecast actually generated?",
            "a": (
                "Pipeline: ambient air-quality + weather inputs feed a diurnal-pattern-plus-seeded-noise "
                "simulation standing in for a trained ML model. AQI is computed from PM2.5 and PM10 sub-indices "
                "using CPCB's official linear-interpolation method, reporting the worse of the two pollutants. "
                "Swap generate_forecast() for a real model or live API call to make this production-ready."
            ),
        },
    ]


# ----------------------------------------------------------------------------
# 5. RULE-BASED AI AGENT
#    A lightweight, fully local assistant - no external API calls, so it
#    works offline for a hackathon demo. It now covers outdoor safety,
#    industrial recommendations, the AQI scale, weather/boundary-layer
#    coupling, forecast uncertainty, short-term momentum, SDG alignment,
#    per-audience health advice, and same-day city comparisons. Swap
#    `ai_agent_reply` for a real LLM API call later if you want free-form
#    conversation.
# ----------------------------------------------------------------------------
def ai_agent_reply(message, city, hours):
    msg = message.lower().strip()
    current_hour = datetime.datetime.now().hour
    current = hours[current_hour]
    worst = max(hours, key=lambda h: h["aqi"])
    industrial = build_industrial_recommendation(city, hours)
    momentum = compute_momentum(hours, current_hour)
    uncertainty = compute_uncertainty(hours)
    weather_insights = build_weather_insights(hours, current_hour)

    def greet():
        return (f"Hi! I'm the SAANS forecast assistant for {city}. Right now it's "
                f"'{current['category']}' (AQI {current['aqi']}, PM2.5 {current['pm25']} \u00b5g/m\u00b3). "
                "Ask me about outdoor safety, today's peak/trend, industrial recommendations, weather drivers, "
                "forecast confidence, or how a specific city compares.")

    if any(w in msg for w in ["hi", "hello", "hey", "namaste"]) and len(msg) < 20:
        return greet()

    # --- city comparison: check if another known city is named ---
    other_cities = [c for c in CITIES if c != city and c.lower().split("-")[0] in msg]
    if other_cities and any(w in msg for w in ["compar", "vs", "versus", "better", "worse", "than"]):
        other = other_cities[0]
        other_hours = generate_forecast(other)
        other_worst = max(other_hours, key=lambda h: h["aqi"])
        better = city if worst["aqi"] < other_worst["aqi"] else other
        return (f"Today's forecasted peak AQI: {city} {worst['aqi']} ({worst['category']}) vs "
                f"{other} {other_worst['aqi']} ({other_worst['category']}). "
                f"{better} is expected to have the cleaner air today.")

    # --- audience-specific health advice ---
    if any(w in msg for w in ["child", "kid", "baby", "infant", "student", "school"]):
        if current["aqi"] <= 100:
            return f"AQI is {current['aqi']} ({current['category']}) - fine for kids to play outside, as usual."
        elif current["aqi"] <= 200:
            return (f"AQI is {current['aqi']} ({current['category']}). Children can still go outside, but cap "
                    "strenuous outdoor play/PE and watch for coughing or breathlessness.")
        else:
            return (f"AQI is {current['aqi']} ({current['category']}) - I'd keep children's outdoor activity "
                    f"indoors today, especially around the {worst['label']} peak (AQI {worst['aqi']}).")

    if any(w in msg for w in ["elder", "senior", "old age", "grandparent", "pregnan", "heart", "asthma", "respirat", "lung", "copd"]):
        return (f"For people with respiratory/cardiac conditions, the elderly, or pregnant individuals: at the "
                f"current AQI {current['aqi']} ({current['category']}), {classify(current['aqi'])['advisory'].lower()} "
                f"The riskiest window today is around {worst['label']} (AQI {worst['aqi']}) - plan indoor time "
                "or an N95 mask for that window if you must go out.")

    if any(w in msg for w in ["run", "jog", "walk", "exercise", "outdoor", "cycle", "play", "sport"]):
        if current["aqi"] <= 100:
            return (f"Current AQI in {city} is {current['aqi']} ({current['category']}) - "
                     "generally fine for outdoor exercise. Sensitive groups should still stay alert.")
        elif current["aqi"] <= 200:
            return (f"AQI is {current['aqi']} ({current['category']}) right now. Light activity is okay for "
                     "most people, but children, older adults, and anyone with asthma or heart conditions "
                     "should keep outdoor exertion short.")
        else:
            return (f"AQI is {current['aqi']} ({current['category']}) - I'd recommend moving exercise "
                     f"indoors today. Worst window expected around {worst['label']} (AQI {worst['aqi']}), "
                     f"and wind is only {worst['wind_speed']} m/s then, so it won't clear quickly.")

    if any(w in msg for w in ["industr", "factory", "emission", "plant", "manufactur"]):
        return industrial["message"]

    if any(w in msg for w in ["wind", "weather", "humid", "boundary", "pbl", "inversion", "stagnat", "dispers"]):
        return weather_insights[0] + " " + weather_insights[1]

    if any(w in msg for w in ["uncertain", "confiden", "probability", "chance", "how sure", "accura"]):
        return (f"At the predicted peak ({worst['label']}), PM2.5 is estimated between {worst['pm25_low']} and "
                f"{worst['pm25_high']} \u00b5g/m\u00b3. Estimated probability of exceeding the CPCB 24-hour PM2.5 "
                f"standard ({uncertainty['threshold']} \u00b5g/m\u00b3) during that window: {uncertainty['prob']}%.")

    if any(w in msg for w in ["trend", "momentum", "next few hours", "getting worse", "getting better", "increasing", "decreasing"]):
        verb = {"rising": "climbing", "falling": "easing", "steady": "holding steady"}[momentum["trend"]]
        return (f"PM2.5 is {verb} right now ({momentum['pct']:+.1f}% by {momentum['future_hour']}). "
                f"Current: {current['pm25']} \u00b5g/m\u00b3, today's peak still expected around {worst['label']} "
                f"(AQI {worst['aqi']}).")

    if any(w in msg for w in ["aqi", "index", "category", "categories", "mean", "scale"]):
        return ("The National AQI (CPCB) runs 0-500 across six bands: Good (0-50), "
                "Satisfactory (51-100), Moderate (101-200), Poor (201-300), Very Poor (301-400), "
                "and Severe (401-500). We compute it from both PM2.5 and PM10 and report the worse of the two.")

    if "sdg" in msg or "sustainab" in msg or "goal" in msg:
        return ("This project supports SDG 11 (Sustainable Cities - core target 11.6 on urban air quality) "
                "plus SDG 3 (health), 13 (climate), and 12 (responsible production) strongly, with SDG 7 "
                "(clean energy) as a supporting link and SDG 6 (water) and 15 (life on land) as indirect "
                "co-benefits. See the SDG panel below for the full breakdown.")

    if any(w in msg for w in ["tomorrow", "forecast", "24", "worst", "peak", "when"]):
        return (f"Today's worst window in {city} is expected around {worst['label']} "
                f"with AQI {worst['aqi']} ({worst['category']}), driven by boundary-layer depth falling to "
                f"{worst['pbl']} m. Check the 24-hour chart above for the full curve.")

    if any(w in msg for w in ["how", "model", "method", "pipeline", "algorithm", "work"]):
        return build_explanations(city, hours, current_hour)[2]["a"]

    if any(w in msg for w in ["safe", "should i", "healthy", "risk"]):
        return f"{classify(current['aqi'])['advisory']} (Current AQI: {current['aqi']}, {current['category']}.)"

    if any(w in msg for w in ["simulat", "real", "live", "fake", "accurate"]):
        return ("Good question to ask - this demo uses simulated forecast and weather data (seeded per "
                "city/day), not a live CPCB/IMD feed. In a production version, `generate_forecast()` would "
                "call a real sensor/weather API and feed a trained ML model instead of the synthetic function "
                "used here.")

    return (f"I can help with: outdoor activity safety (by age/health group), today's peak and short-term "
            f"trend, industrial recommendations, weather/boundary-layer drivers, forecast confidence, AQI "
            f"category meanings, comparing {city} to another city, SDG alignment, or how the model works. "
            f"Current status in {city}: {current['category']} (AQI {current['aqi']}).")


# ----------------------------------------------------------------------------
# 6. FRONTEND - TERMS PAGE
# ----------------------------------------------------------------------------
TERMS_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SAANS - Terms &amp; Conditions</title>
<link href="https://fonts.googleapis.com" rel="preconnect">
<link crossorigin href="https://fonts.gstatic.com" rel="preconnect">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
  :root{
    --primary:#0284c7; --secondary:#0d9488; --ink:#0f172a; --muted:#475569;
    --bg:#f0f4f8; --card:#ffffff; --amber:#d97706; --border:#e2e8f0;
  }
  *{box-sizing:border-box;}
  body{
    margin:0; font-family:'Inter',Segoe UI,Roboto,Arial,sans-serif;
    background:linear-gradient(135deg,#082f49,#0c4a6e 45%,#0d9488);
    min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px;
  }
  .card{
    background:var(--card); max-width:640px; width:100%; border-radius:18px; padding:36px 40px 32px;
    box-shadow:0 24px 70px rgba(0,0,0,.4);
  }
  .logo{display:flex; align-items:center; gap:12px; margin-bottom:6px;}
  .logo-badge{
    width:46px; height:46px; border-radius:12px; background:linear-gradient(135deg,var(--primary),var(--secondary));
    display:flex; align-items:center; justify-content:center; font-size:22px;
  }
  h1{margin:0; font-size:26px; color:var(--ink); letter-spacing:-0.02em;}
  .tagline{color:var(--muted); margin:2px 0 22px; font-size:14px;}
  h2{font-size:15px; color:var(--ink); margin:20px 0 6px; font-weight:700;}
  p, li{font-size:14px; color:var(--muted); line-height:1.55;}
  .terms-box{
    max-height:260px; overflow-y:auto; border:1px solid var(--border); border-radius:10px; padding:14px 18px;
    background:#f8fafc; margin-top:6px;
  }
  .disclaimer{
    background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; padding:12px 16px; margin:18px 0;
    font-size:13.5px; color:#92400e;
  }
  label{display:flex; gap:10px; align-items:flex-start; font-size:14px; margin-top:18px; color:var(--ink); cursor:pointer;}
  input[type=checkbox]{margin-top:3px; width:16px; height:16px; accent-color:var(--primary);}
  button{
    margin-top:20px; width:100%; padding:13px; border:none; border-radius:10px; font-size:15px; font-weight:600;
    background:linear-gradient(135deg,var(--primary),var(--secondary)); color:#fff; cursor:pointer; transition:opacity .2s;
  }
  button:disabled{opacity:.4; cursor:not-allowed;}
  button:not(:disabled):hover{opacity:.92;}
  .foot{text-align:center; font-size:12px; color:#94a3b8; margin-top:14px;}
</style>
</head>
<body>
  <div class="card">
    <div class="logo">
      <div class="logo-badge">\U0001F343</div>
      <div>
        <h1>SAANS</h1>
      </div>
    </div>
    <div class="tagline">Smart Air Alert &amp; Notification System &mdash; AI-powered air quality forecasting for healthier cities</div>

    <h2>Before you continue</h2>
    <div class="terms-box">
      <p><strong>1. What this platform is.</strong> SAANS forecasts PM2.5 / PM10 levels 24 hours ahead, classifies air quality
      using CPCB National AQI bands, issues public health alerts, and suggests industrial emission-reduction
      windows &mdash; built around the PS-1A problem statement (Air Quality Forecasting &amp; Public Health Alert).</p>

      <p><strong>2. Demo data notice.</strong> This is a hackathon prototype. Forecast and weather numbers are generated by a
      seeded simulation, not a live connection to CPCB, IMD, or any government sensor network. Do not use this
      tool to make real health, safety, or business decisions.</p>

      <p><strong>3. For real air quality data</strong>, refer to the official CPCB National Air Quality Index
      dashboard, the SAFAR portal, or your regional IMD advisory.</p>

      <p><strong>4. No medical advice.</strong> Health guidance shown here is general public-health information
      derived from published CPCB advisories, not a substitute for professional medical advice. If you or someone
      near you has a respiratory or cardiac condition, follow your doctor's guidance.</p>

      <p><strong>5. AI assistant.</strong> The in-app assistant is a rule-based local agent (no external AI API
      calls), intended to help you navigate the forecast data. Its responses are informational, not authoritative.</p>

      <p><strong>6. Data &amp; privacy.</strong> This local demo does not collect, store, or transmit any personal
      data outside your own machine.</p>
    </div>

    <div class="disclaimer">
      \u26A0\uFE0F <strong>Heads up:</strong> All forecasts and weather figures on this platform are <strong>simulated for demonstration purposes</strong>.
      They are not live readings.
    </div>

    <label>
      <input type="checkbox" id="agree">
      <span>I have read and accept these terms, and I understand the forecast data is simulated for demonstration purposes.</span>
    </label>

    <form method="POST" action="{{ url_for('accept_terms') }}">
      <button type="submit" id="enterBtn" disabled>Accept &amp; Enter Dashboard</button>
    </form>
    <div class="foot">SAANS &middot; Built for AI for Sustainability Hackathon 2026</div>
  </div>

<script>
  const cb = document.getElementById('agree');
  const btn = document.getElementById('enterBtn');
  cb.addEventListener('change', () => btn.disabled = !cb.checked);
</script>
</body>
</html>
"""


# ----------------------------------------------------------------------------
# 7. FRONTEND - DASHBOARD PAGE (AERIS-inspired layout: sidebar + telemetry UI)
# ----------------------------------------------------------------------------
DASHBOARD_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SAANS &mdash; Air Quality Intelligence</title>
<link href="https://fonts.googleapis.com" rel="preconnect">
<link crossorigin href="https://fonts.gstatic.com" rel="preconnect">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=JetBrains+Mono:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/icon?family=Material+Symbols+Outlined" rel="stylesheet">
<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.4/chart.umd.min.js"></script>
<style>
  :root{
    --primary:#0284c7; --primary-dark:#075985; --secondary:#0d9488; --tertiary:#059669;
    --ink:#0f172a; --muted:#475569; --dim:#94a3b8;
    --bg:#eef3f8; --card:#ffffff; --card-soft:#f1f5f9;
    --border:#e2e8f0; --border-strong:#cbd5e1;
    --amber:#d97706; --red:#dc2626;
  }
  *{box-sizing:border-box;}
  body{
    margin:0; font-family:'Inter',Segoe UI,Roboto,Arial,sans-serif; color:var(--ink);
    background:linear-gradient(160deg,#eef3f8,#e7eef6 40%,#f3f7fa);
  }
  a{text-decoration:none; color:inherit;}
  ::-webkit-scrollbar{width:8px; height:8px;}
  ::-webkit-scrollbar-thumb{background:#cbd5e1; border-radius:8px;}

  /* ---------- Sidebar ---------- */
  .sidebar{
    position:fixed; left:0; top:0; height:100vh; width:230px; background:rgba(255,255,255,.92);
    backdrop-filter:blur(10px); border-right:1px solid var(--border); z-index:50;
    display:flex; flex-direction:column; justify-content:space-between;
  }
  .sb-brand{display:flex; align-items:center; gap:10px; padding:14px 16px; border-bottom:1px solid var(--border);}
  .sb-brand .mark{width:34px; height:34px; border-radius:9px; background:linear-gradient(135deg,var(--primary),var(--secondary)); display:flex; align-items:center; justify-content:center; font-size:17px;}
  .sb-brand .name{font-weight:800; font-size:13px; letter-spacing:.06em;}
  .sb-brand .sub{font-size:9px; color:var(--dim); letter-spacing:.06em; text-transform:uppercase;}
  .sb-nav{flex:1; overflow-y:auto; padding:10px 8px;}
  .sb-heading{font-size:9px; color:var(--dim); text-transform:uppercase; letter-spacing:.08em; font-weight:700; padding:8px 8px 4px;}
  .sb-link{
    display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:8px;
    font-size:12.5px; color:var(--muted); margin-bottom:2px; cursor:pointer; transition:.15s;
  }
  .sb-link:hover{background:#f1f5f9; color:var(--ink);}
  .sb-link.active{background:#e0f2fe; color:var(--primary-dark); font-weight:700;}
  .sb-link .l{display:flex; align-items:center; gap:8px;}
  .sb-link .material-symbols-outlined{font-size:17px;}
  .sb-foot{border-top:1px solid var(--border); padding:10px; background:#f8fafc;}
  .sb-health{background:#fff; border:1px solid var(--border); border-radius:8px; padding:8px; font-size:9.5px; color:var(--muted);}
  .sb-health .row{display:flex; align-items:center; justify-content:space-between;}
  .dot{width:6px; height:6px; border-radius:50%; background:var(--tertiary); display:inline-block; margin-right:5px;}
  .pulse{animation:pulse 1.6s infinite;}
  @keyframes pulse{0%,100%{opacity:1;} 50%{opacity:.35;}}

  /* ---------- Header ---------- */
  .content{margin-left:230px; min-height:100vh; display:flex; flex-direction:column;}
  .topbar{
    height:52px; background:rgba(255,255,255,.9); backdrop-filter:blur(8px); border-bottom:1px solid var(--border);
    display:flex; align-items:center; justify-content:space-between; padding:0 18px; position:sticky; top:0; z-index:40;
    gap:14px; flex-wrap:wrap;
  }
  .tb-left{display:flex; align-items:center; gap:12px; min-width:0;}
  .tb-title{font-weight:800; font-size:13px; letter-spacing:.03em;}
  .tb-title span{color:var(--primary);}
  .tb-loc{display:flex; align-items:center; gap:5px; font-size:11.5px; color:var(--muted);}
  .tb-live{display:flex; align-items:center; gap:6px; background:#f1f5f9; border:1px solid var(--border); border-radius:6px; padding:3px 8px; font-size:10.5px; color:var(--muted); font-family:'JetBrains Mono',monospace;}
  .tb-right{display:flex; align-items:center; gap:8px;}
  .pill{font-size:10px; font-weight:700; padding:4px 9px; border-radius:20px; letter-spacing:.02em;}
  .pill-amber{background:#fef3c7; color:var(--amber); border:1px solid #fde68a;}
  .pill-green{background:#d1fae5; color:#047857; border:1px solid #a7f3d0;}
  .btn-ghost{
    display:flex; align-items:center; gap:5px; background:#fff; border:1px solid var(--border-strong); color:var(--primary);
    padding:6px 11px; border-radius:7px; font-size:11px; font-weight:700; cursor:pointer;
  }
  .btn-ghost:hover{background:#f0f9ff;}

  main{max-width:1400px; margin:0 auto; padding:16px 18px 70px; width:100%;}

  /* ---------- Watermark banner ---------- */
  .watermark{
    background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:8px 16px; margin-bottom:14px;
    display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; font-size:11.5px;
  }
  .watermark .msg{color:var(--amber); font-weight:700;}
  .watermark .meta{color:var(--muted); font-family:'JetBrains Mono',monospace; font-size:10.5px; display:flex; align-items:center; gap:8px;}

  /* ---------- Cards ---------- */
  .card{background:#fff; border-radius:14px; padding:16px; box-shadow:0 2px 16px rgba(15,23,42,.06); border:1px solid var(--border);}
  .section-gap{margin-bottom:14px;}
  .grid-12{display:grid; grid-template-columns:repeat(12,1fr); gap:14px;}
  .col-8{grid-column:span 12;} .col-4{grid-column:span 12;} .col-6{grid-column:span 12;}
  @media(min-width:1000px){ .col-8{grid-column:span 8;} .col-4{grid-column:span 4;} .col-6{grid-column:span 6;} }

  /* Hero control card */
  .hero-top{display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:14px;}
  .hero-kicker{display:flex; align-items:center; gap:8px; margin-bottom:4px;}
  .kicker-badge{background:#e0f2fe; color:var(--primary-dark); font-size:10px; font-weight:800; padding:2px 8px; border-radius:5px; letter-spacing:.03em; text-transform:uppercase;}
  .hero-h1{font-size:19px; font-weight:800; letter-spacing:-0.01em; margin:2px 0 2px;}
  .hero-sub{font-size:12px; color:var(--muted); max-width:520px;}
  select#citySelect{
    padding:9px 13px; border-radius:9px; border:1px solid var(--border-strong); font-size:13px; font-weight:700;
    cursor:pointer; background:#fff; color:var(--ink);
  }
  #refreshBtn{
    display:flex; align-items:center; gap:6px; padding:9px 14px; border-radius:9px; border:none;
    background:linear-gradient(135deg,var(--primary),var(--secondary)); color:#fff; font-weight:700; font-size:12px; cursor:pointer;
  }
  #refreshBtn:active{transform:scale(.97);}
  .micro-strip{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-top:12px; padding-top:12px; border-top:1px solid var(--border);}
  .toggle-group{display:flex; align-items:center; gap:2px; background:#f1f5f9; padding:3px; border-radius:8px;}
  .toggle-group span.lbl{font-size:9.5px; color:var(--dim); text-transform:uppercase; font-weight:700; padding:0 6px;}
  .toggle-btn{padding:5px 11px; border-radius:6px; font-size:11.5px; font-weight:700; color:var(--muted); cursor:pointer; border:none; background:transparent;}
  .toggle-btn.active{background:#fff; color:var(--primary-dark); box-shadow:0 1px 3px rgba(0,0,0,.12);}

  /* Chart card */
  .chart-head{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;}
  .chart-title{font-size:13px; font-weight:800; display:flex; align-items:center; gap:6px;}
  .legend-chip{display:flex; align-items:center; gap:5px; font-size:10px; color:var(--muted); background:#f8fafc; border:1px solid var(--border); padding:3px 8px; border-radius:6px;}
  .legend-swatch{width:11px; height:3px; border-radius:2px; display:inline-block;}
  .chart-wrap{position:relative; height:300px;}
  .inversion-note{margin-top:10px; display:flex; gap:10px; background:#f8fafc; border-radius:10px; padding:10px 12px; align-items:flex-start;}
  .inversion-note .material-symbols-outlined{color:var(--amber); font-size:20px; margin-top:1px;}
  .inversion-note b{font-size:12.5px; display:block; margin-bottom:2px;}
  .inversion-note p{margin:0; font-size:11.5px; color:var(--muted); line-height:1.5;}

  /* Summary metrics */
  .metric-grid{display:grid; grid-template-columns:1fr 1fr; gap:8px;}
  .metric{background:var(--card-soft); border-radius:10px; padding:10px 12px;}
  .metric.danger{background:#fef2f2;}
  .metric .lbl{font-size:9.5px; text-transform:uppercase; letter-spacing:.03em; color:var(--dim); font-weight:700;}
  .metric.danger .lbl{color:#b91c1c;}
  .metric .val{font-family:'JetBrains Mono',monospace; font-size:19px; font-weight:700; margin-top:3px;}
  .metric.danger .val{color:var(--red);}
  .metric .sub{font-size:10px; margin-top:3px; font-weight:600;}
  .panel-title{display:flex; align-items:center; gap:6px; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:.02em;}

  /* Early warning */
  .warn-box{background:#fef2f2; border-radius:10px; padding:11px 13px; margin-top:10px;}
  .warn-box h4{margin:0 0 4px; font-size:13px; color:var(--red);}
  .warn-box p{margin:5px 0 0; font-size:11.5px; color:var(--muted); line-height:1.5;}
  .warn-actions{display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;}
  .warn-actions button{
    display:flex; align-items:center; justify-content:center; gap:5px; padding:8px; border-radius:8px; border:none;
    font-size:11px; font-weight:700; cursor:pointer;
  }
  .wa-primary{background:#0284c71a; color:var(--primary-dark);}
  .wa-secondary{background:#f1f5f9; color:var(--ink);}

  /* Weather ribbon */
  .wx-ribbon{display:grid; grid-template-columns:repeat(4,1fr); gap:8px; background:var(--card-soft); border-radius:10px; padding:10px; text-align:center; margin-bottom:10px;}
  .wx-ribbon .lbl{font-size:9px; color:var(--dim); text-transform:uppercase; font-weight:700;}
  .wx-ribbon .val{font-size:13px; font-weight:800; margin-top:2px;}
  .insight-card{background:#f8fafc; border-radius:10px; padding:10px 12px; margin-bottom:8px; display:flex; gap:8px;}
  .insight-card .material-symbols-outlined{font-size:18px; margin-top:1px; color:var(--secondary);}
  .insight-card p{margin:0; font-size:11.5px; color:var(--muted); line-height:1.5;}

  /* Accordion */
  .acc-item{background:var(--card-soft); border-radius:10px; padding:10px 12px; margin-bottom:8px; cursor:pointer;}
  .acc-q{display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:12.5px; font-weight:700;}
  .acc-a{font-size:11.5px; color:var(--muted); line-height:1.55; margin-top:6px; display:none;}
  .acc-item.open .acc-a{display:block;}
  .acc-item.open .chev{transform:rotate(180deg);}
  .chev{transition:.15s; color:var(--dim);}

  /* Industrial / SDG / methodology */
  .industrial-card{border-left:5px solid var(--primary);}
  .industrial-card.flagged{border-left-color:var(--red);}
  .sdg-grid{display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px;}
  .sdg-card{background:#fff; border:1px solid var(--border); border-radius:11px; padding:13px 14px; border-top:4px solid var(--tertiary);}
  .sdg-num{font-size:11px; font-weight:800; color:#fff; background:var(--tertiary); display:inline-block; width:22px; height:22px; border-radius:6px; text-align:center; line-height:22px; margin-bottom:6px;}
  .sdg-tag{font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:.03em; color:var(--primary); margin-bottom:3px;}
  .sdg-card h4{margin:0 0 5px; font-size:12.5px;}
  .sdg-card p{margin:0; font-size:11px; color:var(--muted); line-height:1.4;}
  .methodology p{margin:0 0 8px; font-size:12px; color:var(--muted); line-height:1.6;}
  .methodology b{color:var(--ink);}
  .section-title{font-size:14px; font-weight:800; margin:4px 0 10px; display:flex; align-items:center; gap:7px;}

  .footerbar{
    display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;
    font-size:10.5px; color:var(--muted); padding:10px 2px;
  }

  /* ---------- AI chat widget ---------- */
  #chatToggle{
    position:fixed; bottom:22px; right:22px; width:54px; height:54px; border-radius:50%;
    background:linear-gradient(135deg,var(--primary),var(--secondary)); color:#fff; border:none; font-size:22px;
    box-shadow:0 10px 28px rgba(2,132,199,.35); cursor:pointer; z-index:60; display:flex; align-items:center; justify-content:center;
  }
  #chatWindow{
    position:fixed; bottom:86px; right:22px; width:350px; max-width:90vw; height:460px; background:#fff;
    border-radius:16px; box-shadow:0 20px 50px rgba(0,0,0,.28); display:none; flex-direction:column; overflow:hidden; z-index:60;
    border:1px solid var(--border);
  }
  #chatWindow.open{display:flex;}
  .chat-head{background:linear-gradient(120deg,var(--primary-dark),var(--secondary)); color:#fff; padding:13px 15px; font-size:13.5px; font-weight:800;}
  .chat-head span{display:block; font-weight:400; font-size:10.5px; opacity:.85; margin-top:2px;}
  .chat-body{flex:1; overflow-y:auto; padding:13px; display:flex; flex-direction:column; gap:9px; background:#f8fafc;}
  .msg{max-width:87%; padding:9px 12px; border-radius:12px; font-size:12.5px; line-height:1.45;}
  .msg.bot{background:#e0f2fe; color:#0c4a6e; align-self:flex-start; border-bottom-left-radius:2px;}
  .msg.user{background:var(--primary); color:#fff; align-self:flex-end; border-bottom-right-radius:2px;}
  .chat-chips{padding:8px 12px 0;}
  .chat-input{display:flex; border-top:1px solid var(--border);}
  .chat-input input{flex:1; border:none; padding:11px 13px; font-size:12.5px; outline:none;}
  .chat-input button{border:none; background:var(--secondary); color:#fff; padding:0 15px; cursor:pointer; font-size:12.5px; font-weight:700;}
  .quick-chip{
    display:inline-block; background:#e0f2fe; color:var(--primary-dark); border:1px solid #bae6fd; padding:4px 9px;
    border-radius:14px; font-size:10.5px; margin:2px 4px 2px 0; cursor:pointer;
  }
</style>
</head>
<body>

<!-- SIDEBAR -->
<aside class="sidebar">
  <div>
    <div class="sb-brand">
      <div class="mark">\U0001F343</div>
      <div>
        <div class="name">SAANS</div>
        <div class="sub">Air Quality Intelligence</div>
      </div>
    </div>
    <div class="sb-nav">
      <div class="sb-heading">Navigate</div>
      <div class="sb-link active" data-target="hero"><span class="l"><span class="material-symbols-outlined">grid_view</span>Overview</span></div>
      <div class="sb-link" data-target="forecastCard"><span class="l"><span class="material-symbols-outlined">timeline</span>24H Forecast</span></div>
      <div class="sb-link" data-target="weatherCard"><span class="l"><span class="material-symbols-outlined">air</span>Weather Coupling</span></div>
      <div class="sb-link" data-target="aiCard"><span class="l"><span class="material-symbols-outlined">psychology</span>AI Explanation</span></div>
      <div class="sb-link" data-target="industrialSection"><span class="l"><span class="material-symbols-outlined">policy</span>Industrial</span></div>
      <div class="sb-link" data-target="sdgSection"><span class="l"><span class="material-symbols-outlined">public</span>SDG Alignment</span></div>
      <div class="sb-link" data-target="methodSection"><span class="l"><span class="material-symbols-outlined">menu_book</span>Methodology</span></div>
    </div>
  </div>
  <div class="sb-foot">
    <div class="sb-health">
      <div class="row"><span>SYSTEM</span><span><span class="dot pulse"></span>NOMINAL</span></div>
      <div class="row" style="margin-top:4px; padding-top:4px; border-top:1px solid var(--border);"><span>MODE</span><span style="color:var(--amber); font-weight:700;">SIMULATED</span></div>
    </div>
  </div>
</aside>

<!-- MAIN -->
<div class="content">
  <header class="topbar">
    <div class="tb-left">
      <div class="tb-title"><span>SAANS</span> &middot; Environmental Intelligence</div>
      <div class="tb-loc"><span class="material-symbols-outlined" style="font-size:15px;">near_me</span><span id="locLabel">Delhi-NCR</span></div>
      <div class="tb-live"><span class="dot" style="background:#059669;"></span>LIVE SIM &middot; <span id="syncLabel">just now</span></div>
    </div>
    <div class="tb-right">
      <span class="pill pill-green">SYSTEM NOMINAL</span>
      <button class="btn-ghost" id="exportBtn"><span class="material-symbols-outlined" style="font-size:14px;">download</span>EXPORT CSV</button>
    </div>
  </header>

  <main>
    <div class="watermark">
      <div class="msg">\u26A0\uFE0F DEMO MODE &mdash; SIMULATED DATA, NOT OFFICIAL CPCB MEASUREMENTS</div>
      <div class="meta"><span class="dot pulse" style="background:#059669;"></span>SAANS Forecast Engine v1.0 &middot; Seed: per-city/day</div>
    </div>

    <!-- HERO CONTROL CARD -->
    <div class="card section-gap" id="hero">
      <div class="hero-top">
        <div>
          <div class="hero-kicker"><span class="kicker-badge">PS-1A &middot; Forecast Engine</span></div>
          <div class="hero-h1">AI Predictions &mdash; 24-Hour Air Quality Forecast</div>
          <div class="hero-sub">Forecasting powered by simulated historical pollution + weather patterns, standing in for a trained ML model.</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <select id="citySelect">
            {% for c in cities %}
              <option value="{{ c }}" {% if c == default_city %}selected{% endif %}>{{ c }}</option>
            {% endfor %}
          </select>
          <button id="refreshBtn"><span class="material-symbols-outlined" style="font-size:15px;" id="refreshIcon">autorenew</span>RE-RUN FORECAST</button>
        </div>
      </div>
      <div class="micro-strip">
        <div class="toggle-group">
          <span class="lbl">Species</span>
          <button class="toggle-btn active" data-pollutant="both">Both</button>
          <button class="toggle-btn" data-pollutant="pm25">PM2.5</button>
          <button class="toggle-btn" data-pollutant="pm10">PM10</button>
        </div>
        <div class="toggle-group">
          <span class="lbl">Horizon</span>
          <button class="toggle-btn" data-horizon="6">6H</button>
          <button class="toggle-btn" data-horizon="12">12H</button>
          <button class="toggle-btn active" data-horizon="24">24H</button>
        </div>
      </div>
    </div>

    <!-- FORECAST + SUMMARY -->
    <div class="grid-12 section-gap">
      <div class="col-8 card" id="forecastCard">
        <div class="chart-head">
          <div class="chart-title"><span class="material-symbols-outlined" style="color:var(--primary);">show_chart</span>PM2.5 / PM10 Trajectory &amp; Uncertainty Band</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="legend-chip"><span class="legend-swatch" style="background:#0284c7;"></span>PM2.5</span>
            <span class="legend-chip"><span class="legend-swatch" style="background:#0d9488;"></span>PM10</span>
            <span class="legend-chip"><span class="legend-swatch" style="background:#dc2626;"></span>CPCB Std (60)</span>
            <span class="legend-chip"><span class="legend-swatch" style="background:#bae6fd;"></span>P90 Band</span>
          </div>
        </div>
        <div class="chart-wrap"><canvas id="forecastChart"></canvas></div>
        <div class="inversion-note">
          <span class="material-symbols-outlined">cyclone</span>
          <div>
            <b id="inversionTitle">Loading boundary-layer analysis&hellip;</b>
            <p id="inversionText"></p>
          </div>
        </div>
      </div>

      <div class="col-4" style="display:flex; flex-direction:column; gap:14px;">
        <div class="card">
          <div class="panel-title"><span class="material-symbols-outlined" style="font-size:16px; color:var(--primary);">analytics</span>AI Forecast Summary</div>
          <div class="metric-grid" style="margin-top:10px;">
            <div class="metric">
              <div class="lbl">Current</div>
              <div class="val" id="currentPm25">--</div>
              <div class="sub" id="currentCategory" style="color:var(--amber);">--</div>
            </div>
            <div class="metric danger">
              <div class="lbl">Predicted Peak</div>
              <div class="val" id="peakPm25">--</div>
              <div class="sub" id="peakLabel" style="color:var(--red);">--</div>
            </div>
            <div class="metric">
              <div class="lbl">Predicted Min</div>
              <div class="val" id="minPm25">--</div>
              <div class="sub" id="minLabel" style="color:#059669;">--</div>
            </div>
            <div class="metric">
              <div class="lbl">Momentum</div>
              <div class="val" id="momentumVal">--</div>
              <div class="sub" id="momentumLabel">--</div>
            </div>
          </div>
          <div style="margin-top:10px; font-size:10.5px; color:var(--muted); display:flex; justify-content:space-between;">
            <span>Current AQI</span><b id="currentAqi" style="color:var(--ink);">--</b>
          </div>
        </div>

        <div class="card">
          <div class="panel-title" style="color:var(--red);"><span class="material-symbols-outlined" style="font-size:16px;">emergency</span>Early Warning</div>
          <div class="warn-box">
            <h4 id="alertHeadline">Loading forecast&hellip;</h4>
            <p id="alertAdvisory"></p>
          </div>
          <div class="warn-actions">
            <button class="wa-primary" id="whatIfBtn"><span class="material-symbols-outlined" style="font-size:14px;">tune</span>What-If</button>
            <button class="wa-secondary" id="briefBtn"><span class="material-symbols-outlined" style="font-size:14px;">assignment</span>Brief</button>
          </div>
        </div>
      </div>
    </div>

    <!-- WEATHER + AI EXPLANATION -->
    <div class="grid-12 section-gap">
      <div class="col-6 card" id="weatherCard">
        <div class="panel-title"><span class="material-symbols-outlined" style="font-size:16px; color:var(--secondary);">air</span>Weather-to-Pollution Coupling</div>
        <div class="wx-ribbon" style="margin-top:10px;">
          <div><div class="lbl">Temp</div><div class="val" id="wxTemp">--</div></div>
          <div><div class="lbl">Humidity</div><div class="val" id="wxHumidity">--</div></div>
          <div><div class="lbl">Wind</div><div class="val" id="wxWind">--</div></div>
          <div><div class="lbl">Boundary Layer</div><div class="val" id="wxPbl">--</div></div>
        </div>
        <div id="insightsBox"></div>
      </div>

      <div class="col-6 card" id="aiCard">
        <div class="panel-title"><span class="material-symbols-outlined" style="font-size:16px; color:var(--primary);">psychology</span>AI Explanation Assistant</div>
        <div id="accordionBox" style="margin-top:10px;"></div>
        <div style="font-size:10px; color:var(--dim); display:flex; gap:5px; align-items:center; margin-top:4px;">
          <span class="material-symbols-outlined" style="font-size:13px;">info</span>Decision support only &mdash; not an official public-health declaration.
        </div>
      </div>
    </div>

    <!-- INDUSTRIAL -->
    <div class="section-gap" id="industrialSection">
      <div class="section-title"><span class="material-symbols-outlined">policy</span>Industrial Emission Recommendation</div>
      <div class="card industrial-card" id="industrialCard">
        <p id="industrialText" style="margin:0; font-size:12.5px; color:var(--muted); line-height:1.6;">Loading&hellip;</p>
      </div>
    </div>

    <!-- SDG -->
    <div class="section-gap" id="sdgSection">
      <div class="section-title"><span class="material-symbols-outlined">public</span>SDG Alignment</div>
      <div class="sdg-grid">
        <div class="sdg-card" style="border-top-color:#c0392b;">
          <div class="sdg-num" style="background:#c0392b;">3</div>
          <div class="sdg-tag">Direct Impact</div>
          <h4>Good Health &amp; Well-being</h4>
          <p>Fewer polluted hours means fewer respiratory illnesses. Alerts warn vulnerable groups a day ahead.</p>
        </div>
        <div class="sdg-card">
          <div class="sdg-num">11</div>
          <div class="sdg-tag">Core</div>
          <h4>Sustainable Cities</h4>
          <p>Target 11.6 tracks urban PM2.5 directly &mdash; this is the core SDG for the project.</p>
        </div>
        <div class="sdg-card" style="border-top-color:#1565c0;">
          <div class="sdg-num" style="background:#1565c0;">13</div>
          <div class="sdg-tag">Strong</div>
          <h4>Climate Action</h4>
          <p>Shared sources between air pollutants and greenhouse gases mean cuts here help both.</p>
        </div>
        <div class="sdg-card" style="border-top-color:#8e44ad;">
          <div class="sdg-num" style="background:#8e44ad;">12</div>
          <div class="sdg-tag">Strong</div>
          <h4>Responsible Consumption</h4>
          <p>Targets the biggest industrial contributors first, promoting cleaner production.</p>
        </div>
        <div class="sdg-card" style="border-top-color:#f39c12;">
          <div class="sdg-num" style="background:#f39c12;">7</div>
          <div class="sdg-tag">Supporting</div>
          <h4>Affordable &amp; Clean Energy</h4>
          <p>Discourages diesel generators and coal burning during pollution episodes.</p>
        </div>
        <div class="sdg-card" style="border-top-color:#00acc1;">
          <div class="sdg-num" style="background:#00acc1;">6</div>
          <div class="sdg-tag">Indirect</div>
          <h4>Clean Water &amp; Sanitation</h4>
          <p>Less pollutant deposition into water bodies, e.g. acid rain and heavy metals.</p>
        </div>
        <div class="sdg-card" style="border-top-color:#43a047;">
          <div class="sdg-num" style="background:#43a047;">15</div>
          <div class="sdg-tag">Indirect</div>
          <h4>Life on Land</h4>
          <p>Less pollutant damage to vegetation and soil; smoke-event awareness.</p>
        </div>
      </div>
    </div>

    <!-- METHODOLOGY -->
    <div class="section-gap" id="methodSection">
      <div class="section-title"><span class="material-symbols-outlined">menu_book</span>Methodology &amp; Standards</div>
      <div class="card methodology">
        <p><b>AQI calculation:</b> Sub-indices for PM2.5 and PM10 are computed by linear interpolation against
        CPCB National AQI breakpoints, then combined as the maximum of the two (the pollutant currently driving risk).</p>
        <p><b>Uncertainty band:</b> Each hour's forecast carries a plausible P90-style range that widens further into
        the 24-hour horizon, reflecting compounding uncertainty in the underlying weather/traffic simulation.</p>
        <p><b>Monitoring reference:</b> Real deployments would use CPCB-specified instruments &mdash; Beta Ray
        Attenuation analyzers for PM10/PM2.5, Chemiluminescence for NOx/NH3, UV Fluorescence for SO2, and
        NDIR for CO &mdash; feeding a continuous online Ambient Air Quality Monitoring Station (AQMS).</p>
        <p><b>Pipeline:</b> Air quality + weather data &rarr; AI/ML model &rarr; 24-hour prediction &rarr; risk
        assessment &rarr; public alert / industrial recommendation.</p>
      </div>
    </div>

    <div class="footerbar">
      <span>SAANS &middot; AI for Sustainability Hackathon 2026 &middot; All forecast &amp; weather data is simulated for demonstration only.</span>
      <span id="footSync">Synced just now</span>
    </div>
  </main>
</div>

<button id="chatToggle">\U0001F4AC</button>
<div id="chatWindow">
  <div class="chat-head">SAANS Assistant<span>Rule-based &middot; local &middot; no external API</span></div>
  <div class="chat-body" id="chatBody"></div>
  <div class="chat-chips">
    <span class="quick-chip" data-q="Is it safe to jog today?">Safe to jog?</span>
    <span class="quick-chip" data-q="What is the industrial recommendation?">Industrial rec</span>
    <span class="quick-chip" data-q="Explain the AQI categories">Explain AQI</span>
    <span class="quick-chip" data-q="Why is the wind and boundary layer affecting pollution?">Weather link</span>
    <span class="quick-chip" data-q="How confident is this forecast?">Confidence?</span>
    <span class="quick-chip" data-q="What's the trend for the next couple hours?">Trend?</span>
  </div>
  <div class="chat-input">
    <input type="text" id="chatInput" placeholder="Ask about today's air quality...">
    <button id="chatSend">Send</button>
  </div>
</div>

<script>
let chart;
let currentCity = document.getElementById('citySelect').value;
let latestData = null;
let pollutantMode = 'both';
let horizonHours = 24;

function fmt(n){ return (Math.round(n*10)/10).toString(); }

async function loadForecast(city){
  const res = await fetch(`/api/forecast?city=${encodeURIComponent(city)}`);
  const data = await res.json();
  latestData = data;

  document.getElementById('locLabel').textContent = city;
  document.getElementById('syncLabel').textContent = 'just now';
  document.getElementById('footSync').textContent = 'Synced just now';

  document.getElementById('currentAqi').textContent = data.current.aqi;
  document.getElementById('currentPm25').textContent = data.current.pm25 + ' \u00b5g/m\u00b3';
  document.getElementById('currentCategory').textContent = data.current.category;
  document.getElementById('currentCategory').style.color = data.current.color;

  document.getElementById('peakPm25').textContent = data.uncertainty.peak.pm25 + ' \u00b5g/m\u00b3';
  document.getElementById('peakLabel').textContent = 'Critical \u00b7 ' + data.uncertainty.peak.label + ' \u00b7 P(exceed) ' + data.uncertainty.prob + '%';

  const minHour = data.hours.reduce((a,b) => a.pm25 < b.pm25 ? a : b);
  document.getElementById('minPm25').textContent = minHour.pm25 + ' \u00b5g/m\u00b3';
  document.getElementById('minLabel').textContent = minHour.label + ' (diurnal min)';

  const mom = data.momentum;
  const momSign = mom.pct > 0 ? '+' : '';
  document.getElementById('momentumVal').textContent = momSign + mom.pct + '%';
  document.getElementById('momentumLabel').textContent = mom.trend.toUpperCase() + ' by ' + mom.future_hour;

  document.getElementById('alertHeadline').textContent = data.alert.headline;
  document.getElementById('alertAdvisory').textContent = data.alert.advisory;

  const indCard = document.getElementById('industrialCard');
  document.getElementById('industrialText').textContent = data.industrial.message;
  indCard.classList.toggle('flagged', data.industrial.flag);

  document.getElementById('inversionTitle').textContent =
    'Boundary-Layer Analysis \u00b7 Peak window ' + data.uncertainty.peak.label;
  document.getElementById('inversionText').textContent = data.weather_insights[1];

  document.getElementById('wxTemp').textContent = data.current.temp + '\u00b0C';
  document.getElementById('wxHumidity').textContent = data.current.humidity + '%';
  document.getElementById('wxWind').textContent = data.current.wind_speed + ' m/s ' + data.current.wind_dir;
  document.getElementById('wxPbl').textContent = data.current.pbl + ' m';

  const insightsBox = document.getElementById('insightsBox');
  insightsBox.innerHTML = '';
  data.weather_insights.forEach(txt => {
    const div = document.createElement('div');
    div.className = 'insight-card';
    div.innerHTML = '<span class="material-symbols-outlined">insights</span><p></p>';
    div.querySelector('p').textContent = txt;
    insightsBox.appendChild(div);
  });

  const accBox = document.getElementById('accordionBox');
  accBox.innerHTML = '';
  data.explanations.forEach((item, i) => {
    const div = document.createElement('div');
    div.className = 'acc-item' + (i === 0 ? ' open' : '');
    div.innerHTML = '<div class="acc-q"><span></span><span class="material-symbols-outlined chev">expand_more</span></div><div class="acc-a"></div>';
    div.querySelector('.acc-q span').textContent = item.q;
    div.querySelector('.acc-a').textContent = item.a;
    div.addEventListener('click', () => div.classList.toggle('open'));
    accBox.appendChild(div);
  });

  drawChart(data.hours);
}

function drawChart(hours){
  let sliceHours = hours;
  if (horizonHours < 24){
    const nowH = new Date().getHours();
    sliceHours = [];
    for (let i = 0; i < horizonHours; i++){
      sliceHours.push(hours[(nowH + i) % 24]);
    }
  }
  const labels = sliceHours.map(h => h.label);
  const pm25 = sliceHours.map(h => h.pm25);
  const pm10 = sliceHours.map(h => h.pm10);
  const pm25Low = sliceHours.map(h => h.pm25_low);
  const pm25High = sliceHours.map(h => h.pm25_high);
  const threshold = labels.map(() => 60);

  const datasets = [
    {label:'P90 High', data:pm25High, borderWidth:0, pointRadius:0, backgroundColor:'rgba(2,132,199,0.12)', fill:'+1', tension:.35, order:5},
    {label:'P90 Low', data:pm25Low, borderWidth:0, pointRadius:0, backgroundColor:'rgba(2,132,199,0.12)', fill:false, tension:.35, order:5},
    {label:'CPCB Std (60)', data:threshold, borderColor:'#dc2626', borderDash:[5,4], borderWidth:1.5, pointRadius:0, fill:false, order:1},
  ];
  if (pollutantMode !== 'pm10'){
    datasets.push({label:'PM2.5', data:pm25, borderColor:'#0284c7', backgroundColor:'rgba(2,132,199,.08)', tension:.35, fill:false, pointRadius:2, borderWidth:2.4, order:0});
  }
  if (pollutantMode !== 'pm25'){
    datasets.push({label:'PM10', data:pm10, borderColor:'#0d9488', backgroundColor:'rgba(13,148,136,.06)', tension:.35, fill:false, pointRadius:2, borderWidth:2.4, order:0});
  }

  if (chart) chart.destroy();
  const ctx = document.getElementById('forecastChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { filter: (item) => !item.dataset.label.startsWith('P90') }
      },
      scales: { y: { title: { display: true, text: '\u00b5g/m\u00b3' }, beginAtZero: true } }
    }
  });
}

document.getElementById('citySelect').addEventListener('change', (e) => {
  currentCity = e.target.value;
  loadForecast(currentCity);
});

document.getElementById('refreshBtn').addEventListener('click', () => {
  const icon = document.getElementById('refreshIcon');
  icon.style.transition = 'transform .6s';
  icon.style.transform = 'rotate(360deg)';
  loadForecast(currentCity).then(() => setTimeout(() => icon.style.transform = 'rotate(0deg)', 300));
});

document.querySelectorAll('[data-pollutant]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-pollutant]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    pollutantMode = btn.dataset.pollutant;
    if (latestData) drawChart(latestData.hours);
  });
});
document.querySelectorAll('[data-horizon]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-horizon]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    horizonHours = parseInt(btn.dataset.horizon, 10);
    if (latestData) drawChart(latestData.hours);
  });
});

document.querySelectorAll('.sb-link').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.sb-link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    const el = document.getElementById(link.dataset.target);
    if (el) el.scrollIntoView({behavior:'smooth', block:'start'});
  });
});

document.getElementById('exportBtn').addEventListener('click', () => {
  if (!latestData) return;
  let csv = 'hour,pm25,pm10,aqi,category,temp,humidity,wind_speed,wind_dir,pbl\\n';
  latestData.hours.forEach(h => {
    csv += `${h.label},${h.pm25},${h.pm10},${h.aqi},${h.category},${h.temp},${h.humidity},${h.wind_speed},${h.wind_dir},${h.pbl}\\n`;
  });
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `saans_forecast_${currentCity}.csv`;
  a.click();
});

document.getElementById('whatIfBtn').addEventListener('click', () => {
  alert('What-If Simulator: swap this alert() for a real scenario panel (e.g. reduce industrial output by X% and re-run generate_forecast()) when you wire in a live model.');
});
document.getElementById('briefBtn').addEventListener('click', () => {
  if (!latestData) return;
  const d = latestData;
  const brief = `SAANS BRIEF \u2014 ${currentCity}\\n` +
    `Current: AQI ${d.current.aqi} (${d.current.category}), PM2.5 ${d.current.pm25} ug/m3\\n` +
    `Predicted peak: ${d.uncertainty.peak.pm25} ug/m3 at ${d.uncertainty.peak.label} (P(exceed 60)=${d.uncertainty.prob}%)\\n` +
    `Industrial: ${d.industrial.message}\\n` +
    `Weather: ${d.weather_insights[0]}`;
  alert(brief);
});

loadForecast(currentCity);

// Chat widget
const chatToggle = document.getElementById('chatToggle');
const chatWindow = document.getElementById('chatWindow');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');

chatToggle.addEventListener('click', () => {
  chatWindow.classList.toggle('open');
  if(chatBody.children.length === 0){
    addMsg('bot', "Hi! I'm the SAANS forecast assistant. Ask me about outdoor safety, today's peak/trend, industrial recommendations, weather drivers, forecast confidence, city comparisons, or the AQI scale.");
  }
});

function addMsg(role, text){
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.textContent = text;
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}

async function sendMessage(text){
  if(!text.trim()) return;
  addMsg('user', text);
  chatInput.value = '';
  const res = await fetch('/api/agent', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({message:text, city:currentCity})
  });
  const data = await res.json();
  addMsg('bot', data.reply);
}

document.getElementById('chatSend').addEventListener('click', () => sendMessage(chatInput.value));
chatInput.addEventListener('keydown', (e) => { if(e.key === 'Enter') sendMessage(chatInput.value); });
document.querySelectorAll('.quick-chip').forEach(chip => {
  chip.addEventListener('click', () => sendMessage(chip.dataset.q));
});
</script>
</body>
</html>
"""


# ----------------------------------------------------------------------------
# 8. ROUTES
# ----------------------------------------------------------------------------
@app.route("/")
def index():
    if session.get("accepted_terms"):
        return redirect(url_for("dashboard"))
    return redirect(url_for("terms"))


@app.route("/terms")
def terms():
    if session.get("accepted_terms"):
        return redirect(url_for("dashboard"))
    return render_template_string(TERMS_HTML)


@app.route("/terms/accept", methods=["POST"])
def accept_terms():
    session["accepted_terms"] = True
    return redirect(url_for("dashboard"))


@app.route("/dashboard")
def dashboard():
    if not session.get("accepted_terms"):
        return redirect(url_for("terms"))
    return render_template_string(DASHBOARD_HTML, cities=list(CITIES.keys()), default_city="Delhi-NCR")


@app.route("/api/forecast")
def api_forecast():
    city = request.args.get("city", "Delhi-NCR")
    if city not in CITIES:
        city = "Delhi-NCR"
    hours = generate_forecast(city)
    current_hour = datetime.datetime.now().hour
    alert = build_public_alert(hours)
    industrial = build_industrial_recommendation(city, hours)
    momentum = compute_momentum(hours, current_hour)
    uncertainty = compute_uncertainty(hours)
    weather_insights = build_weather_insights(hours, current_hour)
    explanations = build_explanations(city, hours, current_hour)
    return jsonify({
        "city": city,
        "hours": hours,
        "current": alert["current"],
        "alert": alert,
        "industrial": industrial,
        "momentum": momentum,
        "uncertainty": uncertainty,
        "weather_insights": weather_insights,
        "explanations": explanations,
    })


@app.route("/api/agent", methods=["POST"])
def api_agent():
    data = request.get_json(force=True)
    message = data.get("message", "")
    city = data.get("city", "Delhi-NCR")
    if city not in CITIES:
        city = "Delhi-NCR"
    hours = generate_forecast(city)
    reply = ai_agent_reply(message, city, hours)
    return jsonify({"reply": reply})


if __name__ == "__main__":
    print("=" * 60)
    print("  SAANS - Smart Air Alert & Notification System")
    print("  Starting local server at http://127.0.0.1:5000")
    print("=" * 60)
    app.run(debug=True, port=5000)
