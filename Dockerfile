# imagem base
FROM node:20-alpine

# diretório da aplicação
WORKDIR /app

# copiar dependências
COPY package*.json ./

# instalar dependências
RUN npm install

# copiar código
COPY . .

# build do typescript
RUN npm run build

# rodar o servidor MCP (stdio)
CMD ["node", "dist/index.js"]