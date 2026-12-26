# Avto katalog

Express + PostgreSQL (PGlite) + JWT. Frontend: `public/`, backend: `server.js`.

## Ishga tushirish
1. `npm install`
2. `.env.example` asosida `.env` yarating. Parol xeshi: `node -e "const c=require('crypto');const s=c.randomBytes(8).toString('hex');console.log(s+':'+c.scryptSync(process.argv[1],s,32).toString('hex'))" PAROL`
3. `npm start` -> http://localhost:3000

`npm test` — 401/200 va saqlanishni tekshiradi.

## API
| So'rov | Token |
|---|---|
| POST /api/login | yo'q |
| GET /api/cars | yo'q |
| PUT /api/cars/:id | kerak |
| DELETE /api/cars/:id | kerak |
