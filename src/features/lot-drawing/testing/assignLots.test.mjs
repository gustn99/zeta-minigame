import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

import { drawingConfiguration } from '../../../../tests/fixtures/drawing.mjs';

const { outputFiles } = await build({
  entryPoints: ['src/features/lot-drawing/assignLots.ts'],
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const { assignLots } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

function threeParticipants() {
  const game = structuredClone(drawingConfiguration);
  game.participants.unshift({ id: 'friend', name: '친구', role: 'character' });
  game.lots.push({ id: 'extra', content: '창문 닫기', isWinner: false });
  game.conditions.participantNames = game.participants.map(participant => participant.name);
  game.conditions.lotCount = game.lots.length;
  return game;
}

test('사용자가 목록의 첫 번째가 아니어도 고른 제비를 사용자 몫으로 유지', () => {
  const game = threeParticipants();
  const result = assignLots(game, 'rest', () => 0);

  assert.ok(result);
  assert.deepEqual(result.assignments.find(item => item.participant.role === 'user').lot, game.lots[1]);
  assert.equal(result.assignments.length, game.participants.length);
  assert.equal(new Set(result.assignments.map(item => item.lot.id)).size, game.participants.length);
  assert.deepEqual(result.promises, game.promises);
});

for (const random of [0, 0.999999]) {
  test(`남은 제비에서 당첨 여부에 관계없이 중복 없이 배정: 난수 ${random}`, () => {
    const game = threeParticipants();
    const result = assignLots(game, 'extra', () => random);
    const characters = result.assignments.filter(item => item.participant.role === 'character');

    assert.deepEqual(characters.map(item => item.lot.id), random === 0 ? ['duty', 'rest'] : ['rest', 'duty']);
    assert.equal(new Set(result.assignments.map(item => item.participant.id)).size, game.participants.length);
    assert.equal(new Set(result.assignments.map(item => item.lot.id)).size, game.participants.length);
  });
}

test('내용이 같은 제비도 서로 다른 장으로 취급해 한 장씩 배정', () => {
  const game = threeParticipants();
  game.lots.forEach(lot => { lot.content = '꽝'; lot.isWinner = false; });
  const result = assignLots(game, 'rest', () => 0);

  assert.equal(result.assignments.length, 3);
  assert.equal(new Set(result.assignments.map(item => item.lot.id)).size, 3);
});

test('제비가 더 많아도 참가자마다 한 장만 배정하고 남은 제비는 결과에서 제외', () => {
  const game = threeParticipants();
  game.lots.push({ id: 'unused', content: '책상 닦기', isWinner: false });
  game.conditions.lotCount = game.lots.length;
  const result = assignLots(game, 'extra', () => 0);

  assert.equal(result.assignments.length, 3);
  assert.equal(new Set(result.assignments.map(item => item.lot.id)).size, 3);
  assert.ok(result.assignments.every(item => item.lot.id !== 'unused'));
});

test('다른 캐릭터가 없으면 선택한 사용자 제비만 결과로 보관', () => {
  const game = structuredClone(drawingConfiguration);
  game.participants = game.participants.filter(participant => participant.role === 'user');
  game.conditions.participantNames = game.participants.map(participant => participant.name);
  const result = assignLots(game, 'rest', () => 0);

  assert.deepEqual(result.assignments, [{ participant: game.participants[0], lot: game.lots[1] }]);
});

test('배정해도 원래 참가자·제비·약속과 그 순서는 변경하지 않음', () => {
  const game = threeParticipants();
  const original = structuredClone(game);
  assignLots(game, 'rest', () => 0.999999);

  assert.deepEqual(game, original);
});

for (const [name, change, selected] of [
  ['없는 제비 선택', () => {}, 'missing'],
  ['사용자 없음', game => { game.participants[0].role = 'character'; }, 'duty'],
  ['사용자가 둘', game => { game.participants[1].role = 'user'; }, 'duty'],
  ['참가자보다 적은 제비', game => { game.lots.pop(); }, 'duty'],
]) {
  test(`배정을 시작할 수 없으면 결과를 만들지 않음: ${name}`, () => {
    const game = structuredClone(drawingConfiguration);
    change(game);
    assert.equal(assignLots(game, selected, () => 0), null);
  });
}
