#!/usr/bin/env node
// Which `fields` strings actually return title/handle/thumbnail from /store/products?
import fs from "node:fs"
import path from "node:path"
import os from "node:os"

const BASE = "http://localhost:9000"
const envPath = "/Users/hossam/dr-scent-web/.env.local"
const env = Object.fromEntries(
  fs.readFileSync(envPath, "utf8").split("\n").filter(Boolean).map((l) => {
    const i = l.indexOf("=")
    return [l.slice(0, i), l.slice(i + 1)]
  })
)
const key = env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const regions = (await (await fetch(`${BASE}/store/regions`, { headers: { "x-publishable-api-key": key } })).json()).regions
const region = regions.find((r) => r.currency_code === "sar")

const variants = [
  "thumbnail,*variants.calculated_price",
  "*variants.calculated_price",
  "*variants.calculated_price,+title,+handle,+thumbnail",
  "",
]

for (const f of variants) {
  const url = `${BASE}/store/products?region_id=${region.id}&limit=1${f ? `&fields=${encodeURIComponent(f)}` : ""}`
  const res = await (await fetch(url, { headers: { "x-publishable-api-key": key } })).json()
  const p = res.products?.[0]
  console.log(`fields="${f || "(none)"}"`)
  console.log(`   keys: ${p ? Object.keys(p).join(",") : "none"}`)
  console.log(`   title=${JSON.stringify(p?.title)} handle=${JSON.stringify(p?.handle)} thumb=${p?.thumbnail ? "yes" : "no"}`)
}
