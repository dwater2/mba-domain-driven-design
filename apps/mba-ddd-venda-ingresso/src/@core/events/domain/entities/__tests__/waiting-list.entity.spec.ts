import { CustomerId } from '../customer.entity';
import { EventId } from '../event.entity';
import { EventSectionId } from '../event-section';
import { WaitingList } from '../waiting-list.entity';
import { WaitingListEntryStatus } from '../waiting-list-entry.entity';
import { CustomerJoinedWaitingList } from '../../events/domain-events/customer-joined-waiting-list.event';
import { SpotOfferedToWaitingCustomer } from '../../events/domain-events/spot-offered-to-waiting-customer.event';
import { EventSpotId } from '../event-spot';
import { initOrm } from './helpers';

describe('WaitingList', () => {
  initOrm();
  test('joins and rejects duplicate pending customers', () => {
    const waitingList = WaitingList.create({
      event_id: new EventId(),
      section_id: new EventSectionId(),
    });
    const customerId = new CustomerId();

    const entry = waitingList.join(customerId);

    expect(entry.status).toBe(WaitingListEntryStatus.PENDING);
    expect(entry.arrival_order).toBe(1);
    expect(waitingList.events).toContainEqual(
      expect.any(CustomerJoinedWaitingList),
    );
    expect(() => waitingList.join(customerId)).toThrow(
      'Customer already in waiting list',
    );
  });

  test('offers the first pending entry and does not repeat empty promotions', () => {
    const waitingList = WaitingList.create({
      event_id: new EventId(),
      section_id: new EventSectionId(),
    });
    const first = waitingList.join(new CustomerId());
    const second = waitingList.join(new CustomerId());
    const spotId = new EventSpotId();

    const notified = waitingList.notifyFirstPending(spotId);

    expect(notified?.id).toBe(first.id);
    expect(first.status).toBe(WaitingListEntryStatus.NOTIFIED);
    expect(second.status).toBe(WaitingListEntryStatus.PENDING);
    expect(waitingList.events).toContainEqual(
      expect.any(SpotOfferedToWaitingCustomer),
    );

    waitingList.notifyFirstPending(spotId);
    expect(second.status).toBe(WaitingListEntryStatus.NOTIFIED);

    const notifiedAgain = waitingList.notifyFirstPending(spotId);
    expect(notifiedAgain).toBeNull();
  });

  test('notification with no pending entry does nothing', () => {
    const waitingList = WaitingList.create({
      event_id: new EventId(),
      section_id: new EventSectionId(),
    });

    waitingList.events.clear();
    expect(waitingList.notifyFirstPending(new EventSpotId())).toBeNull();
    expect(waitingList.events.size).toBe(0);
  });
});
