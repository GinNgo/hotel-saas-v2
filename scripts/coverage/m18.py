"""Aggregate the three Coverlet reports from one Release build per M18 (week 10)."""
import argparse
import hashlib
import re
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

SCOPES = {
    "Booking": ("Application/Reservations/", "Application/Public/", "Domain/Entities/Reservation"),
    "Pricing": ("Application/Pricing/", "Application/Quotes/", "Application/Promotions/"),
    "Payments": ("Application/Payments/", "Application/Invoices/", "Application/CashierShifts/"),
    "Isolation": ("WebApi/Middleware/TenantPropertyContext", "WebApi/Authorization/",
                  "Infrastructure/Persistence/Interceptors/TenantProperty",
                  "Application/Staff/", "Application/SupportGrants/"),
}


def conditions(line):
    """Recover integer counts using Coverlet's exact line denominator, including switch arms."""
    if line.get("branch") != "True":
        return
    hits, total = map(int, re.search(r"\((\d+)/(\d+)\)", line.attrib["condition-coverage"]).groups())
    entries = line.findall("conditions/condition")
    jumps = sum(c.get("type") == "jump" for c in entries)
    if len(entries) - jumps > 1:
        raise ValueError("Ambiguous multiple switches on the same line")
    for entry in entries:
        size = 2 if entry.get("type") == "jump" else total - 2 * jumps
        covered = round(float(entry.attrib["coverage"].rstrip("%")) * size / 100)
        hits -= covered
        yield (entry.attrib["number"], entry.attrib["type"]), (covered, size)
    if hits or not entries or (jumps == len(entries) and total != jumps * 2):
        raise ValueError(f"Unexpected condition data at line {line.get('number')}")


def aggregate(directory):
    # TRX can include an identical In/<host> copy of each GUID attachment.
    reports = {}
    for file in sorted(directory.rglob("coverage.cobertura.xml")):
        reports.setdefault(hashlib.sha256(file.read_bytes()).digest(), file)
    if len(reports) != 3:
        raise ValueError(f"Expected 3 reports from one run, found {len(reports)} in {directory}")
    lines, branches = defaultdict(dict), defaultdict(dict)
    for report in reports.values():
        root = ET.parse(report)
        source = root.findtext("sources/source", "").replace("\\", "/").rstrip("/")
        for cls in root.iter("class"):
            path = cls.attrib["filename"].replace("\\", "/")
            path = (source + "/" + path).rsplit("/HotelSaas.", 1)[-1]
            if not any(path.startswith(paths) for paths in SCOPES.values()):
                continue
            for line in cls.findall("lines/line"):
                number = int(line.attrib["number"])
                lines[path][number] = lines[path].get(number, False) or int(line.attrib["hits"]) > 0
                for cond, (covered, size) in conditions(line):
                    # Cobertura loses individual arm identities. Take the maximum for
                    # each IL condition, never add overlapping hits from two suites.
                    key = (number, cls.attrib["name"], cond)
                    previous, old_size = branches[path].get(key, (0, size))
                    if old_size != size:
                        raise ValueError(f"Incompatible builds at {path}:{number}")
                    branches[path][key] = max(previous, covered), size
    return lines, branches


def estimate(baseline, extra):
    """Require an identical M18 source and IL map before estimating across test runs."""
    lines, branches = baseline
    new_lines, new_branches = extra
    if lines.keys() != new_lines.keys() or branches.keys() != new_branches.keys():
        raise ValueError("M18 file sets differ")
    for path, numbers in lines.items():
        if numbers.keys() != new_lines[path].keys() or branches[path].keys() != new_branches[path].keys():
            raise ValueError(f"Incompatible line or IL map at {path}")
        for n in numbers:
            numbers[n] |= new_lines[path][n]
        for key, (hits, total) in branches[path].items():
            more, size = new_branches[path][key]
            if size != total:
                raise ValueError(f"Incompatible condition at {path}:{key}")
            branches[path][key] = max(hits, more), total
    return lines, branches


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--estimate-with", type=Path, help="Supplementary reports for the same production code")
    parser.add_argument("--details", action="store_true", help="List files by missed branch count")
    args = parser.parse_args()
    lines, branches = aggregate(args.directory)
    if args.estimate_with:
        lines, branches = estimate((lines, branches), aggregate(args.estimate_with))
        print("ESTIMATE across runs on identical M18 maps. A full CI rerun is required for sign-off.")
    for name, prefixes in [*SCOPES.items(), ("M18", ("",))]:
        files = [p for p in lines if p.startswith(prefixes)]
        valid = sum(len(lines[p]) for p in files)
        hits = sum(sum(lines[p].values()) for p in files)
        covered = sum(c for p in files for c, _ in branches[p].values())
        total = sum(n for p in files for _, n in branches[p].values())
        if not valid or not total:
            raise ValueError(f"Missing coverage for {name}")
        print(f"{name:10} {len(files):3} files   lines {hits}/{valid} ({hits/valid:.2%})"
              f"   branches {covered}/{total} ({covered/total:.2%})")
        if args.details and name != "M18":
            misses = [(sum(n-c for c, n in branches[p].values()), p) for p in files]
            for count, path in sorted(misses, reverse=True):
                if count:
                    missing = sorted({k[0] for k, (c, n) in branches[path].items() if c < n})
                    print(f"  {count:4}  {path}  {','.join(map(str, missing))}")


if __name__ == "__main__":
    main()
