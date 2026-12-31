# The app for the Quest's app screen

An APK that opens the published site straight into VR, from its own icon. It holds no rooms of its own: it is a small wrapper round https://lifeinthemeadow.com/runaway-anchor-vr/, made with Meta's [Bubblewrap](https://developers.meta.com/horizon/documentation/web/pwa-packaging/). So **every merge to `main` reaches the app by itself**, and the APK only has to be made again if something in `twa-manifest.json` or an icon changes. It needs the internet, like the site.

## How it gets into VR
There is no page and no button. The headset waits for the site to begin VR by itself, and only allows it right after the icon was pressed. So the small script at the top of `index.html` asks for it before anything else is fetched, `src/porch.js` shows the seal in the dark while the island is put together, and then `enter` in `src/main.js` takes you in. If VR is refused it asks a few more times. In a browser tab none of this happens.

## The key
The APK is signed with a key that is **not in this repository, and must never be**. Every later version has to be signed with the same one, or the headset won't install it over the old one. What the headset checks is the key's fingerprint, in `/.well-known/assetlinks.json` at the root of the domain (the repository `bcgordon.github.io`). If that file is gone, or doesn't match, the app does not open.

## The icon
The Never Tree at sunset, with the anchor from the logo in front (BC's pick): `public/icon-512.png`, and `public/icon-512-maskable.png` with more round the edge, which the headset cuts off. The headset uses the second one. The site has the same picture, smaller: `icon-64.png` in a browser's tab, `apple-touch-icon.png` when it is added to an iPhone's home screen or a Mac's Dock, and `icon-192.png` for Chrome and Android.

## Making it again
Needs Node 18 or later. Bubblewrap fetches Java and Google's Android tools the first time, about 1 GB.
1. Copy this folder somewhere outside the repository, and put `runaway-anchor.keystore` in it.
2. Raise `appVersionCode` by one, and `appVersionName` and `appVersion`, in `twa-manifest.json`.
3. `npm i -g @meta-quest/bubblewrap-cli@1.24.1`, set `BUBBLEWRAP_KEYSTORE_PASSWORD` and `BUBBLEWRAP_KEY_PASSWORD`, then `bubblewrap update --skipVersionUpgrade && bubblewrap build`.
4. `adb install -r app-release-signed.apk`, with the headset plugged in and developer mode on. It is in the app library, under Unknown Sources.
