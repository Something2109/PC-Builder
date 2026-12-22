FROM alpine:3.22

RUN apk add --no-cache openssl

COPY --chmod=755 generate.sh /usr/local/bin/generate-mysql-certs

ENTRYPOINT ["generate-mysql-certs"]
