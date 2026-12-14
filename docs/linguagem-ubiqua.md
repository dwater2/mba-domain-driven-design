# Linguagem ubiqua

## Pedido
Compra realizada por um cliente para um lugar de uma seção. Pode estar pendente, pago ou cancelado.

## Cancelamento
Comando que muda um pedido para `CANCELLED` e o impede de ser cancelado novamente.

## Lugar
Entidade filha de uma seção que pode estar publicada, disponível ou reservada.

## Lugar disponível
Lugar cujo estado `is_reserved` é falso e que pode ser escolhido em uma nova compra.

## Trava de reserva
Registro `SpotReservation` associado ao lugar e ao cliente que o reservou.

## Liberação de lugar
Reação ao cancelamento que altera o lugar para disponível e remove sua trava de reserva.

## Lista de espera
Agregado separado por evento e seção que guarda a ordem de chegada dos clientes interessados.

## Entrada
Entidade filha da lista de espera contendo cliente, status e ordem de chegada.

## Entrada pendente
Entrada ainda sem aviso de vaga disponível. Um cliente não pode ter outra entrada pendente na mesma fila.

## Cliente notificado
Entrada cujo status mudou para `NOTIFIED` após a liberação de um lugar.

## Esgotamento
Uma seção está esgotada quando não possui nenhum lugar publicado ainda não reservado.

## Oferta de lugar
Aviso de que um lugar foi liberado para o primeiro cliente pendente. Não reserva nem dá prioridade ao cliente.

## Política de lugar liberado
Reação que procura a lista da seção e notifica a primeira entrada pendente.

## Evento de domínio
Fato registrado pelo agregado e usado para desacoplar reações dentro do mesmo sistema.

## Evento de integração
Representação externa de um evento de domínio usada pelo app de e-mails.
