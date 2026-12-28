# v17 security hardening
- Turnstile bot check on checkout (frontend widget + server verify). Off until you set the keys, so orders keep working.
- Global hourly order cap (RATE_LIMIT_GLOBAL, default 60) against botnets that rotate IPs.
- Customer names are stripped of links, domains, @ and angle brackets (stops phishing text in emails sent from your domain).
- Reward codes only work with the phone number they were issued to (REWARD_BIND_PHONE=off disables).
- Owner confirm page closes 14 days after payment (PAID_LINK_DAYS) so customer details do not stay open forever.
- CSP allows challenges.cloudflare.com (script, frame, connect) for Turnstile only.
- SECURITY.md now points to real content. 41 backend + 13 site checks pass.
