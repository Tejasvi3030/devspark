# Store Rating Platform

A full-stack store-rating application based on the supplied FullStack Intern Coding Challenge.

## Tech stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MySQL
- Authentication: JWT + bcrypt

## Roles
- **System Administrator**: dashboard totals; create stores/users/admins; list/filter users and stores.
- **Normal User**: register/login; browse/search stores; submit or update a 1–5 rating.
- **Store Owner**: view ratings submitted for their store and their average rating.

## Requirements
- Node.js 18+
- MySQL 8+

## Setup

### 1. Create the database
Run the SQL in `database/schema.sql` using MySQL Workbench or the MySQL CLI.

### 2. Configure the backend
```bash
cd backend
cp .env.example .env
```
Edit `.env` with your MySQL credentials and a long random `JWT_SECRET`.

Install and start:
```bash
npm install
npm run dev
```
The API runs at `http://localhost:5000`.

### 3. Configure the frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite, normally `http://localhost:5173`.

## First administrator
For safety, public registration only creates normal users. Create the first administrator directly in MySQL after generating a bcrypt hash, or temporarily use the seed script:
```bash
cd backend
npm run seed:admin
```
Set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and database variables in `.env` first. The seed script creates an administrator if that email does not already exist.

## Validation implemented
- Name: 20–60 characters
- Address: max 400 characters
- Password: 8–16 characters, at least one uppercase letter and one special character
- Email: standard email format

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/stores`
- `POST /api/stores` (admin)
- `GET /api/admin/dashboard` (admin)
- `GET /api/admin/users` (admin)
- `POST /api/admin/users` (admin)
- `GET /api/admin/stores` (admin)
- `GET /api/admin/users/:id` (admin)
- `POST /api/ratings` (normal user; creates or updates the user's rating for a store)
- `GET /api/owner/dashboard` (store owner)

## GitHub
Initialize and push:
```bash
git init
git add .
git commit -m "Build store rating platform"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Never commit your `.env` file or real credentials.
