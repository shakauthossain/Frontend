# Development stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package.json and lock file first (better caching)
COPY package*.json ./
COPY bun.lockb ./

# Install dependencies (using npm for compatibility)
RUN npm ci

# Copy the rest of the project files
COPY . .

# Expose Vite dev server port (matches vite.config.ts)
EXPOSE 8080

# Default command for development (--host 0.0.0.0 to accept external connections)
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "8080"]
