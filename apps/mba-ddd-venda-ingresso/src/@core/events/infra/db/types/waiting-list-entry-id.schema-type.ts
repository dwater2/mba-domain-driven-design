/* eslint-disable @typescript-eslint/no-unused-vars */
import { EntityProperty, Platform, Type } from '@mikro-orm/core';
import { WaitingListEntryId } from '../../../domain/entities/waiting-list-entry.entity';

export class WaitingListEntryIdSchemaType extends Type<
  WaitingListEntryId,
  string
> {
  convertToDatabaseValue(
    valueObject: WaitingListEntryId | undefined | null,
    _platform: Platform,
  ): string {
    return valueObject instanceof WaitingListEntryId
      ? valueObject.value
      : (valueObject as string);
  }

  convertToJSValue(value: string, _platform: Platform): WaitingListEntryId {
    return new WaitingListEntryId(value);
  }

  getColumnType(_prop: EntityProperty, _platform: Platform) {
    return `varchar(36)`;
  }
}
