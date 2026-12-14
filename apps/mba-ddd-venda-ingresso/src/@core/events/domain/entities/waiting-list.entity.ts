import { AggregateRoot } from '../../../common/domain/aggregate-root';
import {
  AnyCollection,
  ICollection,
  MyCollectionFactory,
} from '../../../common/domain/my-collection';
import Uuid from '../../../common/domain/value-objects/uuid.vo';
import { CustomerId } from './customer.entity';
import { EventSectionId } from './event-section';
import { EventSpotId } from './event-spot';
import { EventId } from './event.entity';
import {
  WaitingListEntry,
  WaitingListEntryStatus,
} from './waiting-list-entry.entity';
import { CustomerJoinedWaitingList } from '../events/domain-events/customer-joined-waiting-list.event';
import { SpotOfferedToWaitingCustomer } from '../events/domain-events/spot-offered-to-waiting-customer.event';

export class WaitingListId extends Uuid {}

export type WaitingListConstructorProps = {
  id?: WaitingListId | string;
  event_id: EventId | string;
  section_id: EventSectionId | string;
};

export class WaitingList extends AggregateRoot {
  id: WaitingListId;
  event_id: EventId;
  section_id: EventSectionId;
  private _entries: ICollection<WaitingListEntry>;

  constructor(props: WaitingListConstructorProps) {
    super();
    this.id =
      typeof props.id === 'string'
        ? new WaitingListId(props.id)
        : props.id ?? new WaitingListId();
    this.event_id =
      props.event_id instanceof EventId
        ? props.event_id
        : new EventId(props.event_id);
    this.section_id =
      props.section_id instanceof EventSectionId
        ? props.section_id
        : new EventSectionId(props.section_id);
    this._entries = MyCollectionFactory.create<WaitingListEntry>(this);
  }

  static create(props: WaitingListConstructorProps) {
    return new WaitingList(props);
  }

  join(customer_id: CustomerId | string) {
    const customerId =
      customer_id instanceof CustomerId
        ? customer_id
        : new CustomerId(customer_id);
    const alreadyPending = [...this.entries].some(
      (entry) =>
        entry.customer_id.equals(customerId) &&
        entry.status === WaitingListEntryStatus.PENDING,
    );

    if (alreadyPending) {
      throw new Error('Customer already in waiting list');
    }

    const arrivalOrder =
      [...this.entries].reduce(
        (highest, entry) => Math.max(highest, entry.arrival_order),
        0,
      ) + 1;
    const entry = WaitingListEntry.create(customerId, arrivalOrder);
    this.entries.add(entry);
    this.addEvent(
      new CustomerJoinedWaitingList(
        this.id,
        this.event_id,
        this.section_id,
        entry.customer_id,
        entry.id,
        entry.status,
        entry.arrival_order,
      ),
    );
    return entry;
  }

  notifyFirstPending(spot_id: EventSpotId | string) {
    const spotId =
      spot_id instanceof EventSpotId
        ? spot_id
        : new EventSpotId(spot_id);
    const pending = [...this.entries]
      .filter((entry) => entry.status === WaitingListEntryStatus.PENDING)
      .sort((a, b) => a.arrival_order - b.arrival_order);

    if (pending.length === 0) {
      return null;
    }

    const entry = pending[0];
    entry.notify();
    this.addEvent(
      new SpotOfferedToWaitingCustomer(
        this.id,
        entry.customer_id,
        this.event_id,
        this.section_id,
        spotId,
      ),
    );
    return entry;
  }

  get entries(): ICollection<WaitingListEntry> {
    return this._entries;
  }

  set entries(entries: AnyCollection<WaitingListEntry>) {
    this._entries =
      MyCollectionFactory.createFrom<WaitingListEntry>(entries);
  }

  toJSON() {
    return {
      id: this.id.value,
      event_id: this.event_id.value,
      section_id: this.section_id.value,
      entries: [...this.entries]
        .sort((a, b) => a.arrival_order - b.arrival_order)
        .map((entry) => entry.toJSON()),
    };
  }
}
