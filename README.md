# Contacts

Desktop address book that stores contacts in a local PostgreSQL database.

## Features

- Create, edit, and delete contacts
- Fields: first name, last name, nickname, street address, city, state, zip, phone, email, comment
- Browse the full list and select a contact to edit
- Search across any field

## Prerequisites

- Node.js 22+ (see `.nvmrc`)
- PostgreSQL 16+ running locally

This project expects a database named `contacts` on `localhost:5432` (default Homebrew user, no password). Override with `DATABASE_URL` if needed.

## Setup

```bash
# Start PostgreSQL (Homebrew example)
brew services start postgresql@16
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
createdb contacts   # if it does not exist yet

npm install
npm run db:setup    # optional; the app also creates the table on launch
```

## Run

```bash
nvm use   # Node 22+
npm run dev
```

If Electron fails with `Cannot read properties of undefined (reading 'whenReady')`, unset `ELECTRON_RUN_AS_NODE` in your shell (`unset ELECTRON_RUN_AS_NODE`). The npm scripts already clear it.

## Build

```bash
npm run build
npm run preview
```
