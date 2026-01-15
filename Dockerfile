FROM node:18-alpine AS backend-deps

# Install backend dependencies
WORKDIR /app/backend
COPY ./backend/package*.json ./
RUN npm install --production

FROM nginx:alpine

# Install Node.js
RUN apk add --no-cache nodejs npm

# Copy HTML files
COPY ./html /usr/share/nginx/html

# Copy nginx configuration
COPY ./config/nginx.conf /etc/nginx/conf.d/default.conf
COPY ./config /etc/webstack/config

# Copy backend
COPY ./backend /app/backend
COPY --from=backend-deps /app/backend/node_modules /app/backend/node_modules

# Create startup script
RUN echo '#!/bin/sh' > /start.sh && \
    echo 'cd /app/backend && node server.js &' >> /start.sh && \
    echo 'nginx -g "daemon off;"' >> /start.sh && \
    chmod +x /start.sh

# Expose ports
EXPOSE 80

# Start both services
CMD ["/start.sh"]
 
