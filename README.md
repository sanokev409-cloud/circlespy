# CircleSpy

A responsive, single-page website for CircleSpy Detective Agency in Bangalore.

## Preview

Open `index.html` in a browser. Original, locally stored SVG illustrations are used throughout; Google Fonts are loaded remotely.

## Business details

- Phone: +91 63634 99280
- Address: 91 Springboard, 80 Feet Road, HAL Stage 3, Indiranagar, Bangalore 560038
- Website: https://www.circle-spy.com

The service descriptions are original website copy, not quotations or reviews from CircleSpy's Google Business Profile.

## Publish with GitHub Pages and GoDaddy

The `main` branch is configured to deploy to GitHub Pages using `.github/workflows/pages.yml`. After merging the website pull request:

1. In the repository, open **Settings → Pages** and set the build source to **GitHub Actions**.
2. Set `circle-spy.com` as the custom domain in those Pages settings.
3. In GoDaddy DNS Management, remove conflicting records for `@` and `www`, then add:

   | Type | Name | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `sanokev409-cloud.github.io` |

4. Wait for DNS to propagate, then enable **Enforce HTTPS** in Pages settings.

GitHub Pages settings could not be enabled from this session because the GitHub App does not have permission to change Pages settings. The repository is private; Pages publishing for a private repository requires an eligible paid GitHub plan. If the account does not have one, either make the repository public or use GoDaddy hosting instead.
