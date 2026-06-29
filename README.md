# Quiver

Lightweight, real-time collaborative code-snippet platform built on Node.js and modern web technologies.

Create, edit, and share code blocks across teams with instant syncing via WebSocket, automatically generated syntax-highlighted previews, full version history, edit locking, tagging, and embed support.

## Features

- **Snippet CRUD** — Create, read, update, delete snippets with title, language, content, tags
- **Real-time Collaboration** — Multiple users edit the same snippet simultaneously with Operational Transform (OT)
- **Syntax Highlighting** — Auto-detect or manual language selection with CodeMirror 6 + Lezer grammars
- **Version History** — Every save creates a version; view diff, restore any version
- **Full-text Search** — Search over snippet content, title, and tags via Meilisearch
- **User Authentication** — OAuth 2.0 (GitHub, GitLab, Google) with JWT access/refresh tokens
- **Edit Locking** — Lock a snippet to prevent concurrent edits during review
- **Tagging** — Add/remove tags, filter by tags
- **Embed API** — REST endpoint to generate embeddable HTML/iframe for a snippet
- **Browser Extension** — Chrome/Firefox extension to quickly capture code from any page
- **REST API** — Full CRUD, search, version endpoints for programmatic access
- **Custom Themes** — User-configurable editor and preview themes (light, dark, custom)
- **Snippet Sharing** — Generate shareable links with optional expiration
- **Export** — Export snippets as files or ZIP archive
- **Activity Feed** — Recent changes across team snippets
- **Webhook Notifications** — Notify external services on snippet create/update

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, CodeMirror 6, Tailwind CSS, Vite |
| Backend | Node.js 20 LTS, Express.js, Socket.io, TypeScript |
| Database | PostgreSQL 16 (primary), Redis 7 (caching/pub-sub/sessions) |
| Search | Meilisearch (full-text, typo-tolerant, instant) |
| Auth | OAuth 2.0 (GitHub, GitLab, Google), JWT |
| CI/CD | GitHub Actions, Docker, Kubernetes |
| Monitoring | Prometheus, Grafana, Sentry, Loki |

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- npm

### Development

```bash
# Clone the repo
git clone https://github.com/your-org/quiver.git
cd quiver

# Copy environment file
cp .env.example .env

# Start infrastructure (PostgreSQL, Redis, Meilisearch)
docker-compose up -d postgres redis meilisearch

# Install dependencies
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..

# Run database migrations
npm run migrate

# Seed sample data (optional)
npm run seed

# Start development servers (API on :4000, Client on :5173)
npm run dev
```

### Production

```bash
# Build and start all services
docker-compose up -d --build
```

## API Overview

Base URL: `https://api.quiver.dev/v1`

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/login | OAuth redirect or token exchange |
| POST | /auth/refresh | Refresh access token |
| GET | /users/me | Current user profile |
| GET | /snippets | List snippets (paginated, filterable) |
| POST | /snippets | Create snippet |
| GET | /snippets/:id | Get snippet details |
| PUT | /snippets/:id | Update snippet (creates new version) |
| DELETE | /snippets/:id | Delete snippet |
| GET | /snippets/:id/versions | List all versions |
| GET | /snippets/:id/versions/:version | Get specific version |
| POST | /snippets/:id/lock | Lock snippet |
| DELETE | /snippets/:id/lock | Release lock |
| GET | /snippets/:id/embed | Get embed HTML |
| GET | /search | Full-text search |
| GET | /tags | List all tags |

## License

MIT
