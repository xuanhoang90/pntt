# Phàm Nhân Tu Tiên - bản web tĩnh

- `data/`  : file TXT gốc (nguồn)
- `build.js`: tách thành từng chương + sinh `docs/index.json`  (`node build.js`)
- `docs/`  : site tĩnh để deploy (GitHub Pages)
- `Code.js` + `Index.html`: bản Google Apps Script cũ (không cần cho site tĩnh)

## Deploy GitHub Pages
1. Đẩy repo lên GitHub (có cả `data/` và `docs/`).
2. Settings → Pages → Source: "Deploy from a branch" → Branch `main`, thư mục `/docs`.
3. Mở `https://<user>.github.io/<repo>/`.

## Thêm / sửa chương
Sửa file trong `data/`, chạy `node build.js`, commit lại `docs/`.
