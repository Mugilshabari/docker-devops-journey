# Stage 1: Use Node.js Alpine
FROM node:22-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application source
COPY server.js .

# Expose API Gateway port
EXPOSE 8000

# Start API Gateway
CMD ["npm", "start"]
