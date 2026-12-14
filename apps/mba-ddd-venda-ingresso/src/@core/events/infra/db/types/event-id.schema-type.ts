/* eslint-disable @typescript-eslint/no-unused-vars */
import { Type, Platform, EntityProperty } from '@mikro-orm/core';
import { EventId } from '../../../domain/entities/event.entity';

export class EventIdSchemaType extends Type<EventId, string> {
  convertToDatabaseValue(
    valueObject: EventId | undefined | null,
    _platform: Platform,
  ): string {
    return valueObject instanceof EventId
      ? valueObject.value
      : (valueObject as string);
  }

  //não funciona para relacionamentos
  convertToJSValue(value: string, _platform: Platform): EventId {
    return new EventId(value);
  }

  getColumnType(_prop: EntityProperty, _platform: Platform) {
    return `varchar(36)`;
  }
}
