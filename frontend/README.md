# Frontend

## Local checkout

Copy `.env.example` to `.env`, keep `VITE_LOCAL_CHECKOUT=true`, then run:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

In development, the local checkout is available at `/checkout` and does not
require the API.
Set `VITE_LOCAL_CHECKOUT=false` to use the standard authenticated checkout
instead. Restart the dev server after changing the flag.