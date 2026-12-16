# Marketing website accessibility

Reviewed and updated on 16 December 2026. Scope: the marketing homepage,
Features, About, Privacy and enquiry confirmation page. The application and
unlisted business card were not changed.

## Changes

- The four pages with repeated navigation have a first-focusable skip link
  and a focusable main-content destination.
- Mobile navigation exposes its expanded state and controlled navigation.
  Collapsed links are hidden from focus and the accessibility tree, rather
  than only transparent. The menu button precedes the links in DOM order.
  Escape closes the menu and returns focus; moving focus out closes it.
- Keyboard focus is visible, targets account for the sticky header, and
  focused content is revealed even before its scroll animation runs.
- The About page's principles have a level-two heading. Privacy contents
  are a named navigation landmark. All reviewed pages have one main region,
  one H1, English language metadata and logically nested headings.
- The overview and map screenshots have expandable text descriptions with
  their essential figures and context. The same descriptions are available
  in the enlarged dialogs. The original screenshot assets are unchanged.
- Decorative icons, the repeating promotional strip and decorative globe
  are excluded from screen-reader output. Animated counters have stable text
  equivalents. The example map is identified as illustrative.
- The target slider exposes its percentage and next milestone in words.
- The enquiry form has an accessible name and required-field instructions.
  Its existing live status region is now outside the busy form so sending,
  saving and failure messages are not held back while submission is pending.
  An explicit email alternative is offered beside the anti-spam check.
- White CTA text now has at least 5.43:1 contrast against either endpoint of
  its orange gradient. Footer metadata uses the more legible muted text colour.
- Reduced-motion handling includes horizontal reveal effects and smooth
  scrolling. With JavaScript disabled, content and navigation remain visible.

## Verification and limits

`node --test tests/*.test.cjs`: 20 passing checks, including menu state,
Escape/focus return, tabbing out, viewport changes, spoken slider thresholds,
consent and enquiry delivery. `git diff --check` passes.

A source-level HTML parser check verified all five pages' main regions, H1s,
heading levels, image alt attributes and ARIA ID references. The contact status
region was checked to be outside the form's `aria-busy` subtree. Contrast was
calculated from the actual CSS colours.

Fresh browser verification was blocked: native Chrome input returned
`noWindowsAvailable` and browser inventory reported that its access host was
unavailable. The browser was still showing the earlier preview, so its old
accessibility tree does not validate these new changes. No claim of a completed
VoiceOver/NVDA walkthrough, automated browser accessibility scan, or full WCAG
conformance is made.

When browser control is restored, check the first Tab/skip link, mobile menu
Tab order and Escape return, screenshot descriptions and dialogs, FAQ controls,
slider announcements, and required-field/error feedback with a screen reader.
The real CAPTCHA and complete submission flow need verification on the approved
production deployment; its domain restriction prevents a localhost test.

## Reference guidance

- [W3C WAI: page structure](https://www.w3.org/WAI/tutorials/page-structure/)
- [W3C WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)
- [W3C WAI: form notifications](https://www.w3.org/WAI/tutorials/forms/notifications/)
