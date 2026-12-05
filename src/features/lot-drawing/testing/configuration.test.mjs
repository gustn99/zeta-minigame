import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { drawingConfiguration } from '../../../../tests/fixtures/drawing.mjs';

const { outputFiles } = await build({
  entryPoints: ['src/features/lot-drawing/generation/configuration.ts'],
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const { parseGeneration } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

test('사용자를 식별하고 전원에게 제비를 배정할 수 있는 구성만 허용', () => {
  const result = parseGeneration({ found: true, game: drawingConfiguration });
  assert.equal(result.ok, true);
  assert.deepEqual(result.game, drawingConfiguration);
});

for (const [name, change] of [
  ['사용자 없음', game => { game.participants[0].role = 'character'; }],
  ['사용자가 두 명', game => { game.participants[1].role = 'user'; }],
  ['중복 참가자 식별자', game => { game.participants[1].id = ' user '; }],
  ['중복 제비 식별자', game => { game.lots[1].id = 'duty'; }],
  ['인원보다 적은 제비', game => { game.lots.pop(); }],
  ['약속한 인원과 다른 참가자', game => { game.conditions.participantNames = ['사용자', '다른 사람']; }],
  ['약속한 제비 수와 다른 구성', game => { game.conditions.lotCount = 3; }],
  ['약속한 당첨 수와 다른 구성', game => { game.conditions.winnerCount = 2; }],
  ['조건 충돌', game => { game.conditions.conflict = true; }],
  ['미지원 배정 방식', game => { game.allocation = 'repeat'; }],
  ['빈 제비 내용', game => { game.lots[0].content = ' '; }],
  ['결과 서술 누락', game => { delete game.resultNarration; }],
  ['빈 결과 첫 문장', game => { game.resultNarration.opening = ' '; }],
  ['여러 줄인 결과 첫 문장', game => { game.resultNarration.opening = '첫 문장\n다음 문장'; }],
  ['합의한 행동의 결과 서술 누락', game => { game.resultNarration.closing = ''; }],
  ['합의가 없는데 추가한 후속 상황', game => { game.promises = []; }],
]) {
  test(`실행할 수 없는 구성 거부: ${name}`, () => {
    const game = structuredClone(drawingConfiguration);
    change(game);
    assert.deepEqual(parseGeneration({ found: true, game }), { ok: false, reason: 'invalid-configuration' });
  });
}

test('인원보다 제비가 많아도 전원에게 한 장씩 배정 가능하면 허용', () => {
  const game = structuredClone(drawingConfiguration);
  game.lots.push({ id: 'extra', content: '오늘은 쉬기', isWinner: false });
  game.conditions.lotCount = 3;
  assert.equal(parseGeneration({ found: true, game }).ok, true);
});

test('뽑기 맥락이 없으면 게임 구성을 반환하지 않음', () => {
  assert.deepEqual(parseGeneration({ found: false, game: null }), { ok: false, reason: 'no-context' });
  assert.deepEqual(parseGeneration({ found: false, game: drawingConfiguration }), { ok: false, reason: 'invalid-configuration' });
});

test('후속 행동에 대한 합의가 없으면 결과 뒤에 덧붙일 문장 없이 허용', () => {
  const game = structuredClone(drawingConfiguration);
  game.promises = [];
  game.resultNarration.closing = '';
  assert.equal(parseGeneration({ found: true, game }).ok, true);
});
