---
title: 'Attacks'
description: 'What the app does against floods, guessing and break-ins, and how to protect a server that is open to the internet.'
---

## The safest server is one nobody can reach

If only you and your family use it, do not open it to the internet at all. With a VPN such as Tailscale or WireGuard, your phones reach it from anywhere, and an attacker finds nothing to attack. See [Only for yourself](../../server/https/#only-for-yourself).

## What the app does by itself

| Attack                                   | What happens                                                                                                                                                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Too many requests from one place         | More than 1,200 a minute are refused. A home network counts as one visitor. Change it with [`REQUESTS_PER_MINUTE`](../../server/settings/#who-can-open-it)           |
| Guessing a password from one place       | 5 tries a minute                                                                                                                                                     |
| Guessing it from thousands of places     | After 50 wrong ones in an hour, new devices have to wait, up to an hour. The person is told. Where they are logged in already, and with a passkey, they still get in |
| Guessing two-factor codes                | Ten wrong ones lock the login for 15 minutes                                                                                                                         |
| Trying made-up invite or reset links     | 20 tries a minute, and the links are far too long to guess                                                                                                           |
| Filling the memory with large files      | Only someone who is logged in can send more than 100 KB                                                                                                              |
| Sending very slowly to block connections | The connection is closed                                                                                                                                             |

What it does against break-ins and other websites is under [Security](../../server/security/).

## What no app can do

In a large attack (DDoS), thousands of computers send so much that your internet line is full. Whatever runs on your server never gets to see the good requests between them. Only a service in front of your line can filter that.

### Cloudflare Tunnel

It is free, and also hides the address of your home. You need a domain that uses Cloudflare. **The price is privacy:** Cloudflare opens the encryption to do its work, so it could read what passes through, also passwords and card details. If you do not want that, use a VPN.

1. In Cloudflare, under **Networking**, **Tunnels**, create a tunnel and copy its token.
2. Add the token to `.env`, and change these lines there:

   ```ini
   TUNNEL_TOKEN=paste-it-here
   APP_URL=https://money.example.com
   TRUST_PROXY=1
   ```

3. Add this to `docker-compose.override.yml`, under `services:`

   ```yaml
   cloudflared:
     image: cloudflare/cloudflared:latest
     restart: unless-stopped
     command: tunnel --no-autoupdate run
     environment:
       TUNNEL_TOKEN: ${TUNNEL_TOKEN}
   ```

4. In `docker-compose.yml`, change `7227:3000` to `127.0.0.1:7227:3000`, and run `docker compose up -d`.
5. In the tunnel, add a **Published application** with your domain, and `http://richebutler_server:3000` as the **Service URL**.
6. Close ports 80 and 443 in your router. The tunnel needs none.

During an attack, turn on **Under Attack Mode** in Cloudflare. It checks each browser first. Bank messages and AI assistants are no browsers, so they stop working until you turn it off.

## If you open ports yourself

- [ ] Only ports 80 and 443 lead to the server, and only to the [reverse proxy](../../server/https/).
- [ ] The port of the app starts with `127.0.0.1:`. Docker opens ports past firewalls such as `ufw`, so a rule there is not enough.
- [ ] `TRUST_PROXY` is exactly the number of proxies. Too low, and all visitors share one limit. Too high, and an attacker can pretend to be someone else each time.
- [ ] Everyone uses [two-factor codes or a passkey](../../server/security/#what-you-have-to-do).
- [ ] The containers are [locked down](../../server/security/#lock-it-down-further).

## If you think someone got in

1. Take the server off the internet: stop the tunnel or close the ports.
2. Change your password. That logs out every other device. Look at your passkeys too.
3. Remove keys you do not know, under **AI assistants**, **Bank messages** and **Access for other programs**.
4. Look at the [History](../../together/history/) of each space.
5. If someone could read files on the server, [change `APP_SECRET`](../../server/change-secret/), the database password and the keys of S3 and email too. Tell your bank about saved cards.
