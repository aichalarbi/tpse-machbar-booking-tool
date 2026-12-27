# tpse-machbar-booking-tool
Web-based booking system for machBAR@PTW – TPSE Project, TU Darmstadt

## Run with Bun

Install Bun first, then install each app's dependencies in its directory.
Run the backend and frontend in separate terminals:

```powershell
cd backend
bun install
bun run start
```

```powershell
cd frontend
bun install
bun run dev
```

The frontend runs on the Vite URL printed in its terminal. The backend listens
on `http://localhost:3000`. MySQL must also be running and configured in
`backend/.env`.

To run backend unit tests:

```powershell
cd backend
bun test
```
