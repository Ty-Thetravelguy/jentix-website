# Marketing website analytics

Microsoft Clarity project: **Jentix marketing website**, `zu4b9jlxh5`.
Dashboard: https://clarity.microsoft.com/projects/view/zu4b9jlxh5/

Only the four marketing pages load Clarity. The consent script checks for
HTTPS, `jentix.io` or `www.jentix.io`, and the explicit marketing page paths.
It excludes local previews, application subdomains and the business card.
The application repository is not part of this integration.

## Consent and masking

- No Clarity script or request before acceptance; rejection does not use
  Clarity's cookieless recording mode.
- Acceptance grants `analytics_Storage` and denies `ad_Storage` using Consent
  API v2. Advertising integrations remain disconnected.
- The Clarity dashboard's **Settings > Setup > Cookies** switch is off;
  the website supplies the explicit consent signal. Masking is Balanced,
  with `data-clarity-mask="true"` on the entire contact form.
- Cookie settings are available in every footer and in the privacy policy.
- Both choices expire after 180 days and are stored in this origin's
  `jentix-marketing-consent-v1` localStorage record. Invalid or inaccessible
  storage keeps analytics off. Cross-tab changes and browser back navigation
  recheck the choice.
- Withdrawal stops the SDK, clears pending grants during download, and removes
  `_clck`, `_clsk` and the `_cltk` sessionStorage value. It preserves form input
  without reloading. Using a denied consent signal alone is insufficient:
  Clarity restarts in cookieless mode. Its `stop` API stops collection.

Each page is self-contained by repository convention. Update the identical
CSS, banner and `marketing-consent` script in all four HTML files together.

## Validation and release

Run `node --test tests/consent.test.cjs`. These checks exercise consent, expiry,
withdrawal, SDK download races, storage failure and marketing-only scope
without sending analytics. Desktop and 375px phone previews were reviewed.
The existing EmailJS handler and reCAPTCHA configuration are unchanged.

Clarity intentionally stays unloaded on `http://127.0.0.1:8901`.
After the owner approves publication, verify live requests only after opting
in and confirm that data reaches the dashboard. Also check withdrawal and
the masked contact form in a recording. Do not submit an extra contact email
for this analytics check.

## References

- https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2
- https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking
- https://learn.microsoft.com/en-us/clarity/setup-and-installation/data-retention
- https://github.com/microsoft/clarity/blob/master/packages/clarity-js/src/clarity.ts
- https://github.com/microsoft/clarity/blob/master/packages/clarity-js/src/data/metadata.ts
