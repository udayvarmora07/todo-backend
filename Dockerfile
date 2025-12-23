# =============================================================================
# Stage 1: Base image with system deps + dumb-init
# =============================================================================
FROM node:22.17.0-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    build-essential \
    python3 \
    dumb-init \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# =============================================================================
# Stage 2: Builder
# =============================================================================
FROM base AS builder

WORKDIR /app

# Better layer caching: install deps first
COPY package*.json ./
RUN npm install --no-audit --no-fund --silent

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
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# Set ownership
RUN chown -R nodejs:nodejs /app

USER nodejs

# Set default environment
ENV NODE_ENV=production

EXPOSE 5000

# Health check endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:5000/api/health || exit 1

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]

