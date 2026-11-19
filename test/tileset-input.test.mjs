import assert from 'node:assert/strict';
import test from 'node:test';
import { tilesetInteger, tilesetIntegerList, TilesetInputError } from '../src/tileset-input.mjs';

const options = { field:'position', label:'位置', min:0, max:16384 };
test('required integers reject blank, fractional, negative, unsafe and non-decimal input', () => {
  for (const raw of ['', ' ', '1.5', '-1', '16385', '9007199254740992', 'NaN', 'Infinity', '0x10']) {
    assert.throws(() => tilesetInteger(raw, options), error => error instanceof TilesetInputError && error.fields[0] === 'position');
  }
  for (const [raw, expected] of [['0',0], ['16384',16384], [' 8 ',8], ['1e2',100]]) assert.equal(tilesetInteger(raw,options),expected);
});
test('only optional grid counts allow blank while signed moves preserve their sign', () => {
  assert.equal(tilesetInteger('',{...options,min:1,optional:true}),undefined);
  for (const raw of ['0','-1','1.2']) assert.throws(() => tilesetInteger(raw,{...options,min:1,optional:true}),TilesetInputError);
  assert.equal(tilesetInteger('-8',{...options,min:-16384}),-8);
});
test('animation lists never manufacture tile zero from empty comma-separated fields', () => {
  assert.deepEqual(tilesetIntegerList('0, 2, 9',options),[0,2,9]);
  for (const raw of ['', '2,,9', ',2', '2,', '2,1.5']) assert.throws(() => tilesetIntegerList(raw,options),TilesetInputError);
  assert.throws(() => tilesetIntegerList('0,100',{...options,min:1}),TilesetInputError);
});
