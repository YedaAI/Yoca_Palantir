# Social preview spec

The committed source-of-truth image should live at [`/.github/social-preview.png`](./social-preview.png).

GitHub does not auto-use that file. Upload it manually in **Settings → General → Social preview** after any refresh.

## Format

- 1280 × 640 px
- PNG
- sRGB
- no transparency

## Visual structure

1. **Logo + wordmark**
   `Yoca` at top left.
2. **Subhead**
   `Reviewer-grade compliance evidence desk on Palantir Foundry`
3. **Value proposition**
   A short four-line block about evidence gathering, policy citations, missing-artifact flags, and human-approved attestation publishing.
4. **Proof badges**
   `Human sign-off required`, `Citation-first`, `Built on Palantir Foundry`
5. **Product proof**
   A right-side crop of the eventual reviewer queue or sign-off drawer once the UI is ready. Until then, use a clean composition based on the architecture diagram and checklist language.
6. **Footer CTA**
   `Open-source showcase by Yeda AI` plus `www.yeda-ai.com/contact`

## Palette

- Background `#0f141b`
- Panel `#171e27`
- Text `#edf2f7`
- Muted text `#9ba8b8`
- Accent `#2f80ed`
- Evidence highlight `#f2c94c`
- Approval green `#27ae60`

## Validation

- Check the uploaded preview in GitHub.
- Paste the repo URL into Slack or LinkedIn and verify the title, value prop, and CTA remain legible.
