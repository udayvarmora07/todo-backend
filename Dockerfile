# =============================================================================
# Todo Backend - Production Dockerfile
# Multi-stage build with TypeScript compilation
# =============================================================================

# Build Arguments
ARG NODE_VERSION=22.17.0

# =============================================================================
# Stage 1: Base image with system deps
# =============================================================================
FROM node:${NODE_VERSION}-slim AS base

# Image metadata
LABEL org.opencontainers.image.title="Todo Backend"
LABEL org.opencontainers.image.description="Todo App Backend API with Express and TypeORM"
LABEL org.opencontainers.image.source="https://github.com/udayvarmora07/todo-backend"
LABEL org.opencontainers.image.vendor="TodoApp"

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    build-essential \
    python3 \
    tini \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# =============================================================================
# Stage 2: Builder
# =============================================================================
FROM base AS builder

WORKDIR /app

# Better layer caching: install deps first
COPY package*.json ./
RUN npm ci --no-audit --no-fund --silent

# Copy full app source
COPY . .

# Build TypeScript
RUN npm run build

# Prune dev dependencies
RUN npm prune --production --silent

# =============================================================================
# Stage 3: Runtime
# =============================================================================
FROM base AS runtime

WORKDIR /app

# Create non-root user
RUN groupadd -g 1001 nodejs \
    && useradd -m -u 1001 -g nodejs nodejs

# Copy built app from builder
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./package.json

USER nodejs

# Set default environment
ENV NODE_ENV=production

EXPOSE 5000

# Health check endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:5000/api/health || exit 1

# Use tini to handle signals properly
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/index.js"]
