# Quick Run Guide

Follow these steps to start the local development stack:

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Start the Convex development server** (keep this running)
   ```bash
   npx convex dev
   ```
3. **Ensure the development user exists**
   ```bash
   npx convex run users:ensureDevUser
   ```
4. **Start the Next.js app in another terminal**
   ```bash
   npm run dev
   ```

Once these processes are running, open http://localhost:3000 to access the app. The development environment automatically signs you in as the seeded test user with enterprise-level credits.
