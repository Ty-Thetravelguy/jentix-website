# Website enquiries

The homepage now submits a copy of each enquiry to the owner's existing Zoho
CRM EU account. EmailJS remains the email notification service; its Outlook
connection failing must not be the only place a visitor's message is lost.
This applies to the marketing homepage only. The application and unlisted
business card are unchanged.

## Zoho setup

- Form: Jentix website demo enquiries (Leads, Standard layout).
- Form ID: 949506000000709006; default owner: Tyrone Francis.
- Location: https://jentix.io/ (not a wildcard).
- Return URL: https://jentix.io/thanks.html.
- Visitor tracking, visitor acknowledgement and manual approval are off.
- Duplicate/validation exceptions may appear under Leads > Actions > Awaiting
  Leads. Check this as well as the normal Leads list when looking for enquiries.
- The generated public embed IDs are in `index.html`. They are not API keys and
  grant no read access to CRM. Regenerating the form requires updating them.
- The free builder does not enable its Standard Captcha or reCAPTCHA fields.
  Retain the generated Zoho honeypot and the existing Google reCAPTCHA/EmailJS
  verification. The CRM endpoint's spam protection is separate from EmailJS's
  server-side reCAPTCHA check; client-side checks alone are not a spam guarantee.

## Delivery behaviour

1. Validate required fields, the honeypot and the existing reCAPTCHA widget.
2. Snapshot the CRM payload, then try the existing EmailJS notification.
3. Submit to Zoho using its generated native HTTPS POST after the email settles,
   or after five seconds. Missing, rejected or stalled email delivery does not
   prevent the CRM POST. Email notification is best effort.
4. Zoho handles validation and redirects to the thank-you page. There is no
   `no-cors` fetch or optimistic client-side success message. The thank-you page
   has no tracking script, personal data or search-engine indexing.

Names are kept intact in Zoho's required Last Name field rather than guessing
how to split them. The website's field limits match the generated Zoho fields.
Phone and role are optional. The message maps to Description; Title maps from
role using Zoho's generated `Designation` field name.

No enquiry values are saved in local/session storage, logged to the console or
included in URLs. The form remains masked from Clarity. The original fields
are not reset before navigating; Back restores the submit button for a failed
or offline CRM navigation. A duplicate retry may go to Awaiting Leads.

## Validation and release

Verified on 16 December 2026: a synthetic native-form-equivalent POST to the
generated Zoho endpoint returned its normal redirect to the configured thanks
page. The signed-in CRM showed lead 949506000000712001, named Website
Integration Test 20261216, with the complete multiline Description. This test
did not call EmailJS. It remains clearly labelled as a test, not a prospect.

Desktop, 375px and 320px layouts were reviewed in Chrome, including screenshot
enlargement, keyboard scrolling, Escape to close and the thank-you page.
The contact wording uses "we" at the owner's request.

Run `node --test tests/consent.test.cjs tests/contact.test.cjs` and
`git diff --check`. Review the homepage, image dialogs and thank-you page at
desktop and narrow mobile widths. The production CAPTCHA only works on its
configured HTTPS domain, so localhost is a layout preview.

After deployment, submit a clearly labelled test from the live website with
the owner and check both the CRM Description field and email notification.
The combined browser/CAPTCHA/email flow still needs that production check. Do not
claim old missed emails have been recovered; this only protects new enquiries.

## Product screenshots

The owner selected two screenshots from Downloads on 16 December 2026:

- `Greenshot 2026-12-16 21.00.18.png` is copied unchanged to
  `static/img/product/client-overview.png`: the overview with coloured travel
  spend charts, carbon reporting and upcoming trips.
- `Greenshot 2026-12-16 21.02.35.png` is copied unchanged to
  `static/img/product/client-duty-of-care.png`: 46 travellers across 13 countries.

The owner confirmed the displayed company names and records are demonstration
data. Both screenshots already exclude application navigation and are shown
in full. A CSS overlay omits the overview's methodology annotation from the
marketing presentation, in line with the repository's messaging rules. The
source image files and report figures are unchanged. No testimonial, customer
endorsement or founder portrait has been invented.

The replacement pair was reviewed in Chrome at desktop and 320px widths,
including the enlarged overview and keyboard scrolling in the enlarged map.
All 15 existing consent and contact-delivery checks pass.
