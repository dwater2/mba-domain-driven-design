import { IDomainEventHandler } from '../../../common/application/domain-event-handler.interface';
import { DomainEventManager } from '../../../common/domain/domain-event-manager';
import { IEventRepository } from '../../domain/repositories/event-repository.interface';
import { ISpotReservationRepository } from '../../domain/repositories/spot-reservation-repository.interface';
import { OrderCancelled } from '../../domain/events/domain-events/order-cancelled.event';

export class OrderCancelledHandler implements IDomainEventHandler {
  constructor(
    private eventRepo: IEventRepository,
    private spotReservationRepo: ISpotReservationRepository,
    private domainEventManager: DomainEventManager,
  ) {}

  async handle(event: OrderCancelled): Promise<void> {
    const aggregate = await this.eventRepo.findByEventSpotId(
      event.event_spot_id,
    );

    if (aggregate) {
      aggregate.markSpotAsAvailable({ spot_id: event.event_spot_id });
      await this.eventRepo.add(aggregate);
      await this.domainEventManager.publish(aggregate);
    }

    const reservation = await this.spotReservationRepo.findById(
      event.event_spot_id,
    );
    if (reservation) {
      await this.spotReservationRepo.delete(reservation);
    }
  }

  static listensTo(): string[] {
    return [OrderCancelled.name];
  }
}
