# API de Pedidos (Node.js + PostgreSQL + Swagger)

API em **Node.js (JavaScript)** para CRUD de pedidos, com persistência em **PostgreSQL** e documentação **Swagger**.

## Requisitos

- Node.js 18+
- PostgreSQL 14+ (ou Docker)

## Configuração

1. Copie `.env.example` para `.env` e ajuste se necessário (a API carrega esse arquivo automaticamente com `dotenv`).
2. (Opcional) Se não tiver PostgreSQL configurado no sistema, inicie o PostgreSQL local do projeto:

```bash
npm run db:start
```

## Como executar

```bash
npm install
npm start
```

Modo desenvolvimento:

```bash
npm run dev
```

Os comandos `start` e `dev` já executam `npm run db:start` automaticamente antes da API.

API: `http://localhost:3000`  
Swagger UI: `http://localhost:3000/docs`

## Como executar com Docker

Subir API + PostgreSQL com Docker Compose:

```bash
docker compose up --build
```

Após subir:

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/docs`

Parar os containers:

```bash
docker compose down
```

Parar e remover volumes (limpa dados do banco):

```bash
docker compose down -v
```

Variáveis obrigatórias usadas pela conexão:

- `PGHOST`
- `PGPORT`
- `PGDATABASE`
- `PGUSER`
- `PGPASSWORD`

Para encerrar o PostgreSQL local do projeto:

```bash
npm run db:stop
```

## Endpoints

- `POST /order`
- `GET /order/:orderId`
- `GET /order/list`
- `PUT /order/:orderId`
- `DELETE /order/:orderId`

## Exemplo de criação

```bash
curl --location 'http://localhost:3000/order' \
--header 'Content-Type: application/json' \
--data '{
  "numeroPedido": "v10089015vdb-01",
  "valorTotal": 10000,
  "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
  "items": [
    {
      "idItem": "2434",
      "quantidadeItem": 1,
      "valorItem": 1000
    }
  ]
}'
```

## Mapeamento aplicado

- `numeroPedido -> orderId` (remove sufixo após `-`, ex.: `-01`)
- `valorTotal -> value`
- `dataCriacao -> creationDate` (ISO UTC)
- `items[].idItem -> productId` (inteiro)
- `items[].quantidadeItem -> quantity`
- `items[].valorItem -> price`

Exemplo de saída persistida/retornada:

```json
{
  "orderId": "v10089015vdb",
  "value": 10000,
  "creationDate": "2023-07-19T12:24:11.529Z",
  "items": [
    {
      "productId": 2434,
      "quantity": 1,
      "price": 1000
    }
  ]
}
```

## Estrutura SQL criada

Tabela `"Order"`:

- `orderId` (PK)
- `value`
- `creationDate`

Tabela `"Items"`:

- `orderId` (FK para `"Order".orderId`)
- `productId`
- `quantity`
- `price`

## Status HTTP

- `201` criação
- `200` leitura/listagem/atualização
- `204` remoção
- `400` validação
- `404` não encontrado
- `409` conflito
- `500` erro interno
