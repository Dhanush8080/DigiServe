# SAANS — Smart Air Alert & Notification System

AI-powered PM2.5/PM10 forecasting, public health alerts, weather-coupling
analysis, and industrial emission recommendations. Built around the
**PS-1A: Air Quality Forecasting & Public Health Alert** problem statement,
aligned to SDG 3, 6, 7, 11, 12, 13, and 15.

## What's new in this version

- **Redesigned dashboard UI** — a sidebar-navigation, telemetry-style layout
  (inspired by the AERIS mockup you shared): sticky header, control strip
  with city/pollutant/horizon toggles, a forecast chart with a shaded
  uncertainty band and CPCB threshold line, an AI Forecast Summary panel
  (current / peak / min / momentum), an Early Warning panel, a
  Weather-to-Pollution Coupling panel, and an AI Explanation accordion.
- **Real weather simulation** — temperature, humidity, wind speed/direction,
  and boundary-layer (PBL) depth are now generated per hour, seeded the same
  way as the pollution forecast, and are what the "why is it peaking"
  explanations are actually computed from.
- **A smarter SAANS Assistant** — still fully local/rule-based (no API key),
  but it now answers a lot more: audience-specific health advice (kids,
  elderly, asthma/heart conditions, pregnancy), weather/boundary-layer
  drivers, forecast confidence (P90 band + exceedance probability),
  short-term momentum/trend, and live comparisons against another city
  ("compare Bengaluru to Mumbai") — on top of the original outdoor-safety,
  industrial, AQI-scale, and SDG answers.
- **CSV export** and a one-click **Brief** summary button on the dashboard.

## What's inside

- **One file, `app.py`** — Flask backend + the full HTML/CSS/JS frontend
  embedded as strings. No separate template or static folders needed.
- Terms & Conditions gate the user must accept before reaching the dashboard.
- A 24-hour PM2.5/PM10 forecast with an uncertainty band, AQI computed with
  real CPCB National AQI breakpoints (linear interpolation, worse-of-two-
  pollutants method).
- A color-coded public health alert / early-warning panel and an industrial
  emission recommendation panel (flags "Poor" or worse windows).
- A weather-to-pollution coupling panel (temperature, humidity, wind,
  boundary-layer depth) and an AI explanation accordion.
- An SDG alignment panel matching your submitted slide.
- The SAANS Assistant chat widget (bottom-right) — fully local, no external
  API key needed, so it works offline for a demo.

## How to run — step by step (Windows, Mac, or Linux)

1. **Install Python 3** if you don't already have it (3.8+ is fine).
   Check by opening a terminal and running:
   ```
   python --version
   ```
   If that errors on Windows, try `python3 --version` or `py --version`.

2. **Put `app.py` in its own folder** (e.g. `SAANS/app.py`). Nothing else
   is required in that folder.

3. **Open a terminal / Command Prompt in that folder.**
   - Windows: open the folder in File Explorer, click the address bar,
     type `cmd`, press Enter.
   - Mac: right-click the folder → "New Terminal at Folder" (or `cd` into it
     in Terminal).
   - Linux: open a terminal and `cd` into the folder.

4. **Install Flask** (one-time):
   ```
   pip install flask
   ```
   If `pip` isn't recognized, use:
   ```
   pip3 install flask
   ```
   or
   ```
   python -m pip install flask
   ```

5. **Run the app:**
   ```
   python app.py
   ```
   If `python` isn't recognized:
   ```
   python3 app.py
   ```
   or on Windows sometimes:
   ```
   py app.py
   ```

6. **You'll see:**
   ```
   ============================================================
     SAANS - Smart Air Alert & Notification System
     Starting local server at http://127.0.0.1:5000
   ============================================================
   ```

7. **Open your browser** and go to:
   ```
   http://127.0.0.1:5000
   ```
   Accept the terms, and you'll land on the dashboard.

8. **To stop the server**, go back to the terminal window and press
   `Ctrl+C`.

### Quick copy-paste (Windows Command Prompt)
```
cd path\to\SAANS
pip install flask
python app.py
```

### Quick copy-paste (Mac/Linux Terminal)
```
cd path/to/SAANS
pip3 install flask
python3 app.py
```

## Important — say this to judges

The forecast **and** weather numbers are **simulated**, seeded per city and
day so they stay stable across refreshes but are not live sensor readings.
This is stated in the Terms page, the dashboard's demo watermark banner, and
the header pill. Being upfront about this matches how your own project docs
describe the backtest figures — present impact numbers as scenarios, not
measured results.

## Wiring in real data later

Replace `generate_forecast()` in `app.py` with a real HTTP call to a CPCB,
IMD, or OpenAQ API, keeping the response shape (`hour`, `label`, `pm25`,
`pm10`, `pm25_low`, `pm25_high`, `aqi`, `category`, `color`, `temp`,
`humidity`, `wind_speed`, `wind_dir`, `pbl`) the same — everything
downstream (AQI math, alerts, uncertainty, weather panel, the chat
assistant) will keep working unchanged.

## Customizing

- **Add a city:** add an entry to the `CITIES` dict in `app.py` (includes a
  `zone_name` used in the industrial recommendation text).
- **Change the AQI breakpoints:** edit `PM25_BREAKPOINTS` / `PM10_BREAKPOINTS`
  — verify these against the latest official CPCB notification before any
  real-world use.
- **Make the AI agent smarter still:** `ai_agent_reply()` is a keyword
  router with ~15 intents. You can add more, or point it at a real LLM API
  if you want free-form conversation (just don't hardcode an API key in the
  file you share).
