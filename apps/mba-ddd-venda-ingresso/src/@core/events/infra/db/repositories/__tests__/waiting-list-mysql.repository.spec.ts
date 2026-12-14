import { MikroORM, MySqlDriver } from '@mikro-orm/mysql';
import {
  CustomerSchema,
  EventSchema,
  EventSectionSchema,
  EventSpotSchema,
  PartnerSchema,
  WaitingListEntrySchema,
  WaitingListSchema,
} from '../../schemas';
import { Customer } from '../../../../domain/entities/customer.entity';
import { Partner } from '../../../../domain/entities/partner.entity';
import { WaitingList } from '../../../../domain/entities/waiting-list.entity';
import { WaitingListMysqlRepository } from '../waiting-list-mysql.repository';
import { CustomerMysqlRepository } from '../customer-mysql.repository';
import { PartnerMysqlRepository } from '../partner-mysql.repository';
import { EventMysqlRepository } from '../event-mysql.repository';

test('WaitingList repository persists entries in arrival order', async () => {
  const orm = await MikroORM.init<MySqlDriver>({
    entities: [
      CustomerSchema,
      PartnerSchema,
      EventSchema,
      EventSectionSchema,
      EventSpotSchema,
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
  const customerRepo = new CustomerMysqlRepository(em);
  const partnerRepo = new PartnerMysqlRepository(em);
  const eventRepo = new EventMysqlRepository(em);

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
  await eventRepo.add(event);
  await em.flush();

  const section = [...event.sections][0];
  const waitingList = WaitingList.create({
    event_id: event.id,
    section_id: section.id,
  });
  waitingList.join(customerA.id);
  waitingList.join(customerB.id);

  const waitingRepo = new WaitingListMysqlRepository(em);
  await waitingRepo.add(waitingList);
  await em.flush();
  await em.clear();

  const found = await waitingRepo.findByEventAndSection(event.id, section.id);

  expect(found).not.toBeNull();
  if (!found) {
    throw new Error('WaitingList not found');
  }
  const arrivalOrders = [...found.entries]
    .map((entry) => entry.arrival_order)
    .sort((a, b) => a - b);
  expect(arrivalOrders).toEqual([1, 2]);

  await orm.close();
});
