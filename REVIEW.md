# Burnwell — Build Review

This file exists only to create a reviewable PR. All code is already deployed on `main`.

**Merge this PR to acknowledge the build.** Closing without merging is also fine.

## Links

- **GitHub Pages:** https://ben-gy.github.io/burnwell/ *(redirects to custom domain once the cert is live)*
- **Custom domain:** https://burnwell.benrichardson.dev *(live after DNS + TLS cert below)*

## DNS setup

Already created in Cloudflare (`benrichardson.dev` zone):

| Type | Name | Target | Proxy |
|------|------|--------|-------|
| CNAME | `burnwell` | `ben-gy.github.io` | DNS only (grey cloud) |

The GitHub Pages TLS cert was still issuing at build time (the usual Let's Encrypt
rate-limit stall from bursty subdomain creation — the config is correct and it
resolves on its own). If it's still serving the `*.github.io` fallback, re-trigger:

```bash
gh api repos/ben-gy/burnwell/pages -X PUT -f cname=""
sleep 3
gh api repos/ben-gy/burnwell/pages -X PUT -f cname="burnwell.benrichardson.dev"
```
