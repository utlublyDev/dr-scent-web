#!/usr/bin/env python3
"""Import dr-scent.com blog posts (WP REST API) into src/content/posts.json.

Arabic-language posts (slugs containing Arabic characters) are skipped: legal and editorial copy
must stay in the language the brand wrote it in, and the storefront's Arabic UI is a separate pass.

Usage: python3 tools/import-blog.py
"""

import html, json, os, re, urllib.request
API="https://dr-scent.com/wp-json/wp/v2"
OUT="/Users/hossam/dr-scent-web/src/content"
UA={"User-Agent":"Mozilla/5.0 Chrome/120"}
def get(u):
    return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read().decode("utf-8","ignore"))
def text_of(f):
    s=re.sub(r"<(script|style)[^>]*>.*?</\1>"," ",f,flags=re.S|re.I)
    s=re.sub(r"<br\s*/?>"," ",s,flags=re.I); s=re.sub(r"<[^>]+>"," ",s)
    return re.sub(r"\s+"," ",html.unescape(s).replace("\xa0"," ")).strip()
def blocks(raw):
    out=[]
    for m in re.finditer(r"<(h[1-4]|p|li|blockquote)\b[^>]*>(.*?)</\1>", raw, re.S|re.I):
        tag=m.group(1).lower(); t=text_of(m.group(2))
        if not t or len(t)<2: continue
        if tag.startswith("h"): out.append({"h":int(tag[1]),"t":t})
        elif tag=="li": out.append({"li":t})
        elif tag=="blockquote": out.append({"q":t})
        else: out.append({"p":t})
    return out

posts=[]; page=1
while True:
    batch=get(f"{API}/posts?per_page=50&page={page}&_fields=slug,title,date,excerpt,content,link")
    if not batch: break
    for p in batch:
        title=text_of(p["title"]["rendered"])
        if not title: continue
        posts.append({
            "slug": p["slug"],
            "title": title,
            "date": p["date"][:10],
            "excerpt": text_of(p["excerpt"]["rendered"])[:220],
            "source": p["link"],
            "blocks": blocks(p["content"]["rendered"]),
        })
    print("page", page, "->", len(posts))
    if len(batch)<50: break
    page+=1

# arabic posts live under /ar/ slugs — drop nothing, but keep the EN set (slugs without arabic chars)
en=[p for p in posts if not re.search(r"[\u0600-\u06FF]", p["slug"])]
json.dump(en, open(os.path.join(OUT,"posts.json"),"w"), ensure_ascii=False, indent=1)
print("EN posts:", len(en), "of", len(posts))
print("sample:", [ (p["slug"][:40], len(p["blocks"])) for p in en[:5] ])
