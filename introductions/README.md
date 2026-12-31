# Introductions

A small service that helps two browsers find each other, for the Runaway Anchor VR rooms and The Meadows. It runs on Cloudflare's free plan and speaks the same way as [PeerJS](https://peerjs.com)'s server, which the apps use as a backup.

- Each end comes in under a scrambled name made from the invitation's code. The service passes one offer and one answer between the two names, and from then on the two talk straight to each other.
- It sees those scrambled names and how to reach each end (their network addresses). It never gets the code, a person's name, a voice, a picture or a movement.
- It keeps nothing and writes no logs, and hangs up on anything but a proper offer or answer. Only pages on the addresses in `HOMES` (`src/index.js`) can use it.

Put it online with `npm install` and `npm run deploy`, or from Cloudflare:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bcgordon/runaway-anchor-vr/tree/main/introductions)
