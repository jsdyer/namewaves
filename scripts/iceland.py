"""Pair a fixed Statistics Iceland birth cohort with the same Canadian year."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from capture import ROOT, write_json


def parse(doc, sex, year):
    label = {"F": "Female", "M": "Male"}[sex] + f" names born in {year} by Rank and Unit"
    if doc["label"] != label or doc["id"] != ["Rank", "Unit"]:
        raise ValueError("Check the Icelandic name table, sex and birth year")
    rows = doc["dimension"]["Rank"]["category"]
    units = doc["dimension"]["Unit"]["category"]
    size = len(rows["index"])
    if (doc["size"] != [size, 2] or len(doc["value"]) != size * 2
            or units["index"] != {"0": 0, "1": 1}
            or units["label"]["0"] not in ("Numer", "Number")
            or units["label"]["1"] != "Frequency" or size < 50):
        raise ValueError("Check Icelandic counts and units")
    result, seen = [], set()
    for code, position in sorted(rows["index"].items(), key=lambda item: item[1]):
        # Parentheses refer to the preceding year, and never to a second name.
        match = re.fullmatch(r"(\d+(?:-\d+)?) (.+) \((\d+(?:-\d+)?)\)", rows["label"][code])
        count = doc["value"][2 * position]
        if (not match or type(count) is not int or count <= 0 or position != len(result)
                or (result and count > result[-1]["count"])):
            raise ValueError("Check Icelandic position and count")
        rank, group, previous = match.groups()
        for spelling in group.split("/"):
            if not spelling or spelling in seen:
                raise ValueError("Duplicate or incomplete spelling group")
            seen.add(spelling)
        result.append(dict(rank=rank, group=group, previous=previous, count=count))
    for item in result:
        first = 1 + sum(a["count"] > item["count"] for a in result)
        last = sum(a["count"] >= item["count"] for a in result)
        if item["rank"] != (str(first) if first == last else f"{first}-{last}"):
            raise ValueError("Incomplete tie in Icelandic list")
    return result


def fetch(url):
    query = {"query": [{"code": field, "selection": {"filter": "all", "values": ["*"]}}
                       for field in ("Rank", "Unit")], "response": {"format": "json-stat2"}}
    req = Request(url, data=json.dumps(query).encode(), headers={
        "User-Agent": "CoolCode.ca (https://coolcode.ca/namewaves/)", "Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=45) as response:
            return json.load(response)
    except HTTPError as error:
        if error.code != 429:
            raise
        wait = int(error.headers.get("Retry-After", "30"))
        if wait > 90:
            raise
        time.sleep(max(30, wait))
        with urlopen(req, timeout=45) as response:
            return json.load(response)


def collect(cfg):
    cache = os.environ.get("COOLCODE_SOURCE_CACHE")
    result = {"year": cfg["year"]}
    for sex in ("M", "F"):
        url = cfg["endpoints"][sex]
        if cache:
            data = json.loads((Path(cache) / (url.rsplit("/", 1)[1] + ".data.json")).read_text())
        else:
            if sex == "F":
                time.sleep(12)
            data = fetch(url)
        result[sex] = parse(data, sex, cfg["year"])
    result["checked"] = datetime.now(timezone.utc).date().isoformat()
    return result


def stage_iceland(stage, cfg):
    # A temporary failure at this historical source must not block Canada's
    # current monthly update. Keep the original check date on a retained pair.
    try:
        result = collect(cfg)
    except (OSError, ValueError, KeyError, IndexError, TypeError) as error:
        if os.environ.get("COOLCODE_SOURCE_CACHE"):
            raise
        result = json.loads((ROOT / "web/data/iceland.json").read_text())
        if result["year"] != cfg["year"] or not all(result.get(s) for s in ("M", "F")):
            raise
        print(f"::warning::Retained Statistics Iceland lists checked {result['checked']} ({type(error).__name__})")
    write_json(stage / "iceland.json", result)


def canadian_index(directory, year):
    """Read only the selected Canadian year and retain the history shard key."""
    output = {"M": [], "F": []}
    for path in sorted((directory / "names").glob("*.json")):
        for name, rows in json.loads(path.read_text()).items():
            for sex in ("M", "F"):
                for date, count, rank in rows.get("canada/" + sex, []):
                    if date == year:
                        if not all(type(x) is int and x > 0 for x in (count, rank)):
                            raise ValueError("Missing rank or frequency")
                        output[sex].append([name, count, rank, path.stem])
    for records in output.values():
        records.sort(key=lambda r: (r[2], r[0]))
        if not records or records[0][2] != 1:
            raise ValueError("Canadian comparison year unavailable")
    return output


if __name__ == "__main__":
    source = json.loads((ROOT / "web/config.json").read_text())["iceland"]
    write_json(ROOT / "web/data/iceland.json", collect(source))
