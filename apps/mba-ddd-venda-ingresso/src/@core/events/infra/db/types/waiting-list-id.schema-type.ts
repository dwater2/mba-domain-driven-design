/* eslint-disable @typescript-eslint/no-unused-vars */
import { EntityProperty, Platform, Type } from '@mikro-orm/core';
import { WaitingListId } from '../../../domain/entities/waiting-list.entity';

export class WaitingListIdSchemaType extends Type<WaitingListId, string> {
  convertToDatabaseValue(
    valueObject: WaitingListId | undefined | null,
    _platform: Platform,
  ): string {
    return valueObject instanceof WaitingListId
      ? valueObject.value
      : (valueObject as string);
  }

  convertToJSValue(value: string, _platform: Platform): WaitingListId {
    return new WaitingListId(value);
  }

  getColumnType(_prop: EntityProperty, _platform: Platform) {
    return `varchar(36)`;
  }
}
