FROM node:22-alpine

WORKDIR /app

COPY package.json tsconfig.json nest-cli.json ./
RUN npm install

COPY scripts ./scripts
COPY src ./src

EXPOSE 4000

CMD ["npm", "run", "dev"]
