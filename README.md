# 文學實驗室

單頁靜態網站（GitHub Pages）。課表改 `data/syllabus-litlab.json`，其他文字改 `index.html`。
主題插圖在 `images/units/`，換圖就蓋掉同名檔（或改 JSON 的 `image`、`imageAlt`）。
`archive/` 是原本的多頁網站（首頁、教學實驗室、工具、專欄），暫不連結，以後要用再搬回。
推送前執行 `node check.js`（需要 Playwright）。本機預覽：`python3 -m http.server`，再開 http://localhost:8000

## 這是公開 repo

- 放進來的東西任何人都讀得到；刪掉的內容仍留在 git 歷史。
- 上架流程：記錄 → 討論 → 雲端底稿 → 老師確認 → 放進 repo。
- `images/` 放作品、板書照；拍到學生背影的，須經家長書面同意，且名牌、班級座號、校徽打碼。不放看得到臉的照片。一律先清除 EXIF/GPS。
- 不放學生姓名、座號、同意書、私人試算表連結、任何金鑰。
- 書封與電影劇照暫不放；要放時逐張確認合理使用並註明出處。
