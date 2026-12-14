import { EntityManager } from '@mikro-orm/mysql';
import { Event, EventId } from '../../../domain/entities/event.entity';
import { IEventRepository } from '../../../domain/repositories/event-repository.interface';
import { EventSpotId } from '../../../domain/entities/event-spot';

export class EventMysqlRepository implements IEventRepository {
  constructor(private entityManager: EntityManager) {}

  async add(entity: Event): Promise<void> {
    this.entityManager.persist(entity);
  }

  async findById(id: string | EventId): Promise<Event> {
    return this.entityManager.findOne(Event, {
      id: typeof id === 'string' ? new EventId(id) : id,
    });
  }

  async findAll(): Promise<Event[]> {
    return this.entityManager.find(Event, {});
  }

  async findByEventSpotId(
    spot_id: string | EventSpotId,
  ): Promise<Event | null> {
    const id =
      typeof spot_id === 'string' ? new EventSpotId(spot_id) : spot_id;
    const events = await this.entityManager.find(Event, {});

    return (
      events.find((event) =>
        [...event.sections].some((section) =>
          [...section.spots].some((spot) => spot.id.equals(id)),
        ),
      ) ?? null
    );
  }

  async delete(entity: Event): Promise<void> {
    await this.entityManager.remove(entity);
  }
}
