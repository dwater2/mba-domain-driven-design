# MBA Full Cycle - Domain Driven Design

Este repositório contém o código-fonte e material didático do curso de Domain Driven Design do MBA Full Cycle.

O projeto é feito com Nestjs, mas o conteúdo é independente de linguagem ou framework.

## Pré-requisitos

- Node.js 18+
- Docker

## Desenvolvimento

Suba a infraestrutura:

```bash
docker compose up -d
```

Instale as dependências e prepare o banco:

```bash
npm install
npx mikro-orm schema:fresh --run
```

Inicie a API principal e o consumidor de e-mails em processos separados:

```bash
npm run start:dev
npx nest start emails
```

Execute a suíte:

```bash
npm test
```

Após os testes de infraestrutura que chamam `orm.schema.refreshDatabase()`, recrie o banco antes de iniciar a API:

```bash
npx mikro-orm schema:fresh --run
```

Use o arquivo [api.http](./api.http) para reproduzir o fluxo completo.

## Design da feature de lista de espera

O agregado `WaitingList` foi mantido fora de `Event` porque tem seu próprio ciclo de consistência: ordem de chegada, duplicidade de clientes pendentes e promoção da primeira entrada. Ampliar o agregado `Event` faria a lista de espera compartilhar transações e tamanho excessivo com seções e lugares. Os IDs de evento e seção preservam a relação entre os limites sem acoplar os objetos.

O cancelamento segue uma cadeia baseada em reações: `POST cancel` chama `Order.cancel()`, que registra `OrderCancelled`; o `OrderCancelledHandler` localiza o evento pelo `event_spot_id`, libera o spot e remove a `SpotReservation`, registrando `EventSpotReleased`; o `EventSpotReleasedHandler` promove a primeira entrada pendente da `WaitingList`; essa promoção registra `SpotOfferedToWaitingCustomer`, que vira `SpotOfferedToWaitingCustomerIntegrationEvent` e atravessa a fila Bull `integration-events`, o RabbitMQ exchange `amq.direct` e o `ConsumerService` do app de e-mails.

Artefatos de DDD:

- [Event Storming](./docs/event-storming.excalidraw)
- [Linguagem ubíqua](./docs/linguagem-ubiqua.md)

## Executar o projeto

Suba as aplicações MySQL, RabbitMQ e Redis:

```bash
docker-compose up -d
```

Instale as dependências do Node.js:

```bash
npm install
```

Use o arquivo `api.http` como referência para fazer as requisições HTTP. Este arquivo funciona com a extensão [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) do VSCode.

## Professor

<a href="https://github.com/argentinaluiz">
    <img src="https://avatars.githubusercontent.com/u/4926329?v=4?s=100" width="100px;" alt=""/>
    <br />
    <sub>
        <b>Luiz Carlos</b>
    </sub>
</a>
