# Business Launch Directory Starter

This folder is a separate public-business launch starter. It was added on the `business-launch-starter` branch so the existing prototype on `main` remains untouched.

## Current scope
- Responsive directory page for the 14 named brands.
- Fourteen separate brand landing-page starter files under `sites/`, linked from the directory.
- Clickable directory cards that open each brand's individual page.
- Separate link to the original personal workshop repository.
- Dark executive/celestial visual direction.
- No fabricated reviews, customer numbers, licenses, booking availability, payment links, or operational claims.

## Not yet connected
- Hosting / public deployment
- Custom domain or owned short domain
- Payment processor and deposits
- Booking calendar and appointment confirmations
- Customer database, login, or secure admin
- Business phone numbers, call routing, callback agent
- External APIs and credentials
- Individual brand storefronts and real product/service catalogs

## Cloudflare Pages deployment
Create a new Pages project and connect this repository. Choose branch `business-launch-starter`, set the root directory to `business-launch` and use `.` as the build output directory for a static site (no build command required). If you leave the root directory blank, use `business-launch` as the build output directory. If the interface does not support the root directory setting, use the direct-upload flow with the contents of this folder. A successful deployment will receive a `*.pages.dev` address.

Do not connect the production project to the personal prototype branch. Keep the original `main` branch available for practice and archive use.

## Release checklist
1. Confirm business-to-legal-entity and DBA mapping.
2. Confirm public business contact details and service areas.
3. Verify licenses, permits, insurance, tax and consumer terms as applicable.
4. Add genuine brand imagery and approved copy.
5. Connect payment, booking, customer data and messaging APIs server-side.
6. Test orders, deposits, refunds, cancellations, privacy and security.
7. Publish only the features that pass testing.
