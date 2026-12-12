# v3.17 - call-relay password off the website + error reports

- The call-relay (TURN) username and password are no longer written in `app.js`. The app fetches them after sign-in from
  `api/turn-credentials.js` (needs `TURN_USERNAME` / `TURN_CREDENTIAL` in Vercel). Calls wait up to 3.5s for them, never longer.
- New `api/log-error.js`: signed-in apps send a short report to the Firestore collection `errorLogs` when something breaks
  (uncaught errors, failed calls, failed relay lookup). Max 5 different reports per visit, kept 30 days.
- Setup steps and the safe order for changing the relay password: `TURN-AND-ERROR-LOGGING-SETUP.md`.
- Service worker cache `v22`, app version `3.17`.

---

# v3.16 - glass look

- Frosted-glass effect on the chat header, the message box (and the reply / media-preview strips above it), and every dialog and
  bottom sheet (blurred backdrop, frosted card). Messages now scroll underneath the header and message box.
- Not applied to chat bubbles or chat-list rows on purpose: blur on many repeated items slows scrolling on budget phones.
- Fallbacks: plain solid bars where the browser has no backdrop blur, or when the phone's "reduce transparency" setting is on.
- Small script at the end of `app.html` keeps the last message from hiding behind the message box.
- Service worker cache `v21`, app version `3.16`.

---

# v3.13 - updates reach installed apps

Why installed apps didn't update: the service worker answered from its saved copy first (and only refreshed it in the background),
and the page already open stays old until it is reloaded, so people needed to open the app twice, or reinstall.
- The service worker now asks the server first and only uses the saved copy when offline or slower than 4 seconds.
- `vercel.json` tells browsers never to keep an old `sw.js`/`app.js` without checking.
- A phone running the app checks for a new version whenever you come back to it (and every 30 min); when one is ready a blue
  "New version ready - Update" bar appears.
- Settings shows the version number (`APP_VERSION` in app.js; bump it with each release).
- Transition: people on an OLD version get this one after opening the app once or twice (or closing it fully and reopening). After
  that every update arrives on the next open.
- Service worker cache `v19`.

---

# v3.12

- **Feed is a mix, not a timeline**: posts appear in random order (slightly favouring newer ones), like Facebook/TikTok. A shuffle button
  re-mixes it, and it re-mixes each time you open Feed. Loads the latest 100 posts.
- **Status: hold to pause.** Press and hold anywhere on a status to pause it (the top bars hide while you hold, it continues when you let go).
  Tap the middle to pause/resume (pause icon shows); tap left/right to go back/forward. Videos pause too.
- **Reply to a status**: a message bar at the bottom of other people's statuses. The reply arrives in your normal chat with them,
  quoting the status. The status pauses while you type.
- **Contact requests**: "Request sent" now only shows once the server really has it (both sides are written together), and it
  refuses to send when you're not connected. New **Contacts** tab in the "+" menu lists everyone in your contacts (tap to chat) and
  your sent requests still waiting, with **Resend** and **Cancel**, so a request that never arrived can be sent again.
- Service worker cache `v18`. No rules changes.

---

# v3.11 - connection status + call reliability

- **Connection bar**: an amber "Connecting…" bar shows whenever the phone can't reach the server (no data, weak network); it turns
  to a green "Connected" for 2 seconds when the link is back. It uses Firestore's own connection state, so it matches whether
  messages and calls can really get through (replaces the old offline bar).
- **Calls**: you can't start a call while "Connecting…" (a clear message tells you to wait for Connected). A call nobody answers
  stops after 45 seconds ("No answer") instead of ringing forever, and old never-closed ringing calls no longer pop up late.
- Service worker cache `v17`.

---

# v3.10 - automatic Feed activation

- Paying for Feed now activates it automatically: new Vercel functions `api/verify-payment.js` (called by the app after payment and
  by "I've paid, refresh") and `api/paystack-webhook.js` (backup, called by Paystack). They confirm the payment with Paystack using
  the secret key and switch Feed on for 30 days. Setup: `PAYSTACK-SETUP.md` (needs 2 Vercel environment variables and a redeploy).
- "I've paid, refresh" now re-checks the user's earlier payments, so people stuck on "No active subscription" get fixed.
- Manual approval in the Admin tab still works as a fallback.
- New files to upload: `api/` folder and `package.json`.

---

# v3.9 - calls

- **Video call fix**: the other person's video was being drawn *behind* an opaque background layer, so you only saw your own
  small preview. The layers are now in the right order, remote video is explicitly played (iOS needs this), and the
  avatar hides once their video shows.
- **Group calls (voice + video)**: phone / video buttons now appear in group chats. Everyone in the group is rung; tap
  Accept to join. Up to 6 people (everyone connects directly to everyone, no server needed, so bigger calls get heavy).
  Mute, camera on/off and hang-up work as in normal calls. If one person leaves, the call goes on for the rest.
