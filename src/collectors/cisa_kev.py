from data_store import append_records, load_records, save_records
import json
import os
import requests
from datetime import datetime

# -- Variable

CISA_KEV_URL = (
    "https://www.cisa.gov/sites/default/files/feeds/"
    "known_exploited_vulnerabilities.json"
)

HEADERS = {
    "User-Agent": "Mozilla/5.0"
}

# -- Variable for Test
TEST_DATE = None
# TEST_DATE = "2026-08-03"


# -- Get CISA KEV data
def fetch_cisa_kev():

    response = requests.get(
        CISA_KEV_URL,
        timeout=30,
        headers=HEADERS
    )

    response.raise_for_status()

    data = response.json()

    # TEST ot not
    if TEST_DATE:
        target_date = TEST_DATE
    else:
        target_date = datetime.now().strftime("%Y-%m-%d")

    vulnerabilities = []

    for item in data.get("vulnerabilities", []):

        if item.get("dateAdded") != target_date:
            continue

        vulnerability = {
            "source": "CISA KEV",
            "date": item.get("dateAdded"),
            "time": None,
            "organization": item.get("vendorProject"),
            "product": item.get("product"),
            "identifier": item.get("cveID"),
            "title": item.get("vulnerabilityName"),
            "url": (
                "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
                f"?search={item.get('cveID')}"
                "&field_cve="
                "&sort_by=field_date_added"
            )
        }

        vulnerabilities.append(vulnerability)

    print(
        f"CISA KEV vulnerabilities: "
        f"{len(vulnerabilities)}"
    )

    # Output(feed)
    save_json(vulnerabilities)

    # Output(vuln)
    save_vulnerabilities_json(
        vulnerabilities
    )

    return vulnerabilities


# -- Save(Feed)
def save_json(data):
    added = append_records("feed", data)
    print(f"New CISA KEV feed records: {added}")

def save_vulnerabilities_json(data):
    existing_records = load_records("vulnerabilities")
    existing_by_cve = {
        item.get("cve"): item
        for item in existing_records
        if item.get("cve")
    }

    for item in data:
        date_added = item.get("date")
        published = (
            datetime.strptime(date_added, "%Y-%m-%d").strftime("%Y/%m/%d")
            if date_added else None
        )
        cve = item.get("identifier")
        if not cve:
            continue

        if cve in existing_by_cve:
            record = existing_by_cve[cve]
            record["kev"] = "あり"
            if not record.get("published"):
                record["published"] = published
            if not record.get("last_update"):
                record["last_update"] = published
            continue

        record = {
            "cve": cve,
            "company": item.get("organization"),
            "product": None,
            "title": item.get("title"),
            "kev": "あり",
            "epss_current": None,
            "cvss": None,
            "cvss_vector": None,
            "published": published,
            "last_update": published,
        }
        existing_records.append(record)
        existing_by_cve[cve] = record

    save_records("vulnerabilities", existing_records)
    print(f"Vulnerability records saved: {len(existing_records)}")

if __name__ == "__main__":

    vulnerabilities = fetch_cisa_kev()
