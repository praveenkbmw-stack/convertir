# Convertir

A privacy-first, browser-based file tools starter built with React, Vite, Canvas API and PDF-lib.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

Deploy the repository to Vercel. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.

## Implemented tools

### Image tools
- PNG to JPG
- JPG to PNG
- WEBP to JPG
- JPG to WEBP
- Image compressor
- Image resizer
- Image cropper (center crop with custom dimensions)
- Image rotator
- Image flipper

### PDF tools
- Merge PDF
- Split PDF (select page ranges)
- JPG to PDF
- Rotate PDF pages
- Reorder PDF pages
- Delete PDF pages

### Extra tools
- QR code generator
- Favicon generator
- Image size checker
- Color picker
- Word counter

## Privacy

Image and PDF operations in this starter run in the user's browser. Files are read into browser memory for processing; they are not sent to a Convertir backend and no database is configured. Temporary object URLs are revoked when replaced/reset. Users should still avoid uploading files to a device or browser they do not trust.

If you later add server-side processing, analytics, account features, or payment processing, update the privacy notice and obtain any legally required consent. Do not claim browser-only processing for any future feature that sends files to a server.

## Important production checklist

- Add a real privacy policy, terms, contact details and copyright complaint process.
- Confirm all third-party package licences before release.
- Add stricter file-size limits and test on low-memory mobile devices.
- Test PDF outputs with a broad range of PDFs; encrypted, malformed, unusually large or complex PDFs may fail.
- Add automated tests and accessibility checks.
- Configure an approved advertising provider only after meeting its policies. Never place ads so they resemble file download controls.
- Do not add user accounts or store uploaded files unless genuinely needed and clearly disclosed.

This project is a functional starter, not a legal compliance certification or guarantee of perfect compatibility with every file.


## AdSense preparation pages

This project includes directly linked information pages: `about.html`, `contact.html`, `privacy-policy.html`, `terms.html`, `faq.html`, and `guides.html`. The Vite build is configured to publish each page. `robots.txt` and `sitemap.xml` are included for search-engine discovery.

### Before publishing

- The Contact page displays the support email provided by the site owner and opens the visitor’s email app using a mailto link. Monitor this inbox and update the address if it changes.
- Review the Privacy Policy and Terms so they accurately reflect your hosting, analytics, advertising, and business practices.
- Add the AdSense site code and publisher-specific settings only after Google provides them. Do not invent or copy another publisher's ID.
- If you serve ads to visitors in regions requiring consent, configure an appropriate Google-certified consent management platform and the relevant Privacy & messaging settings.
- AdSense approval is not guaranteed by adding these pages; Google reviews the actual site and its content.

### Build

```bash
npm install
npm run build
```


## AdSense and publishing review checklist

Before applying for an advertising account, review the live site yourself:

- Publish original, useful content that explains the tools and helps visitors complete real tasks.
- Check that every navigation link, tool, download and information page works on desktop and mobile.
- Keep About, Contact, Privacy Policy and Terms easy to find from the site.
- Make the privacy notice match the actual hosting, analytics, advertising and consent configuration.
- Do not add an AdSense publisher ID, ad code or `ads.txt` entry until Google provides the correct account-specific values.
- If ads are enabled, keep them clearly separate from tool controls, upload areas and download buttons.
- Check current AdSense programme policies and consent requirements for the locations where visitors are served.
- Verify the canonical domain, sitemap and Search Console property before submitting the site.

These steps improve site completeness but do not guarantee approval. Google makes the final decision after reviewing the live website and account.
