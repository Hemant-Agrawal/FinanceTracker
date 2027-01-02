---
title: 'HTTPS and a domain'
description: 'Open the app safely from anywhere, with a reverse proxy such as Caddy or Nginx.'
---

Without HTTPS, passwords and card details travel unencrypted. You need HTTPS as soon as anyone opens the app from another device. Some parts only work with it: adding money without a connection, and Claude on the web and phone.

A **reverse proxy** receives visitors, takes care of the certificate, and passes them on to the app.

## 1. Point a domain at your server

At your domain provider, add a record such as `money.example.com` with your server's public address. Ports 80 and 443 must reach the server.

## 2. Change `.env`

```ini
APP_URL=https://money.example.com
TRUST_PROXY=1
```

In `docker-compose.yml`, change `7227:3000` to `127.0.0.1:7227:3000`, so that nobody gets around the proxy. Leave it if the proxy runs on another computer. Then run:

```bash
docker compose up -d
```

The app then uses secure cookies by itself.

## 3. Set up the proxy

### Caddy

Caddy gets and renews the certificate on its own. This is the whole `Caddyfile`:

```text
money.example.com {
  reverse_proxy 127.0.0.1:7227
}
```

### Nginx

Get a certificate first, for example with Certbot. Then:

```nginx
server {
  listen 443 ssl;
  server_name money.example.com;
  ssl_certificate /etc/letsencrypt/live/money.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/money.example.com/privkey.pem;

  # Large statements are sent in one go.
  client_max_body_size 10m;
  # Reading a file with AI can take a while.
  proxy_read_timeout 300s;

  location / {
    proxy_pass http://127.0.0.1:7227;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

:::note[Is the proxy in Docker too?]
Then `127.0.0.1` means the proxy's own container, and it cannot reach the app that way. Put both in one Docker network, and use `richebutler_server:3000` as the address.
:::

## Straight to the server at home

The app for Android and iOS can use a second address in your home network, such as `192.168.1.20:7227`. It then works at home even when your internet connection is down. Open the menu of the app while you are at home, choose **Home network**, and type that address. In app versions after 0.3.0 it is under **Settings**, **This device**. The browser still needs the one in `APP_URL`.

- The port has to be open in your home network. Leave `7227:3000` in `docker-compose.yml` as it is, instead of adding `127.0.0.1`. Never forward that port in your router.
- Without HTTPS at that address, others in your home network could read your login and your money data.
- The app checks that it really is your server before it sends your login there. In other networks it uses the usual address.

## Open to the internet?

Then strangers can try it too. [Attacks](../../server/attacks/) says what the app does about that, and what only a service in front of it can.

## Only for yourself

You do not have to open your server to the internet. With a VPN such as WireGuard or Tailscale, your phone reaches it as if you were at home. [Bank messages](../../money/bank-messages/) work that way too. Claude on the web does not, because it comes from the internet.

## Check it

Open your address. If the page opens but signing in fails, `APP_URL` is not exactly what is in the browser. With `APP_URL` set, signing in no longer works at the old address. More under [Troubleshooting](../../server/troubleshooting/).
