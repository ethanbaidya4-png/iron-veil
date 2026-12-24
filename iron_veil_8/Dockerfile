FROM node:20-alpine
WORKDIR /app
COPY package.json server.js ./
COPY index.html manifest.webmanifest ./
ENV NODE_ENV=production
ENV PORT=8787
ENV DATA_DIR=/data
RUN mkdir -p /data && chmod 700 /data
EXPOSE 8787
CMD ["npm", "start"]
