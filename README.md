# Australia Post Size & Rate

An offline-first Australia Post domestic letter & parcel size, cubic weight (`250 kg/m³`), and retail rate comparison calculator (**Australia / `AU` only**).

- **Live site (pending GH publisher)**: `https://peterkuo.github.io/au-auspost-size/`
- **Public directory**: `https://peterkuo.github.io/webApps/`

## What It Checks (2025–2026 Retail Constants, AUD)

1. **Domestic Letters**:
   - **Small Letter**: up to `240 × 130 × 5 mm`, `≤ 250 g` (`$1.85` Parcel / regular stamp)
   - **Large Letter**: up to `360 × 260 × 20 mm`, `≤ 500 g` (`$3.70` ≤125g, `$5.55` ≤250g, `$9.00` ≤500g)
2. **Cubic Weight vs Actual Weight (Own Packaging)**:
   - `Cubic Weight (kg) = L(m) × W(m) × H(m) × 250`
   - Chargeable weight is `max(actual, cubic)` across ≤250g (`$10.20` / `$13.20`), ≤500g (`$11.70` / `$15.20`), ≤1kg (`$16.00` / `$20.00`), ≤3kg (`$20.25` / `$24.75`), ≤5kg (`$24.45` / `$32.95`), and zone-rated `5–22 kg` (max `105 cm` longest side, `0.25 m³` volume).
3. **Prepaid Satchels & Flat-Rate Boxes (≤ 5 kg actual weight, no cubic weight)**:
   - Compares 3D folded footprint fit across `XS` (`280 × 215 mm`) through `XL` (`510 × 440 mm`) prepaid satchels (`$10.55–$24.95` Parcel / `$13.55–$33.45` Express) and flat-rate boxes (`S–XL`), flagging when a prepaid satchel beats own-packaging cubic weight.

## Privacy & Offline Use

- Runs 100% locally in your browser with zero external runtime CDNs and zero data uploads.
- Preferences and last dimensions/weight are stored only in local browser `localStorage`.
- Download a self-contained single-file `offline.html` via **Help (`?`) → Download offline HTML** (or `Ctrl+S` / `⌘S`).
- When hosted on `https://peterkuo.github.io/au-auspost-size/`, public page views only are counted anonymously via GoatCounter (no URL parameters or user inputs are sent).

## Disclaimer

Local estimation only based on Australia Post 2025–2026 retail postage and packaging tiers. Not official postal, legal, tax, or financial advice. Confirm live counter or MyPost Business pricing at `auspost.com.au`.

## Development & Verification

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## License

MIT License — © 2026 TaiOne.
