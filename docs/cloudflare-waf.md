# Cloudflare Custom Rules

Four WAF custom rules for the zone `house-of-wizard.xyz`, out of the five that the Free plan allows. They need
no regex, which starts at the Business plan.

| Host                        | Serves                                         |
| --------------------------- | ---------------------------------------------- |
| `house-of-wizard.xyz`       | `apps/web-ui`, and `main-web` until cutover    |
| `admin.house-of-wizard.xyz` | `apps/admin-ui`, and `admin-web` until cutover |
| `api.house-of-wizard.xyz`   | `apps/api`, and `how-api` until cutover        |

All three DNS records must be proxied (orange cloud). A record that is "DNS only" skips every rule.

Add the rules in this order under **Security > Security rules > Create rule > Custom rules**, with **Edit
expression**.

The rules are a filter in front of the apps, not the access check. Cloudflare sees that a token or cookie is
present, not that it is valid; the API still decides that.

## 1. Block unknown API routes

Action: **Block**

```txt
http.host eq "api.house-of-wizard.xyz"
and not http.request.uri.path in {
  "/" "/health"
  "/v1/sessions" "/v1/account-providers"
  "/v1/users" "/v1/roles" "/v1/uploads" "/v1/categories" "/v1/instructors"
  "/v1/webinars" "/v1/webinars-attendances" "/v1/webinars-attendances-logs" "/v1/webinars-enrolls"
  "/v1/webinars-privates" "/v1/webinars-privates-batches" "/v1/webinars-privates-plans"
  "/v1/webinars-privates-members" "/v1/webinars-privates-members-invoices"
  "/v1/webinars-privates-attendances" "/v1/webinars-privates-enrolls"
  "/v1/transactions" "/v1/analytics/overview" "/v1/payments/midtrans/notification"
}
and not starts_with(http.request.uri.path, "/v1/auth/")
and not starts_with(http.request.uri.path, "/v1/users/")
and not starts_with(http.request.uri.path, "/v1/roles/")
and not starts_with(http.request.uri.path, "/v1/uploads/")
and not starts_with(http.request.uri.path, "/v1/categories/")
and not starts_with(http.request.uri.path, "/v1/instructors/")
and not starts_with(http.request.uri.path, "/v1/webinars/")
and not starts_with(http.request.uri.path, "/v1/webinars-attendances/")
and not starts_with(http.request.uri.path, "/v1/webinars-attendances-logs/")
and not starts_with(http.request.uri.path, "/v1/webinars-enrolls/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates-batches/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates-plans/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates-members/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates-members-invoices/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates-attendances/")
and not starts_with(http.request.uri.path, "/v1/webinars-privates-enrolls/")
and not starts_with(http.request.uri.path, "/v1/transactions/")
and not starts_with(http.request.uri.path, "/cdn-cgi/")
and not starts_with(http.request.uri.path, "/.well-known/acme-challenge/")
```

## 2. Block API requests without credentials

Action: **Block**

```txt
http.host eq "api.house-of-wizard.xyz"
and http.request.method ne "OPTIONS"
and not any(http.request.headers["authorization"][*] wildcard "Bearer *")
and not http.cookie contains "authula.session_token="
and not any(http.request.headers["origin"][*] in {"https://house-of-wizard.xyz" "https://admin.house-of-wizard.xyz"})
and not http.request.uri.path in {"/" "/health"}
and not starts_with(http.request.uri.path, "/cdn-cgi/")
and not starts_with(http.request.uri.path, "/.well-known/acme-challenge/")
and not (http.request.method eq "POST" and http.request.uri.path eq "/v1/payments/midtrans/notification")
and not (
  starts_with(http.request.uri.path, "/v1/auth/")
  and not http.request.uri.path in {
    "/v1/auth/me" "/v1/auth/sign-out" "/v1/auth/token" "/v1/auth/refresh"
    "/v1/auth/email-password/send-email-verification" "/v1/auth/email-password/request-email-change"
  }
)
and not (
  http.request.method in {"GET" "HEAD"}
  and (
    http.request.uri.path in {
      "/v1/categories" "/v1/webinars"
      "/v1/webinars-privates-batches/active" "/v1/webinars-privates-plans/active"
    }
    or starts_with(http.request.uri.path, "/v1/categories/")
    or starts_with(http.request.uri.path, "/v1/webinars/")
  )
)
```

- `OPTIONS` passes because a browser never sends credentials on a CORS preflight.
- The two frontend origins pass because a blocked response has no CORS headers. The API client would see
  "Network error" instead of the 401 that makes it renew the session or sign the user out. A script can forge
  `Origin`, just as it can forge a `Bearer` value; both end in a 401 from the API.

## 3. Block unknown web and admin routes

Action: **Block**

