import * as migration_20261204_011326_initial from './20261204_011326_initial';

export const migrations = [
  {
    up: migration_20261204_011326_initial.up,
    down: migration_20261204_011326_initial.down,
    name: '20261204_011326_initial'
  },
];
