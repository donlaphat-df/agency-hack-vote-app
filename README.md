# Blitz Voter

A voting system for workshop projects, scored with the **Blitz Score** (Blitzscaling
S-Curve check) from Far East Fame Line *Before Workshop 2*.

Each project is rated 1–5 on five factors. A total **below 12** means "go back and
revise the idea, don't push forward".

| Factor | Question (TH) |
|---|---|
| Market Size | ตลาดนี้ใหญ่พอให้โต 10 เท่าใน 3 ปีไหม |
| Network Effects | ยิ่งมีผู้ใช้มาก บริการยิ่งมีค่าขึ้นไหม |
| Distribution | เราใช้ฐานลูกค้า/ช่องทางเดิมเข้าถึงตลาดได้ไหม |
| Gross Margin | ขายเพิ่ม 1 หน่วย ต้นทุนเพิ่มน้อยมากไหม |
| Speed to MVP | ทีมเราสร้างตัวพิสูจน์ไอเดียได้ใน 2 ชม. ไหม |

## Pages
- `/` — voting UI (pick 1–5 per factor, live total, PASS/REVISE).
- `/admin.html` — add/edit/delete projects (10–15 recommended). Needs the admin key.
- `/results.html` — live leaderboard, auto-refresh every 5s.

## Run locally
```bash
npm install
npm start          # http://localhost:3000
```
Data persists to `data/store.json` (gitignored).

## Deploy to Railway
1. Push this folder to a GitHub repo.
2. Railway → **New Project → Deploy from GitHub repo** → pick the repo.
3. Railway auto-detects Node and runs `npm start` (`PORT` is injected).
4. Set env var `ADMIN_KEY` to your own password under **Variables**.
5. (Optional) Add a **Volume** mounted at `/app/data` so `store.json` survives redeploys.

## Export results to Excel
On `/admin.html`, click **⬇ Export to Excel (.xlsx)** to download all results as an
Excel file with two sheets:
- **Summary** — one row per project (rank, votes, average total, PASS/REVISE, per-factor averages).
- **Votes** — the raw log of every individual vote.

No Microsoft account or setup required.
