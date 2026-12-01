#!/usr/bin/env bash
# Creates a self-signed certificate so the app can be opened from your phone
# over https. HTTPS is required: phone browsers only allow "share a file to
# WhatsApp" on a secure page.
#
#   ./scripts/make-cert.sh              # auto-detect this PC's WiFi IP
#   ./scripts/make-cert.sh 192.168.1.50 # or give the IP yourself
set -euo pipefail
cd "$(dirname "$0")/.."

IP="${1:-$(ip route get 1.1.1.1 2>/dev/null | grep -oP 'src \K[\d.]+' | head -1)}"
if [ -z "${IP:-}" ]; then
  echo "Could not find this PC's network IP."
  echo "Find it with:  ip addr    then run:  ./scripts/make-cert.sh <that-ip>"
  exit 1
fi

mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
  -keyout certs/key.pem -out certs/cert.pem \
  -subj "/CN=$IP" \
  -addext "subjectAltName=IP:$IP,IP:127.0.0.1,DNS:localhost" \
  >/dev/null 2>&1

chmod 600 certs/key.pem
echo "Certificate created for $IP (valid 825 days)."
echo
echo "  1. Start the app:   npm run dev:phone"
echo "  2. On your phone:   https://$IP:8788"
echo "     (phone must be on the same WiFi as this PC)"
