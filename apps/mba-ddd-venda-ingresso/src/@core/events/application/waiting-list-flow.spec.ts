import { MikroORM, MySqlDriver } from '@mikro-orm/mysql';
import { ApplicationService } from '../../common/application/application.service';
import { DomainEventManager } from '../../common/domain/domain-event-manager';
import { UnitOfWorkMikroOrm } from '../../common/infra/unit-of-work-mikro-orm';
import {
  CustomerSchema,
  EventSchema,
  EventSectionSchema,
  EventSpotSchema,
  OrderSchema,
  PartnerSchema,
  SpotReservationSchema,
  WaitingListEntrySchema,
  WaitingListSchema,
} from '../infra/db/schemas';
import { Customer } from '../domain/entities/customer.entity';
import { Partner } from '../domain/entities/partner.entity';
import { Order } from '../domain/entities/order.entity';
import { SpotReservation } from '../domain/entities/spot-reservation.entity';
import { WaitingList } from '../domain/entities/waiting-list.entity';
import { WaitingListEntryStatus } from '../domain/entities/waiting-list-entry.entity';
import { CustomerMysqlRepository } from '../infra/db/repositories/customer-mysql.repository';
import { PartnerMysqlRepository } from '../infra/db/repositories/partner-mysql.repository';
import { EventMysqlRepository } from '../infra/db/repositories/event-mysql.repository';
import { OrderMysqlRepository } from '../infra/db/repositories/order-mysql.repository';
import { SpotReservationMysqlRepository } from '../infra/db/repositories/spot-reservation-mysql.repository';
import { WaitingListMysqlRepository } from '../infra/db/repositories/waiting-list-mysql.repository';
import { OrderService } from './order.service';
import { PaymentGateway } from './payment.gateway';
import { OrderCancelled } from '../domain/events/domain-events/order-cancelled.event';
import { EventSpotReleased } from '../domain/events/domain-events/event-spot-released.event';
import { OrderCancelledHandler } from './handlers/order-cancelled.handler';
import { EventSpotReleasedHandler } from './handlers/event-spot-released.handler';
import { SpotOfferedToWaitingCustomer } from '../domain/events/domain-events/spot-offered-to-waiting-customer.event';
import { SpotOfferedToWaitingCustomerIntegrationEvent } from '../domain/events/integration-events/spot-offered-to-waiting-customer.int-events';

test('cancelling an order releases the spot and notifies the waiting customer', async () => {
  const orm = await MikroORM.init<MySqlDriver>({
    entities: [
      CustomerSchema,
      PartnerSchema,
      EventSchema,
      EventSectionSchema,
      EventSpotSchema,
      OrderSchema,
      SpotReservationSchema,
      WaitingListSchema,
      WaitingListEntrySchema,
    ],
    dbName: 'events',
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'root',
    type: 'mysql',
    forceEntityConstructor: true,
  });
  await orm.schema.refreshDatabase();
  const em = orm.em.fork();
  const uow = new UnitOfWorkMikroOrm(em);
  const domainEventManager = new DomainEventManager();

  const customerRepo = new CustomerMysqlRepository(em);
  const partnerRepo = new PartnerMysqlRepository(em);
  const eventRepo = new EventMysqlRepository(em);
  const orderRepo = new OrderMysqlRepository(em);
  const reservationRepo = new SpotReservationMysqlRepository(em);
  const waitingRepo = new WaitingListMysqlRepository(em);
  let integrationPayload:
    | SpotOfferedToWaitingCustomerIntegrationEvent['payload']
    | undefined;
  domainEventManager.registerForIntegrationEvent(
    SpotOfferedToWaitingCustomer.name,
    (event: SpotOfferedToWaitingCustomer) => {
      integrationPayload = new SpotOfferedToWaitingCustomerIntegrationEvent(
        event,
      ).payload;
    },
  );

  const customerA = Customer.create({
    name: 'Customer A',
    cpf: '70375887091',
  });
  const customerB = Customer.create({
    name: 'Customer B',
    cpf: '59211087074',
  });
  await customerRepo.add(customerA);
  await customerRepo.add(customerB);

  const partner = Partner.create({ name: 'Partner' });
  await partnerRepo.add(partner);
  const event = partner.initEvent({
    name: 'Event',
    description: null,
    date: new Date(),
  });
  event.addSection({
    name: 'Section',
    description: null,
    total_spots: 1,
    price: 100,
  });
  event.publishAll();
  await eventRepo.add(event);
  await em.flush();

  const section = [...event.sections][0];
  const spot = [...section.spots][0];
  event.markSpotAsReserved({
    section_id: section.id,
    spot_id: spot.id,
  });
  const reservation = SpotReservation.create({
    spot_id: spot.id,
    customer_id: customerA.id,
  });
  await reservationRepo.add(reservation);

  const order = Order.create({
    customer_id: customerA.id,
    amount: 100,
    event_spot_id: spot.id,
  });
  order.pay();
  await orderRepo.add(order);

  const waitingList = WaitingList.create({
    event_id: event.id,
    section_id: section.id,
  });
  waitingList.join(customerB.id);
  await waitingRepo.add(waitingList);
  await uow.commit();

  domainEventManager.register(
    OrderCancelled.name,
    (cancelled: OrderCancelled) =>
      new OrderCancelledHandler(
        eventRepo,
        reservationRepo,
        domainEventManager,
      ).handle(cancelled),
  );
  domainEventManager.register(
    EventSpotReleased.name,
    (released: EventSpotReleased) =>
      new EventSpotReleasedHandler(waitingRepo, domainEventManager).handle(
        released,
      ),
  );

  const appService = new ApplicationService(uow, domainEventManager);
  const orderService = new OrderService(
    orderRepo,
    customerRepo,
    eventRepo,
    reservationRepo,
    uow,
    {} as PaymentGateway,
    appService,
  );

  await orderService.cancel(order.id.value);

  await em.clear();
  const foundEvent = await eventRepo.findById(event.id);
  if (!foundEvent) {
    throw new Error('Event not found');
  }
  const foundSection = [...foundEvent.sections].find((item) =>
    item.id.equals(section.id),
  );
  if (!foundSection) {
    throw new Error('Section not found');
  }
  const foundSpot = [...foundSection.spots].find((item) =>
    item.id.equals(spot.id),
  );
  if (!foundSpot) {
    throw new Error('Spot not found');
  }
  const foundReservation = await reservationRepo.findById(spot.id);
  const foundWaiting = await waitingRepo.findByEventAndSection(
    event.id,
    section.id,
  );

  expect(foundSpot.is_reserved).toBe(false);
  expect(foundReservation).toBeNull();
  if (!foundWaiting) {
    throw new Error('WaitingList not found');
  }
  expect([...foundWaiting.entries][0].status).toBe(
    WaitingListEntryStatus.NOTIFIED,
  );
  expect(integrationPayload).toEqual({
    customer_id: customerB.id.value,
    event_id: event.id.value,
    section_id: section.id.value,
    spot_id: spot.id.value,
  });

  await orm.close();
});
