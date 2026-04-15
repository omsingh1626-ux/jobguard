# JobGuard Full Stack React Updated

## Folders
- `frontend/` React routing layer with one JSX page file per original HTML page.
- `backend/` Node/Express + Flask helper files copied from the original project.

## Run frontend
```bash
cd frontend
npm install
npm start
```

## Run backend
```bash
cd backend
npm install
npm start
```

## Notes
- `Community.html` was removed.
- All other original pages were copied into `frontend/public/static-pages/`.
- The React JSX pages point to those copied pages so no page component is missing in `src/pages`.
