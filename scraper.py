"""Daily TTC ridership: yesterday's fare taps by mode, from TTC's own API.

ttc.com.ge's footer ("მგზავრობის რაოდენობა") is filled from https://ttc.com.ge/api/passengers — a JSON of the previous
day's validations by transport type, for every system on the fare card (Tbilisi, Batumi, Rustavi, Zugdidi …). Since
~2026-12-23 TTC answers only Georgian addresses, so from GitHub Actions the request goes through Urbanyx's TTC relay
(TTC_RELAY_URL + TTC_RELAY_KEY, GitHub secrets); without them it asks ttc.com.ge directly (works from Georgia or a VPN).

The answer carries no date: the site labels it "yesterday", and TTC swaps in the new day some time in the morning
(still the old figure at 03:05 Tbilisi, the new one by 13:15). So the day is taken from Tbilisi time:
  14:00 or later   → yesterday
  before 03:00     → the day before yesterday (the new figure isn't out yet)
  03:00–14:00      → unknown: nothing is saved
and a figure equal to the last one saved is never saved again under another date.

data/ttc_passengers.json      the four Tbilisi modes the site shows (bus, metro, minibus, cable = both cable cars)
data/ttc_passengers_all.json  every category of the answer, as given (other cities, lifts, …)
"""
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

DATA_FOLDER = "data"
DATA_FILE = os.path.join(DATA_FOLDER, "ttc_passengers.json")
ALL_FILE = os.path.join(DATA_FOLDER, "ttc_passengers_all.json")
TBILISI = timezone(timedelta(hours=4))   # Georgia keeps UTC+4 all year

# the site's own mapping (its footer script): category in the API → the field shown
MODES = {
    "bus": ["თბილისის ავტობუსი"],
    "metro": ["მეტრო"],
    "minibus": ["თბილისი მიკროავტობუსი"],
    "cable": ["საბაგირო", "საბაგირო მაღლივი"],
}


def fetch():
    relay = os.getenv("TTC_RELAY_URL", "").strip().rstrip("/")
    key = os.getenv("TTC_RELAY_KEY", "").strip()
    if relay and key:
        url, headers, via = f"{relay}/api/passengers", {"x-relay-key": key}, "the relay"
    else:
        url, headers, via = "https://ttc.com.ge/api/passengers", {}, "ttc.com.ge directly"
    headers.update({"Accept": "application/json", "User-Agent": "Mozilla/5.0"})
    print(f"Asking {via} for yesterday's figures")
    req = urllib.request.Request(url, headers=headers)
    last = None
    for attempt in range(3):   # the relay sleeps at night; its first answer can take a few seconds
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)["transactionsByTransportTypes"]
        except Exception as e:  # noqa: BLE001
            last = e
            print(f"  attempt {attempt + 1} failed: {e}")
    raise SystemExit(f"No answer from {via}: {last}")


def day_of_figures(now):
    """The day the current figures are for, by Tbilisi time — or None when it can't be told."""
    if now.hour >= 14:
        return (now - timedelta(days=1)).date()
    if now.hour < 3:
        return (now - timedelta(days=2)).date()
    return None


def load(path):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    return []


def save(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def main():
    os.makedirs(DATA_FOLDER, exist_ok=True)
    now = datetime.now(TBILISI)
    day = day_of_figures(now)
    if day is None:
        print(f"It's {now:%H:%M} in Tbilisi: TTC swaps in the new day's figure some time in the morning, so the day "
              "of the current one can't be told. Run after 14:00 Tbilisi time. Nothing saved.")
        return

    counts = fetch()
    entry = {"date": day.strftime("%d.%m.%Y"), "weekday": day.strftime("%A")}
    for field, names in MODES.items():
        values = [counts.get(n) for n in names]
        entry[field] = sum(v for v in values if isinstance(v, int)) if any(isinstance(v, int) for v in values) else None
    print(f"Figures for {entry['date']} ({entry['weekday']}): " +
          ", ".join(f"{k} {entry[k]}" for k in MODES))

    if not any(entry[k] for k in MODES):
        sys.exit("All values are 0 or missing — not saved.")

    data = load(DATA_FILE)
    if any(e.get("date") == entry["date"] for e in data):
        print(f"{entry['date']} is already saved. Nothing to do.")
        return
    if data and all(data[-1].get(k) == entry[k] for k in MODES):
        print(f"These are the same figures as {data[-1]['date']}: TTC hasn't published a new day yet. Not saved.")
        return

    data.append(entry)
    data.sort(key=lambda e: datetime.strptime(e["date"], "%d.%m.%Y"))
    save(DATA_FILE, data)

    every = load(ALL_FILE)
    if not any(e.get("date") == entry["date"] for e in every):
        every.append({"date": entry["date"], "weekday": entry["weekday"], "counts": counts})
        every.sort(key=lambda e: datetime.strptime(e["date"], "%d.%m.%Y"))
        save(ALL_FILE, every)

    print(f"Saved {entry['date']}. Total records: {len(data)}")


if __name__ == "__main__":
    main()
