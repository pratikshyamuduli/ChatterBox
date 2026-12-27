# ChatterBox

A mini social app. Sign up, share text or photos, like and comment on posts, and chat one-to-one.

- **Live app:** https://chatterbox-social.vercel.app
- **API:** https://chatterbox-a8rd.onrender.com ([health check](https://chatterbox-a8rd.onrender.com/health))

> The API runs on a free server that sleeps when nobody uses it. The first visit can take about a minute while it wakes up. The app shows a message while you wait.

## Demo login

| Email | Password |
| --- | --- |
| `demo@example.com` | `demo1234` |

On the login page, **Use demo account** fills these in for you. You can also read the feed without logging in.

The demo account can post, like, comment and chat. Its profile can't be edited, because everyone shares it.

## Features

- Sign up and log in, and stay logged in after a refresh
- Create posts with text, an image, or both, with a preview and upload progress
- Public feed with infinite scroll, sorted by latest, most liked or most commented
- Likes and comments that appear instantly, and are undone if the server fails
- See the usernames of people who liked or commented
- Double-tap an image to like it
- Profiles with a photo, name, headline and bio, which the owner can edit
- Crop, replace or remove a profile photo, shown everywhere in the app
- Suggested profiles: a "People to discover" row in the feed with recently active people
- One-to-one chat with live messages, photos, replies, hearts and unsend
- Typing dots, "Seen", unread counts and online status in chat
- Light and dark mode, remembered between visits
- Full screen on phones, and inside a phone frame on wider screens

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React (Vite, JavaScript), Material UI, Motion, React Router, Axios, Socket.IO client |
| Backend | Node.js, Express, Mongoose, JSON Web Tokens, bcryptjs, Multer, Socket.IO, google-auth-library |
| Storage | MongoDB Atlas for data, Cloudinary for images |
| Hosting | Vercel for the frontend, Render for the backend |

## Folder structure

```
backend/
  seed/          sample data and the script that adds it
  src/
    routes/      auth, posts, users and chat endpoints
    models.js    the two collections: users and posts
    services.js  feed paging, likes and saving messages
    chatQueries.js  reading and changing conversations
    realtime.js  live updates with Socket.IO
    people.js    profile photos and what others may see
    google.js    checks Google sign-in tokens
    ...          auth, validation, uploads, rate limit, errors
frontend/
  public/        logo and app icons
  src/
    api/         API client and saved login
    components/  post card, composer, sheets, forms
    context/     login state, chat state and pop-up notices
    hooks/       post paging, instant likes and chat gestures
    layout/      phone frame, side panel, top and bottom bars
    pages/       feed, chat, profile, login, signup
logo/            original logo files
```

## Run it locally

You need Node.js 24, a MongoDB Atlas database and a Cloudinary account.

1. Clone the repo:
   ```bash
   git clone https://github.com/pratikshyamuduli/ChatterBox.git
   cd ChatterBox
   ```
2. In both `backend` and `frontend`, copy `.env.example` to `.env`.
3. In `backend/.env`, fill in `MONGO_URI`, `JWT_SECRET` (any long random text) and `CLOUDINARY_URL`.
   Google sign-in is experimental and off by default. To try it, put the same client ID in `GOOGLE_CLIENT_ID` (backend) and `VITE_GOOGLE_CLIENT_ID` (frontend).
4. Start the backend:
   ```bash
   cd backend
   npm install
   npm run seed   # optional: adds the demo account and sample posts
   npm start
   ```
5. In a second terminal, start the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
6. Open http://localhost:5173.

## API

Endpoints marked "Yes" need an `Authorization: Bearer <token>` header.

| Method | Path | Login | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | No | Create an account and get a token |
| POST | `/api/auth/login` | No | Log in and get a token |
| POST | `/api/auth/google` | No | Off by default. Log in or sign up with a Google token. New people also send a `username` |
| POST | `/api/auth/google/connect` | Yes | Off by default. Connect Google to my account |
| GET | `/api/auth/me` | Yes | The logged-in user |
| GET | `/api/posts?sort=&cursor=` | No | Feed. `sort` is `latest`, `liked` or `commented` |
| POST | `/api/posts` | Yes | Create a post with `text`, an `image` file, or both |
| PUT | `/api/posts/:id/like` | Yes | Like a post |
| DELETE | `/api/posts/:id/like` | Yes | Remove a like |
| GET | `/api/posts/:id/comments` | No | Comments on a post |
| POST | `/api/posts/:id/comments` | Yes | Add a comment |
| GET | `/api/users/suggested` | No | Up to 8 recently active people |
| GET | `/api/users/:id` | No | Public profile |
| PATCH | `/api/users/:id` | Yes | Edit my profile: `name`, `headline`, `bio`, an `image` file or `removePhoto` |
| GET | `/api/users/:id/posts?cursor=` | No | One user's posts |
| GET | `/api/users?search=` | Yes | Find people by username |
| GET | `/api/chat` | Yes | My conversations |
| GET | `/api/chat/:userId` | Yes | My conversation with one person |
| POST | `/api/chat/:userId` | Yes | Send a message with `id`, `text`, an `image` file and `replyTo` |
| POST | `/api/chat/:userId/read` | Yes | Mark their messages as read |
| PUT | `/api/chat/:userId/messages/:messageId/heart` | Yes | Heart a message |
| DELETE | `/api/chat/:userId/messages/:messageId/heart` | Yes | Remove a heart |
| DELETE | `/api/chat/:userId/messages/:messageId` | Yes | Unsend my message |
| GET | `/health` | No | Server and database status |

## Design decisions

- **Two collections.** The database has only `users` and `posts`. Likes and comments live inside their post, so one read returns the post with its likes and counts. Each like or comment changes the list and its count in a single update, so the two can't disagree.
- **Chat inside user documents.** Each person has their own copy of a conversation, limited to the last 100 messages. Opening a chat reads one document, and nobody can reach a conversation they are not part of. Every change updates both copies in one transaction, so they always match.
- **Safe retries.** The app gives each message its id before sending. If a reply from the server gets lost and the message is sent again, the server recognises the id and doesn't save it twice.
- **Photos looked up, not copied.** Posts, comments and chats store a person's id, not their photo. Each response adds the photos of everyone on that page, found with one query. A new photo then shows everywhere, even on old posts.
- **Cursor paging.** The app sends the id of the last post it has and gets the next 10 older ones. With page numbers, a new post would shift everything and cause repeats. "Most liked" and "Most commented" return the top 30 instead, because their order keeps changing.
- **Instant likes.** The heart and count change before the server replies, and go back if the request fails. Extra taps are ignored while a request is running. The database also refuses a second like from the same person.
- **Mobile-first phone frame.** The app is designed for a phone screen. At 768px and wider, the same app sits inside a phone outline next to a side panel, so there is only one layout to build and test.

## Future work

- Google sign-in: the code is in place, but it is turned off until it has been tested with real Google accounts
- An Android app built from the same code
