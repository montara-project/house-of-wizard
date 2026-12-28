---
title: "Cloudflare firewall rules are copied to the dashboard by hand, so a new page stays blocked until someone does it"
author: Masb0ymas
date: 2026-12-28
branch: dev
cost: { minutes: 32, tokens: 174312 }
id: l-2718f128
scope: repo
status: active
src: agent
touches:
  - docs/cloudflare-waf.md
  - apps/web-ui/components/block/auth/login-form.tsx
  - apps/api/cmd/api/authula.go
  - apps/web-ui/public/static/images/sample/wizard-learn-new-spell.png
---

## Decided
The firewall rules in the repo are documentation only; nothing deploys them. When a page is added, paste the changed rules into the Cloudflare dashboard as part of the release. Admin single sign-on was blocked in production because the documented rules allowed its callback page but the dashboard still had the previous version.

In the code: `docs/cloudflare-waf.md`, rules 3 and 4; the page is `/auth/callback` on the admin host.
The public site offers sign-in through Google, with Microsoft, GitHub and Web3 (Base) shown as disabled "Soon" buttons. Email and password sign-in was removed there at the owner's request. The Security tab on the profile page went with it, because it told people to sign in again with a new password they could no longer use on the site.

In the code: `apps/web-ui/components/block/auth/login-form.tsx` lists the providers; `provider-button.tsx` has the `soon` state.

## Tried and ruled out
- Looking for the cause in the app or the API: the page was in the live admin bundle and the API callback was reachable. Only the dashboard rule was out of date.
- Keeping the password change tab and changing only the sign-in form: offered, and removal was chosen, because the tab would end in a dead end.

## Watch out
- Rule 3 has one path list per host. The web list already had the callback path, which made the rule look correct while the admin list lacked it.
- To tell the cases apart, request the page with a browser user agent: "you have been blocked" is a Block rule, while a `cf-mitigated: challenge` header is the bot challenge, which is normal for admin pages.
- The admin app still signs in with email and password, so the API endpoints and the shared `SignInSchema` must stay.
- People who only had a password now need Google with the same email address. Per the comments in `apps/api/cmd/api/authula.go`, the API attaches Google to an existing account by email; this was not tested end to end.
- The three "Soon" providers have no API support yet; enabling a button needs that first.
