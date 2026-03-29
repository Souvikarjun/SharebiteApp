# SharebiteApp

React Native mobile client plus a local Prisma backend for Sharebite.

## Run the app

1. Install app dependencies

   ```bash
   npm install
   ```

2. Install backend dependencies

   ```bash
   npm --prefix ./backend install
   ```

3. Start the backend

   ```bash
   npm run backend:dev
   ```

4. Start the Android app

   ```bash
   npm run android
   ```

## API base URL

Default emulator URL:

```text
http://10.0.2.2:4000/api
```

## Seeded accounts

- `admin@sharebite.local` / `password123`
- `donor@sharebite.local` / `password123`
- `ngo@sharebite.local` / `password123`
- `rider@sharebite.local` / `password123`

## Verification

- `cmd /c npx tsc --noEmit`
- `cmd /c npx tsc --noEmit` in `backend`
- `GET http://127.0.0.1:4000/api/health`
- `POST http://127.0.0.1:4000/api/auth/login`