- Publish the new `firestore.rules` (adds `groupCalls` and its `signals`). Service worker cache `v15`.

---

# v3.8

- **Chat scroll fix**: scrolling up through history no longer jumps back to the bottom. The chat only auto-scrolls when you
  open it, when you're already at the bottom, or when you send a message.
- **Feed video posting**: upload now shows a % progress, has a 10-minute timeout and size limits (video 40 MB, photo 10 MB),
  and videos load only when played (poster image first) and are converted to H.264 mp4 so iPhone .mov files play everywhere.
- Reminders bell hidden while on the Settings page.
- Google Search Console verification tag added to `index.html`.
- Service worker cache `v14`.

---

# v3.7 - works like a real chat app offline

- **Chats and messages are saved on the phone** (Firestore offline storage). Open the app with no data and your chat list and
  history appear straight away; you no longer wait on a loading screen. Your profile also loads from the saved copy first.
- **App opens offline**: the service worker now also saves the libraries the app needs to start (Firebase, Tailwind, icons)
  and your chat photos. Needs one normal online visit first after installing/updating.
- **Offline sending**: messages you send with no network are queued (shown with a small clock) and go out automatically
  when you're back online. An orange "You're offline" bar shows while disconnected.
- **Background download** of your 20 latest chats and 10 latest groups while online, so even chats you didn't open today are ready offline.
- **Fix**: long chats showed the *oldest* 200 messages. They now show the *newest* 200.
- Photos/videos/voice notes still need a connection to send (they upload first).
- Service worker cache `v13`.

---

# v3.6

- **Feed payment, ₦500 / 30 days, via Paystack.** Pay button opens Paystack; the app records the payment reference;
  an admin confirms it in the Paystack dashboard and taps Approve (Admin tab -> "Feed payments to confirm").
  Paying again adds 30 days on to the time left. Setup: `PAYSTACK-SETUP.md`. Automatic version: `later-payment-webhook/`.
- **Push-notification box hidden** in Settings until a Web Push key is set (it was showing a developer message to everyone).
- **Light theme fix**: setting titles were nearly invisible; fixed text colours.
- Publish the new `firestore.rules` (adds `paymentClaims`). Service worker cache `v12`.

---

# v3.4

- **Settings is now a full page** (a tab in the same place as Status / Calls / Discover) instead of a pop-up.
- **Feed (paid)**: new Feed tab. Post text/photo/video, like, delete your own post, and tap **Message** on a post
  to chat with the author (opens the chat if you are contacts, otherwise sends a contact request with a first message).
  Access = a `subscriptions/{uid}` document with an `until` date in the future; **the rules enforce it** (posts can't be
  read or written without it). Admins can grant 30 days / remove access from the Admin tab (calendar / ban icons), or add the
  document by hand in the Console. Payments are NOT wired yet: put a Paystack/Flutterwave payment-page link in
  `FEED_PAYMENT_URL` in `app.js` for the Subscribe button. Automatic activation after payment needs a small server
  function (webhook) later.
- Not in Feed yet: comments, following, video-only scrolling, reporting posts.
- Google sign-in: see `GOOGLE-SIGNIN-DOMAIN.md`. `vercel.json` is back and switched off by `USE_AUTH_PROXY = false`.
- Service worker cache `v10`. Publish the new `firestore.rules`.

---

# v3.3 (merge of v3.2 no-backend + the Push/Google-sign-in build)

Base is v3.2 (no Cloud Functions, no terminal). Added from the other build:
- **Background media sending**: photos, videos and voice notes upload in the background with a progress
  bubble, Cancel and Retry; you can keep chatting meanwhile.
- **Tighter Firestore rules**: private chats limited to the two people (and `recipientId` must be the
  other person), contact entries can only be written in limited ways, groups (members only; admins manage;
  members can only change counters/their own info or leave), calls (only caller creates; candidates limited
  to the two people), statuses (delete now works), message edits limited to `text`/`edited`/`readAt`.
- Rules fix: the "update my name/avatar in everyone's contact list" query (collection group `contacts`)
  was being refused by the old rules, so name/avatar changes never reached other people's lists.
  Needs the one-time index below.
- Admin still = a document at `admins/{uid}`. The rules let admins write contact entries so the in-app
  Broadcast keeps working under the tighter contact rules.
- Service worker cache `v9`; the service worker still ignores `/__/` paths (harmless).

Left out on purpose: `functions/` (Cloud Functions), `vercel.json` auth proxy and the custom-claim admin,
because they need a terminal / Google Cloud Console work. Push code stays in `later-push-notifications/`.

**One-time index (Firebase Console):** Firestore Database -> Indexes -> Single field -> Add exemption:
Collection ID `contacts`, Field `uid`, enable Ascending for both *Collection* and *Collection group*. Save.

---

# What changed in this version

