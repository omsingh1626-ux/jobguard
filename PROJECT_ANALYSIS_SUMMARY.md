# JobGuard React Conversion Mapping

| Old HTML file | React page component | Route | Notes |
|---|---|---|---|
| `Home.html` | `src/pages/Home.jsx` | `/` | Home landing page |
| `Login.html` | `src/pages/Login.jsx` | `/login` | Login + register view |
| `Dashboard.html` | `src/pages/Dashboard.jsx` | `/dashboard` | User dashboard |
| `ResumeCheck.html` | `src/pages/ResumeCheck.jsx` | `/resume-check` | Resume analyzer page |
| `ScamCheck.html` | `src/pages/ScamCheck.jsx` | `/scam-check` | Scam detection page |
| `Jobs.html` | `src/pages/Jobs.jsx` | `/jobs` | Job listings page |
| `PostJob.html` | `src/pages/PostJob.jsx` | `/post-job` | Job posting form |
| `Profile.html` | `src/pages/Profile.jsx` | `/profile` | Profile/settings page |
| `About.html` | `src/pages/About.jsx` | `/about` | About page |
| `Contact.html` | `src/pages/Contact.jsx` | `/contact` | Contact form page |
| `Awareness.html` | `src/pages/Awareness.jsx` | `/awareness` | Scam awareness page |
| `Tips.html` | `src/pages/Tips.jsx` | `/tips` | Resume tips page |
| `ADMINISTRATOR.html` | `src/pages/Admin.jsx` | `/admin` | Administrator panel |
| `red.html` | `src/pages/RedirectHandler.jsx` | `/redirect` | Redirect / helper page |

Removed:
- `Community.html` was removed from the React project.
- Direct links to `Community.html` were removed from copied static pages where they existed.

JS logic movement:
- Original page HTML, CSS, and inline JavaScript remain inside `frontend/public/static-pages/*.html` so the page behavior stays as close as possible to the source.
- Each React page component is a dedicated JSX wrapper that renders its matching original page through `src/components/StaticPageFrame.jsx`.
- Backend files were kept separately under `backend/`.