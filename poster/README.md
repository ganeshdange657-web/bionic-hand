# Poster

![Poster preview](bionic-hand-poster-thumb.jpg)

| File | Use |
|---|---|
| [`bionic-hand-poster.pdf`](bionic-hand-poster.pdf) | **Print this.** A1 portrait, 594 × 841 mm, vector text and graphics — scales cleanly to A0, A2 or A3. |
| [`bionic-hand-poster.png`](bionic-hand-poster.png) | Full-size image (2245 × 3179 px) for screens and slides. |
| [`bionic-hand-poster-thumb.jpg`](bionic-hand-poster-thumb.jpg) | Small preview used on the website. |
| [`bionic-hand-poster.html`](bionic-hand-poster.html) | Editable source (HTML + CSS). |
| [`qr-website.svg`](qr-website.svg) | QR code → https://ganeshdange657-web.github.io/bionic-hand/ |
| [`img/`](img/) | Poster-specific photo crops (other images come from `../assets/img/`). |

## Printing tips

- Print the PDF at **100 % / actual size** on A1 paper, or choose *fit to page* for another A-size.
- Colours are designed for a white background; matte or satin paper works well.
- Scan the QR code on a proof print before the final print run.

## Editing and rebuilding

1. Edit the text in `bionic-hand-poster.html` (open it through a local server to preview, e.g. `python -m http.server` in the repository root, then visit `/poster/bionic-hand-poster.html`).
2. Re-export the PDF and PNG with Chrome or Edge:

   ```powershell
   powershell -ExecutionPolicy Bypass -File poster\build-poster.ps1
   ```

3. Regenerate the small preview `bionic-hand-poster-thumb.jpg` (509 × 720 px) from the PNG if the layout changed.
