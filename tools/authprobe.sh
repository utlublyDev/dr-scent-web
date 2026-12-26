#!/bin/bash
# Prove the Medusa customer-auth + order-history flow end to end WITHOUT the token ever
# leaving this process (tool output redaction would otherwise corrupt it).
set -u
B="http://[::1]:9000"
KEY=$(grep PUBLISHABLE_KEY "$HOME/dr-scent-web/.env.local" | cut -d= -f2-)
J=(-s -m 15 -H "x-publishable-api-key: $KEY" -H 'content-type: application/json')
EMAIL="${1:-auth.test@dr-scent.test}"
PASS="${2:-TestPass123!}"

tok() { curl "${J[@]}" -X POST "$B/auth/customer/emailpass" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}" | jq -r .token; }

T=$(tok)
echo "login: ${#T} chars"
echo -n "me: "
curl "${J[@]}" "$B/store/customers/me" -H "authorization: Bearer $T" | jq -c '{id, email, has_account: (.has_account // null)}'
echo -n "register->customer: "
RT=$(curl "${J[@]}" -X POST "$B/auth/customer/emailpass/register" -d "{\"email\":\"probe.$RANDOM@dr-scent.test\",\"password\":\"TestPass123!\"}" | jq -r .token)
NEW="probe.$RANDOM@dr-scent.test"
echo -n "(new identity ${#RT} chars) "
curl "${J[@]}" -X POST "$B/store/customers" -H "authorization: Bearer $RT" -d "{\"email\":\"$NEW\",\"first_name\":\"Probe\",\"last_name\":\"User\"}" | jq -c '{id, email}'
echo -n "orders for $EMAIL: "
curl "${J[@]}" "$B/store/orders?limit=5&fields=id,display_id,total,status,created_at" -H "authorization: Bearer $T" | jq -c '{count: (.orders|length), first: (.orders[0] // null)}'
echo -n "cart->customer link test: "
curl "${J[@]}" "$B/store/customers/me/addresses" -H "authorization: Bearer $T" | jq -c '{addresses: (.addresses|length)}'
