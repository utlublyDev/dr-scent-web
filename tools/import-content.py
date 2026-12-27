#!/usr/bin/env python3
"""Import the live dr-scent.com (WooCommerce/Elementor) content pages into JSON.

The storefront serves these pages from local JSON so no request hits the WordPress site at
runtime. Only blocks that carry meaning are kept: headings, paragraphs, list items and images.

Usage: python3 tools/import-content.py
"""
import html
import json
import os
import re
import urllib.request

API = "https://dr-scent.com/wp-json/wp/v2"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "content")

# our route  <-  wordpress slug
PAGES = {
    "about-us": "about",
    "contact-us": "contact",
    "faq": "faq",
    "delivery-policy": "delivery",
    "payment-policy": "payment",
    "cancel-return-refund-policy": "returns",
    "privacy-policy": "privacy",
    "terms-and-condition": "terms",
    "dr-scent-membership": "membership",
    "membership-terms-conditions": "membership-terms",
    "cancel-order": "cancel-order",
    "scent-solutions": "scent-solutions",
    "franchise": "franchise",
    "rentals": "rentals",
    "partnerships": "partnerships",
}

UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"}


def get_json(url):
    req = urllib.request.Request(url, headers=UA)
    return json.loads(urllib.request.urlopen(req, timeout=45).read().decode("utf-8", "ignore"))


def text_of(fragment):
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", fragment, flags=re.S | re.I)
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    s = s.replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def blocks(raw):
    """Elementor markup -> a flat list of semantic blocks."""
    out = []
    for m in re.finditer(r"<(h[1-4]|p|li|blockquote)\b[^>]*>(.*?)</\1>", raw, re.S | re.I):
        tag = m.group(1).lower()
        txt = text_of(m.group(2))
        if not txt or len(txt) < 2:
            continue
        if tag.startswith("h"):
            out.append({"h": int(tag[1]), "t": txt})
        elif tag == "li":
            out.append({"li": txt})
        elif tag == "blockquote":
            out.append({"q": txt})
        else:
            out.append({"p": txt})
    # images that sit inside the page content
    imgs = re.findall(r'<img[^>]+src="([^"]+)"[^>]*>', raw)
    keep = [u for u in imgs if "/wp-content/uploads/" in u and not re.search(r"(logo|icon|favicon)", u, re.I)]
    return out, keep[:6]


def main():
    os.makedirs(os.path.join(OUT, "pages"), exist_ok=True)
    index = []
    for slug, route in PAGES.items():
        data = get_json(f"{API}/pages?slug={slug}&_fields=slug,title,link,modified,content")
        if not data:
            print(f"  !! {slug}: not found")
            continue
        page = data[0]
        body, imgs = blocks(page["content"]["rendered"])
        # first heading is the page title; drop duplicates of it
        title = text_of(page["title"]["rendered"])
        payload = {
            "slug": route,
            "source": page["link"],
            "title": title,
            "modified": page.get("modified"),
            "blocks": body,
            "images": imgs,
        }
        with open(os.path.join(OUT, "pages", f"{route}.json"), "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=1)
        index.append({"slug": route, "title": title, "blocks": len(body), "source": page["link"]})
        print(f"  {route:18} {len(body):3} blocks  ← {slug}")

    with open(os.path.join(OUT, "pages.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=1)
    print(f"{len(index)} pages imported")


if __name__ == "__main__":
    main()