## Google / SEO
- `index.html` is now a public landing page (title, meta description, canonical, social tags, structured data).
- The chat app moved to `app.html` (marked `noindex`, because it is a login screen with nothing for Google to read). `app.js`, `manifest.json`, `sw.js`, `firebase-messaging-sw.js` and `functions/index.js` all point to it.
- `privacy.html` is its own page, `robots.txt` and `sitemap.xml` are included.
- Installed home-screen apps skip the landing page and open `app.html`.
- Service worker cache bumped to `v5` so existing installs pick up the new files.
- Not changed: `app.html` still has `user-scalable=no`. Removing it can make iPhones zoom in when a text field is tapped. The landing and privacy pages allow zoom.

## Admin
- Admin is no longer decided by an email address in `app.js`. It uses a Firebase Auth custom claim (`admin: true`).
- Broadcast now runs in a Cloud Function (`broadcastSupportMessage`) that rejects anyone without the claim.
- Removing a user was already checked by `firestore.rules` through the same claim.

## Deploy
1. Upload everything to Vercel as before.
2. `cd functions && npm install`
3. `firebase deploy --only functions,firestore:rules,firestore:indexes`
4. Grant yourself admin (see top of `functions/set-admin-claim.js`), then sign out and back in:
   `node set-admin-claim.js your-admin-email@example.com`
5. Paste your VAPID key into `app.js` (see `README-PUSH.md`).
6. In Google Search Console: add the site, submit `sitemap.xml`, request indexing for the homepage.
7. If you add a custom domain, replace `private-chatbox-kohl.vercel.app` in `index.html`, `privacy.html`, `robots.txt` and `sitemap.xml`.

## Update: Google sign-in on phones, background media sending, tighter rules

### Google sign-in sent people back to the login page
On phones the app signs in with a redirect. The sign-in pages were on `privatechat-83c05.firebaseapp.com` while the app is on Vercel, and iPhone Safari / recent Chrome block the storage the result comes back through, so the person returned still signed out. Fix: the auth pages are now served from the app's own domain.
- `vercel.json` (new) proxies `/__/auth/*` to Firebase.
- `app.js` uses the Vercel host as `authDomain` (`AUTH_PROXY_HOST` near the top; change it if you add a custom domain).
- `sw.js` never caches `/__/` paths; cache bumped to `v6`.

**One-time setup (cannot be done from the code):**
1. Google Cloud Console -> APIs & Services -> Credentials -> the "Web client (auto created by Google Service)" OAuth client:
   - Authorized redirect URIs: add `https://private-chatbox-kohl.vercel.app/__/auth/handler`
   - Authorized JavaScript origins: add `https://private-chatbox-kohl.vercel.app`
2. Firebase Console -> Authentication -> Settings -> Authorized domains: make sure `private-chatbox-kohl.vercel.app` is listed.
3. Apple sign-in (if used): add the same `/__/auth/handler` URL as a Return URL on the Apple Services ID.
4. Deploy with `vercel.json` in the project root.

### Photos, videos and voice notes now send in the background
Choosing media clears the composer immediately and adds a bubble to the chat with a progress ring and a cancel button. People can keep typing, open other chats or send more messages while it uploads. When it finishes, the bubble becomes the real message. If it fails, the bubble shows Retry and Delete. Closing the tab mid-upload shows a warning. Chat-list previews now say "Photo", "Video" or "Voice note" for captionless media.

### Firestore rules
`firestore.rules` is tightened (private chats limited to the two people, contacts, groups, calls). Also fixed: deleting statuses was always denied, and calls placed in the opposite direction between the same two people were rejected. Added `firestore.indexes.json` for the contact name/avatar update. Deploy with `firebase deploy --only firestore:rules,firestore:indexes`.

Still open: the user document (including email) is readable by every signed-in user, because search and Discover need it; statuses are readable by every signed-in user; Storage rules are not part of this project (media goes to Cloudinary).

## v3.14 – Push notifications
- New `api/notify.js`: sends a push when you get a message, contact request, call or group call (checks on the server that the sender is allowed to reach that person).
- `sw.js` now handles push + notification taps (one service worker; `firebase-messaging-sw.js` removed so it no longer replaces the offline worker).
- App registers push using the main service worker, refreshes the token on every open, and shows a one-tap "Turn on notifications" bar.
- See PUSH-NOTIFICATIONS-SETUP.md.

## v3.15 – Security hardening
- Fixed script-injection holes: avatar and media-link fields are now escaped/validated everywhere (`escapeHtml` escapes quotes, new `safeUrl` only allows https://res.cloudinary.com links); admin "remove user" button no longer puts names in JavaScript.
- Emails are no longer stored on the public user profile. They live in `userPrivate/{uid}` (owner/admin only). Old accounts are cleaned automatically the next time they open the app.
- Firestore rules: profile fields length-limited; only people who have you in their contact list can message you; message text length limit; `userPrivate` rules.
- vercel.json: security headers (HTTPS-only, no framing, no MIME sniffing, camera/mic limited, CSP basics).
- **Publish the new firestore.rules** (Firestore -> Rules).
