import { EntityManager } from '@mikro-orm/mysql';
import { EventSectionId } from '../../../domain/entities/event-section';
import { EventId } from '../../../domain/entities/event.entity';
import { WaitingList } from '../../../domain/entities/waiting-list.entity';
import { WaitingListId } from '../../../domain/entities/waiting-list.entity';
import { IWaitingListRepository } from '../../../domain/repositories/waiting-list-repository.interface';

export class WaitingListMysqlRepository implements IWaitingListRepository {
  constructor(private entityManager: EntityManager) {}

  async add(entity: WaitingList): Promise<void> {
    this.entityManager.persist(entity);
  }

  async findById(id: string | WaitingListId): Promise<WaitingList | null> {
    const waitingList = await this.entityManager.findOne(WaitingList, {
      id: typeof id === 'string' ? new WaitingListId(id) : id,
    });
    return waitingList ? this.ensureTypedIds(waitingList) : null;
  }

  async findAll(): Promise<WaitingList[]> {
    const waitingLists = await this.entityManager.find(WaitingList, {});
    return waitingLists.map((waitingList) => this.ensureTypedIds(waitingList));
  }

  async findByEventAndSection(
    event_id: EventId | string,
    section_id: EventSectionId | string,
  ): Promise<WaitingList | null> {
    const waitingList = await this.entityManager.findOne(WaitingList, {
      event_id: typeof event_id === 'string' ? new EventId(event_id) : event_id,
      section_id:
        typeof section_id === 'string'
          ? new EventSectionId(section_id)
          : section_id,
    });
    return waitingList ? this.ensureTypedIds(waitingList) : null;
  }

  private ensureTypedIds(waitingList: WaitingList): WaitingList {
    const eventId: unknown = waitingList.event_id;
    if (eventId instanceof EventId) {
      waitingList.event_id = eventId;
    } else if (typeof eventId === 'string') {
      waitingList.event_id = new EventId(eventId);
    } else {
      throw new Error('WaitingList event_id could not be rehydrated');
    }

    const sectionId: unknown = waitingList.section_id;
    if (sectionId instanceof EventSectionId) {
      waitingList.section_id = sectionId;
    } else if (typeof sectionId === 'string') {
      waitingList.section_id = new EventSectionId(sectionId);
    } else {
      throw new Error('WaitingList section_id could not be rehydrated');
    }

    return waitingList;
  }

  async delete(entity: WaitingList): Promise<void> {
    await this.entityManager.remove(entity);
  }
}
