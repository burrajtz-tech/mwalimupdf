# MwalimuPDF preview fix

For burrajtz-tech/mwalimupdf at 6db8205. Merge the included src folder into the repository root. Keep all other source files. Review any later edits before replacing files. This is a source update, not a static deployment.

Run npm run check and npm test. Use the existing Pages project and its own build settings for any authorized release. No new database, migration or credential is required.

For full-fidelity previews, check the BROWSER binding, Browser Rendering availability and usage limits on the affected deployment. A missing binding or failed renderer activates a simplified server-generated preview with up to two watermarked images. Each image describes one lesson or one programme row. Long fields may be shortened. The browser normally measures table pagination, so the fallback omits unverified table page totals. The samples are SVG images. Their visible text can be extracted. No additional lesson rows or cover are returned. Paid downloads follow the existing code path.

To verify, open an unpaid test order for each document type, check the watermark and zoom, and confirm the cover and export buttons stay locked. Use a previously verified paid test order to check access without initiating a payment.
