---
title: "Cloudflare firewall rules are copied to the dashboard by hand, so a new page stays blocked until someone does it"
author: Masb0ymas
date: 2026-12-28
branch: dev
cost: { minutes: 12, tokens: 81649 }
id: l-2718f128
scope: repo
status: active
src: agent
touches:
  - docs/cloudflare-waf.md
---

## Decided
The firewall rules in the repo are documentation only; nothing deploys them. When a page is added, paste the changed rules into the Cloudflare dashboard as part of the release. Admin single sign-on was blocked in production because the documented rules allowed its callback page but the dashboard still had the previous version.

In the code: `docs/cloudflare-waf.md`, rules 3 and 4; the page is `/auth/callback` on the admin host.

## Tried and ruled out
- Looking for the cause in the app or the API: the page was in the live admin bundle and the API callback was reachable. Only the dashboard rule was out of date.

## Watch out
- Rule 3 has one path list per host. The web list already had the callback path, which made the rule look correct while the admin list lacked it.
- To tell the cases apart, request the page with a browser user agent: "you have been blocked" is a Block rule, while a `cf-mitigated: challenge` header is the bot challenge, which is normal for admin pages.
