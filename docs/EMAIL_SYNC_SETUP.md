# Gmail sync: one-time setup

Email sync reads job-related emails from your Gmail (read-only) and updates the
tracker: "thanks for applying" → Applied, interview invites → Interview,
rejections → Rejected, offers → Offered. Applications it didn't know about are
added. It runs every 4 hours while the backend is up, and on "Sync now".

Because it's your own app, you need your own Google OAuth client. This takes about 10 minutes and is free.

## 1. Create a Google Cloud project
1. Go to https://console.cloud.google.com/ and create a project (e.g. "Resume Studio").
2. **APIs & Services → Library**: search **Gmail API** and click **Enable**.

## 2. Configure the consent screen
1. **APIs & Services → OAuth consent screen** (or "Google Auth Platform → Branding").
2. User type **External**. App name "Resume Studio", your email as support and developer contact.
3. **Scopes / Data access**: add `.../auth/gmail.readonly`.
4. **Audience / Test users**: add your own Gmail address. Leaving the app in
   **Testing** mode is fine for personal use (Google may ask you to reconnect
   about once a week in testing mode).

## 3. Create the OAuth client
1. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
2. Application type **Web application**.
3. Authorized redirect URI: `http://localhost:8000/api/email/callback`
4. Copy the **Client ID** and **Client secret**.

## 4. Add them to `.env`
```
GOOGLE_CLIENT_ID=...apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:8000/api/email/callback
FRONTEND_URL=http://localhost:3000
```
Restart the backend, open **Tracker → Email sync → Connect Gmail**, and approve.

## What it reads and stores
- It only searches for emails that look job-related (subjects like application,
  interview, offer, "next steps"), from the last 30 days on first sync, then only new ones.
- Each matching email's sender, subject and text is sent to OpenAI to classify it.
- It stores only Gmail message IDs (so nothing is processed twice), the status
  changes, and a one-line summary in the application's timeline. Email bodies are not stored.
- The Gmail token is encrypted in the database with a key derived from `SECRET_KEY`
  (or `EMAIL_TOKEN_KEY`). Changing that key means reconnecting Gmail.
- **Disconnect** revokes access at Google and deletes the token. You can also
  remove access at https://myaccount.google.com/permissions.
