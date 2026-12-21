# Resume Studio – browser extension

Save the job you're looking at to your Resume Studio tracker in one click,
jump straight into tailoring your resume for it, and mark it applied.

Works on LinkedIn, Greenhouse, Lever, Workday, Ashby, and most company career
pages (anything that publishes standard `JobPosting` data). On other pages,
**highlight the job description** before opening the popup and that text is used.

## Install (Chrome, Edge, Brave)

1. Start the backend (`uvicorn main:app --port 8000`) and frontend (`npm run dev`).
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and pick this `extension/` folder.
4. Pin "Resume Studio – Save Job" from the puzzle-piece menu.

## Use

1. Open a job posting and click the Resume Studio icon.
2. Log in once with your Resume Studio account.
3. Check the role, company and description it found (edit if needed), then:
   - **Save to tracker**: adds it with status "Saved" (the same link is never added twice)
   - **Tailor resume ↗**: opens Resume Studio with the job filled in; saving there updates the same tracker entry
   - **Mark applied**: sets the status to "Applied" with today's date

The ⚙ button sets the backend and app URLs if you don't run them on
`localhost:8000` / `localhost:3000`.

## Privacy

The extension only reads the page when you open the popup (`activeTab`), and
only sends what you see in the popup to your own Resume Studio backend.
