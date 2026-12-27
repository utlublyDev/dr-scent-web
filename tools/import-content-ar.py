#!/usr/bin/env python3
"""Import the Arabic twin of every imported content page.

WordPress exposes no language field over REST, but every page carries
`<link rel="alternate" hreflang="ar" href="…">` — that is the mapping. For each page we already
imported in English, follow its hreflang=ar URL, strip the site chrome (header / footer / nav /
scripts) and store the page body as `pages/<slug>.ar.json`.

Legal and policy copy is never machine-translated here: this pulls the Arabic text the brand
already wrote and published.

Usage: python3 tools/import-content-ar.py
"""
import html
import json
import os
import re
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = os.path.join(ROOT, "src", "content", "pages")
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore")


def text_of(fragment):
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", fragment, flags=re.S | re.I)
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s).replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def body_only(raw):
    """Drop header/footer/nav so menu items never leak into the copy."""
    s = re.sub(r"<header\b.*?</header>", " ", raw, flags=re.S | re.I)
    s = re.sub(r"<footer\b.*?</footer>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<nav\b.*?</nav>", " ", s, flags=re.S | re.I)
    # Elementor prints the site header/footer as widget areas too
    s = re.sub(r'<div[^>]+data-elementor-type="header".*?</div>\s*</div>', " ", s, flags=re.S | re.I)
    return s


# Elementor prints its "nothing here" notices inside the page body; they are not page copy.
BOILERPLATE = re.compile(
    r"(عذراً، هذا المنتج غير متوفر|هذا المنتج غير متوفر|لا توجد منتجات|لم يتم العثور على نتائج"
    r"|Sorry, this product is not available|No products were found|No products found"
    r"|Sorry, no products matched)",
    re.I,
)


def blocks(raw):
    out = []
    for m in re.finditer(r"<(h[1-4]|p|li|blockquote)\b[^>]*>(.*?)</\1>", raw, re.S | re.I):
        tag = m.group(1).lower()
        txt = text_of(m.group(2))
        if not txt or len(txt) < 2 or BOILERPLATE.search(txt):
            continue
        if tag.startswith("h"):
            out.append({"h": int(tag[1]), "t": txt})
        elif tag == "li":
            out.append({"li": txt})
        elif tag == "blockquote":
            out.append({"q": txt})
        else:
            out.append({"p": txt})
    return out


def main():
    done = 0
    for name in sorted(os.listdir(PAGES)):
        if not name.endswith(".json") or name.endswith(".ar.json"):
            continue
        slug = name[:-5]
        doc = json.load(open(os.path.join(PAGES, name), encoding="utf-8"))
        src = doc.get("source")
        if not src:
            continue
        try:
            en_html = get(src)
            alt = re.search(r'<link[^>]+hreflang=["\']ar["\'][^>]+href=["\']([^"\']+)["\']', en_html)
            if not alt:
                print(f"  {slug:18} — no Arabic alternate")
                continue
            ar_url = html.unescape(alt.group(1))
            ar_html = get(ar_url)
            body, imgs = blocks(body_only(ar_html)), None
            if not body:
                print(f"  {slug:18} — empty body at {ar_url}")
                continue
            title = next((b["t"] for b in body if "h" in b and b["h"] == 1), doc["title"])
            payload = {
                "slug": slug,
                "lang": "ar",
                "source": ar_url,
                "title": title,
                "modified": doc.get("modified"),
                "blocks": body,
                "images": [],
            }
            with open(os.path.join(PAGES, f"{slug}.ar.json"), "w", encoding="utf-8") as f:
                json.dump(payload, f, ensure_ascii=False, indent=1)
            print(f"  {slug:18} {len(body):3} blocks  ← {urllib.parse.unquote(ar_url)}")
            done += 1
            time.sleep(0.4)
        except Exception as e:  # noqa: BLE001
            print(f"  {slug:18} — {type(e).__name__}: {e}")
    # Site-wide notices (a disclaimer, a promo line) ride along inside Elementor page bodies and
    # then repeat on every page. Anything identical on three or more pages is chrome, not copy.
    files = sorted(f for f in os.listdir(PAGES) if f.endswith(".ar.json"))
    docs = {f: json.load(open(os.path.join(PAGES, f), encoding="utf-8")) for f in files}
    seen = {}
    for f, d in docs.items():
        for b in d["blocks"]:
            if "p" in b:
                seen.setdefault(b["p"], set()).add(f)
    shared = {t for t, pages in seen.items() if len(pages) >= 3}
    removed = 0
    for f, d in docs.items():
        before = len(d["blocks"])
        d["blocks"] = [b for b in d["blocks"] if not ("p" in b and b["p"] in shared)]
        removed += before - len(d["blocks"])
        json.dump(d, open(os.path.join(PAGES, f), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"dropped {removed} site-wide notice paragraphs ({len(shared)} distinct)")

    print(f"{done} Arabic pages imported")


if __name__ == "__main__":
    main()
