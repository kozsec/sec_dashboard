from data_store import append_records
import os
import json
import requests
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime


RSS_FEEDS = {
    "Guidance": "https://www.ncsc.gov.uk/api/1/services/v1/guidance-rss-feed.xml",
    "News": "https://www.ncsc.gov.uk/api/1/services/v1/news-rss-feed.xml",
    "Threat Report": "https://www.ncsc.gov.uk/api/1/services/v1/report-rss-feed.xml",
    "Blog": "https://www.ncsc.gov.uk/api/1/services/v1/blog-post-rss-feed.xml",
}

OUTPUT_DIR = "data"

def fetch_ncsc(url):
    headers = {
        "User-Agent": "SecurityWatch/1.0"
    }

    response = requests.get(url, headers=headers, timeout=30)
    response.raise_for_status()

    return response.content


def parse_date(date_string):
    if not date_string:
        return "", ""

    try:
        dt = parsedate_to_datetime(date_string)

        dt = dt.astimezone()

        return (
            dt.strftime("%Y-%m-%d"),
            dt.strftime("%H:%M")
        )

    except Exception:
        return "", ""




def parse_rss(xml_data, category):
    root = ET.fromstring(xml_data)

    articles = []

    for item in root.findall(".//item"):

        title = item.findtext("title", default="").strip()
        link = item.findtext("link", default="").strip()
        pub_date = item.findtext("pubDate", default="").strip()

        if not title or not link:
            continue

        date, time = parse_date(pub_date)
        if date != datetime.now().strftime("%Y-%m-%d"):
            continue

        article = {
            "source": "海外",
            "date": date,
            "time": time,
            "organization": "NCSC",
            "identifier": None,
            "title": title,
            "url": link
        }

        articles.append(article)

    return articles


def save_json(articles):
    added = append_records("feed", articles)
    print(f"NCSC: {added}件追加")

def main():

    all_articles = []

    for category, rss_url in RSS_FEEDS.items():

        print(f"NCSC {category}取得中...")

        try:
            xml_data = fetch_ncsc(rss_url)

            articles = parse_rss(
                xml_data,
                category
            )

            print(f"  {len(articles)}件取得")

            all_articles.extend(articles)

        except Exception as e:
            print(f"  エラー: {e}")

    save_json(all_articles)


if __name__ == "__main__":
    main()