```txt
(
  http.host eq "house-of-wizard.xyz"
  and not http.request.uri.path in {
    "/" "/robots.txt" "/manifest.json"
    "/about" "/about/" "/contact" "/contact/" "/privacy" "/privacy/" "/terms" "/terms/"
    "/sign-in" "/sign-in/" "/profile" "/profile/"
    "/webinar" "/webinar/" "/webinar/batch" "/webinar/batch/" "/webinar/watch"
    "/payment/finish" "/payment/finish/" "/auth/callback" "/auth/callback/"
    "/api/auth/callback/google"
  }
  and not starts_with(http.request.uri.path, "/webinar/watch/")
  and not starts_with(http.request.uri.path, "/_next/")
  and not starts_with(http.request.uri.path, "/static/")
  and not starts_with(http.request.uri.path, "/favicon")
  and not starts_with(http.request.uri.path, "/cdn-cgi/")
  and not starts_with(http.request.uri.path, "/.well-known/")
)
or (
  http.host eq "admin.house-of-wizard.xyz"
  and not http.request.uri.path in {
    "/" "/index.html" "/robots.txt" "/manifest.json"
    "/sign-in" "/sign-in/" "/auth/callback" "/auth/callback/" "/dashboard" "/dashboard/" "/mini-courses" "/mini-courses/"
    "/analytics" "/analytics/" "/analytics/overview" "/analytics/overview/"
    "/analytics/traffic" "/analytics/traffic/" "/analytics/content" "/analytics/content/"
    "/transactions" "/transactions/" "/transactions/all" "/transactions/all/"
    "/users" "/users/" "/users/all" "/users/all/" "/users/roles" "/users/roles/"
    "/webinars" "/webinars/" "/webinars/batches" "/webinars/batches/"
    "/webinars/courses" "/webinars/courses/" "/webinars/instructors" "/webinars/instructors/"
    "/webinars/memberships" "/webinars/memberships/" "/webinars/plans" "/webinars/plans/"
  }
  and not starts_with(http.request.uri.path, "/api/auth/")
  and not starts_with(http.request.uri.path, "/assets/")
  and not starts_with(http.request.uri.path, "/_next/")
  and not starts_with(http.request.uri.path, "/static/")
  and not starts_with(http.request.uri.path, "/favicon")
  and not starts_with(http.request.uri.path, "/cdn-cgi/")
  and not starts_with(http.request.uri.path, "/.well-known/")
)
```

## 4. Challenge bots

Action: **Managed Challenge**

```txt
not cf.client.bot
and not starts_with(http.request.uri.path, "/cdn-cgi/")
and not starts_with(http.request.uri.path, "/.well-known/")
and (
  (
    http.host eq "house-of-wizard.xyz"
    and http.request.method eq "GET"
    and http.request.uri.path in {"/sign-in" "/sign-in/" "/profile" "/profile/"}
    and not any(http.request.headers["rsc"][*] eq "1")
  )
  or (
    http.host eq "admin.house-of-wizard.xyz"
    and http.request.method eq "GET"
    and not http.request.uri.path in {"/robots.txt" "/manifest.json" "/auth/callback" "/auth/callback/"}
    and not starts_with(http.request.uri.path, "/api/auth/")
    and not starts_with(http.request.uri.path, "/assets/")
    and not starts_with(http.request.uri.path, "/_next/")
    and not starts_with(http.request.uri.path, "/static/")
    and not starts_with(http.request.uri.path, "/favicon")
    and not any(http.request.headers["rsc"][*] eq "1")
  )
  or (
    http.host in {"house-of-wizard.xyz" "admin.house-of-wizard.xyz" "api.house-of-wizard.xyz"}
    and not http.request.uri.path in {
      "/health" "/robots.txt" "/v1/payments/midtrans/notification" "/v1/auth/me"
    }
    and (
      http.user_agent eq ""
      or lower(http.user_agent) contains "curl/"
      or lower(http.user_agent) contains "wget/"
      or lower(http.user_agent) contains "python"
      or lower(http.user_agent) contains "scrapy"
      or lower(http.user_agent) contains "go-http-client"
      or lower(http.user_agent) contains "java/"
      or lower(http.user_agent) contains "okhttp"
      or lower(http.user_agent) contains "libwww"
      or lower(http.user_agent) contains "node-fetch"
      or lower(http.user_agent) contains "axios/"
      or lower(http.user_agent) contains "headless"
      or lower(http.user_agent) contains "sqlmap"
      or lower(http.user_agent) contains "nikto"
      or lower(http.user_agent) contains "nuclei"
    )
  )
)
```

- Browsers are never challenged on the API: `fetch` cannot solve a challenge page. Scripts are, and since they
  cannot solve it either, for them it works as a block. Use a browser user agent to call the API with `curl`.
- Requests with an `RSC` header are in-app navigations, which are `fetch` calls too.
- The user agent list stops simple scripts only. A bot that imitates a browser gets past it on public pages;
  telling those apart needs Bot Fight Mode or Bot Management.

## When routes change

A new page, or a new top-level API resource, answers 403 in production until it is added to rule 1 or 3. A new
public API endpoint also has to be added to rule 2.

After cutover, remove what only the previous apps use:

| Rule     | Remove                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------ |
| 2        | `/v1/auth/refresh`                                                                                     |
| 3, web   | `/manifest.json`, `/api/auth/callback/google`                                                          |
| 3, admin | `/manifest.json`, `/api/auth/`, `/_next/`, `/static/`                                                  |
| 4        | `/v1/auth/me`; for admin also `/manifest.json`, `/api/auth/`, `/_next/`, `/static/` and the `rsc` line |
