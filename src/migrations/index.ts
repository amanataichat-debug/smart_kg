import * as migration_20261204_011326_initial from './20261204_011326_initial';
import * as migration_20261204_051243_blob_storage_fields from './20261204_051243_blob_storage_fields';

export const migrations = [
  {
    up: migration_20261204_011326_initial.up,
    down: migration_20261204_011326_initial.down,
    name: '20261204_011326_initial',
  },
  {
    up: migration_20261204_051243_blob_storage_fields.up,
    down: migration_20261204_051243_blob_storage_fields.down,
    name: '20261204_051243_blob_storage_fields'
  },
];
