# TradeNest
Marketplace (books, digital files, goods, services, rentals, jobs, barter) with private chat.

## Deploy
1. MongoDB Atlas: create a cluster and database user, allow network access for your Render service, copy the connection string.
2. GitHub: create a repository and upload all files in this folder (never upload `.env`).
3. Render: New > Blueprint > choose the repository, then fill in MONGODB_URI, OWNER_EMAIL, OWNER_PASSWORD.

The owner account is created on first start. The owner grants or removes admin rights under Menu > Admin.

## Run locally
`npm install`, copy `.env.example` to `.env`, then `node --env-file=.env server.js`

## Limits
- Messages are encrypted in the database, not end to end: whoever holds MESSAGE_KEY can read them. Attachments are not encrypted.
- Do not change MESSAGE_KEY later, or old messages become unreadable.
- No online payment: buyers and sellers arrange it, then confirm the order.
- Files are stored in MongoDB, max 5 MB each.
- No email verification or password reset yet.

GitHub Pages cannot run this app; use Render.

## Vision

A single beautiful platform that can host:

- **Apps** (mobile, desktop, games, tools)
- **Websites & Web Apps**
- **Files** of every kind
- **Videos**
- **Bookstore & Library**
- **Online Market / Shop**
- Open uploads by anyone, grouped by type
- Optimized for computer and mobile

This repository is the high-quality foundation and public showcase of that vision.

## Projects by Gizachew

- [Mind Summit](https://github.com/GizachewL/mind-summit) — Bilingual brain-challenge game
- [Gebeta](https://github.com/GizachewL/gebeta) — Traditional Ethiopian strategy game

---

Built with care by Gizachew.  
The best websites start with a clear vision and excellent foundations.
