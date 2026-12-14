import { Entity } from '../../../common/domain/entity';
import Uuid from '../../../common/domain/value-objects/uuid.vo';
import { CustomerId } from './customer.entity';
import type { WaitingListId } from './waiting-list.entity';

export class WaitingListEntryId extends Uuid {}

export enum WaitingListEntryStatus {
  PENDING,
  NOTIFIED,
}

export type WaitingListEntryConstructorProps = {
  id?: WaitingListEntryId | string;
  customer_id: CustomerId | string;
  status: WaitingListEntryStatus;
  arrival_order: number;
};

export class WaitingListEntry extends Entity {
  id: WaitingListEntryId;
  waiting_list_id?: WaitingListId;
  customer_id: CustomerId;
  status: WaitingListEntryStatus;
  arrival_order: number;

  constructor(props: WaitingListEntryConstructorProps) {
    super();
    this.id =
      typeof props.id === 'string'
        ? new WaitingListEntryId(props.id)
        : props.id ?? new WaitingListEntryId();
    this.customer_id =
      props.customer_id instanceof CustomerId
        ? props.customer_id
        : new CustomerId(props.customer_id);
    this.status = props.status;
    this.arrival_order = props.arrival_order;
  }

  static create(
    customer_id: CustomerId | string,
    arrival_order: number,
  ) {
    return new WaitingListEntry({
      customer_id:
        customer_id instanceof CustomerId
          ? customer_id
          : new CustomerId(customer_id),
      status: WaitingListEntryStatus.PENDING,
      arrival_order,
    });
  }

  notify() {
    this.status = WaitingListEntryStatus.NOTIFIED;
  }

  toJSON() {
    return {
      id: this.id.value,
      customer_id: this.customer_id.value,
      status: WaitingListEntryStatus[this.status],
      arrival_order: this.arrival_order,
    };
  }
}
