#!/bin/bash
# Probe the Medusa v2 customer-auth flow end to end, printing only status codes and booleans so a
# JWT never round-trips through the shell or tool output (tokens get redacted, which silently
# corrupts a copied value).
set -u
B="http://[::1]:9000"
KEY=$(grep PUBLISHABLE_KEY "$HOME/dr-scent-web/.env.local" | cut -d= -f2-)
H=(-H "x-publishable-api-key: $KEY" -H 'content-type: application/json')
EMAIL="probe.$RANDOM@dr-scent.test"
PASS="ProbePass123!"

code() { curl -s -o /tmp/authprobe.body -w '%{http_code}' "$@"; }

echo "1) register identity  $(code -X POST "$B/auth/customer/emailpass/register" "${H[@]}" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
TOK=$(jq -r '.token // empty' /tmp/authprobe.body)
echo "   token chars: ${#TOK}"

echo "2) create customer    $(code -X POST "$B/store/customers" "${H[@]}" -H "authorization: Bearer $TOK" -d "{\"email\":\"$EMAIL\",\"first_name\":\"Probe\",\"last_name\":\"User\"}")"
jq -c '{id: (.customer.id // .id // null), email: (.customer.email // .email // null), message: (.message // null)}' /tmp/authprobe.body 2>/dev/null

echo "3) login              $(code -X POST "$B/auth/customer/emailpass" "${H[@]}" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
TOK2=$(jq -r '.token // empty' /tmp/authprobe.body)
echo "   token chars: ${#TOK2}"

echo "4) me                 $(code "$B/store/customers/me" "${H[@]}" -H "authorization: Bearer $TOK2")"
jq -c '{id: (.customer.id // null), email: (.customer.email // null), message: (.message // null)}' /tmp/authprobe.body 2>/dev/null

echo "5) orders             $(code "$B/store/orders?limit=3" "${H[@]}" -H "authorization: Bearer $TOK2")"
jq -c '{count: ((.orders // []) | length), message: (.message // null)}' /tmp/authprobe.body 2>/dev/null

echo "6) wrong password     $(code -X POST "$B/auth/customer/emailpass" "${H[@]}" -d "{\"email\":\"$EMAIL\",\"password\":\"nope\"}")"
jq -c '{message: (.message // null)}' /tmp/authprobe.body 2>/dev/null
