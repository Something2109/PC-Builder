#!/bin/sh
# Creates the TLS certificates of the MySQL server, once.
#
# - /tls (mounted only in the mysql container): ca.pem, server-cert.pem, server-key.pem
# - /ca  (mounted read-only in the backend):    ca.pem, to verify the server certificate
#
# The private CA key stays in /tls/private and is only used to renew the server
# certificate, so ca.pem (trusted by the backend) never changes on renewal.
set -eu

TLS=/tls
CA_OUT=/ca
MYSQL_UID=${MYSQL_UID:-999}
# Host names the backend may connect with (MYSQL_HOST); checked by the TLS client
SERVER_NAMES=${MYSQL_CERT_HOSTS:-mysql,localhost}
CA_DAYS=3650
SERVER_DAYS=825
# Renew the server certificate when it expires within 30 days
RENEW_SECONDS=2592000

mkdir -p "$TLS/private" "$CA_OUT"

if [ ! -s "$TLS/private/ca-key.pem" ] || [ ! -s "$TLS/ca.pem" ]; then
  echo "Creating the MySQL certificate authority"
  openssl req -x509 -newkey rsa:4096 -nodes -sha256 -days "$CA_DAYS" \
    -subj "/CN=PC Builder MySQL CA" \
    -keyout "$TLS/private/ca-key.pem" -out "$TLS/ca.pem"
  # A new CA invalidates the old server certificate
  rm -f "$TLS/server-cert.pem"
fi

san=""
for name in $(echo "$SERVER_NAMES" | tr ',' ' '); do
  san="${san:+$san,}DNS:$name"
done
san="$san,IP:127.0.0.1"

if [ -s "$TLS/server-cert.pem" ] &&
  openssl verify -CAfile "$TLS/ca.pem" "$TLS/server-cert.pem" >/dev/null 2>&1 &&
  openssl x509 -in "$TLS/server-cert.pem" -noout -checkend "$RENEW_SECONDS" >/dev/null &&
  [ "$(cat "$TLS/private/server-san" 2>/dev/null)" = "$san" ]; then
  echo "The MySQL server certificate is valid, nothing to do"
else
  echo "Creating the MySQL server certificate for $san"
  openssl req -newkey rsa:2048 -nodes -sha256 -subj "/CN=mysql" \
    -keyout "$TLS/server-key.pem" -out "$TLS/private/server.csr"
  printf "subjectAltName=%s\nextendedKeyUsage=serverAuth\n" "$san" >"$TLS/private/server.ext"
  openssl x509 -req -sha256 -days "$SERVER_DAYS" -in "$TLS/private/server.csr" \
    -CA "$TLS/ca.pem" -CAkey "$TLS/private/ca-key.pem" -CAcreateserial \
    -extfile "$TLS/private/server.ext" -out "$TLS/server-cert.pem"
  echo "$san" >"$TLS/private/server-san"
  rm -f "$TLS/private/server.csr" "$TLS/private/server.ext"
fi

cp "$TLS/ca.pem" "$CA_OUT/ca.pem"

# MySQL runs as its own user and must read its key; nothing else may
chown -R "$MYSQL_UID:$MYSQL_UID" "$TLS"
chmod 700 "$TLS/private"
chmod 600 "$TLS/server-key.pem" "$TLS/private/"*
chmod 644 "$TLS/ca.pem" "$TLS/server-cert.pem" "$CA_OUT/ca.pem"
