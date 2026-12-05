import { expect, test } from '@playwright/test';

import { drawingConfiguration, interactionResponse } from '../../../../tests/fixtures/drawing.mjs';
import { openChat } from '../../../../tests/support/zeta.mjs';

const apiUrl = 'https://generativelanguage.googleapis.com/**';
const contents = ['아침 교실 정리', '점심 화분 물 주기', '저녁 창문 닫기'];

async function startDrawing(page) {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/제비뽑기');
  await input.press('Enter');
  await expect(chat.getByRole('status')).toHaveText('청소 당번을 정해보세요.');
  await expect(chat.getByRole('button', { name: '접힌 제비', exact: true }).first()).toBeEnabled();
  return chat;
}

async function openPapers(page, { alone = false } = {}) {
  await openChat(page);
  const game = structuredClone(drawingConfiguration);
  game.lots = contents.map((content, index) => ({ id: `choice-${index}`, content, isWinner: index === 0 }));
  game.conditions.lotCount = contents.length;
  if (alone) {
    game.participants = game.participants.filter(participant => participant.role === 'user');
    game.conditions.participantNames = game.participants.map(participant => participant.name);
  }
  await page.context().route(apiUrl, route => route.fulfill({ json: interactionResponse({ found: true, game }) }));
  return startDrawing(page);
}

// 겹친 종이에서 보이는 부분을 찾아 조작한다. 위치·크기·모션 값은 검증하지 않는다.
async function visiblePaper(page, chat, from = null) {
  const buttons = chat.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('button');
  const frame = await page.locator('iframe[title="scene"]').boundingBox();
  const candidates = [];

  for (let index = 0; index < await buttons.count(); index++) {
    if (index === from?.index) continue;

    const point = await buttons.nth(index).evaluate(element => {
      const rect = element.getBoundingClientRect();
      const root = element.getRootNode();
      for (const y of [0.5, 0.25, 0.75]) {
        for (const x of [0.5, 0.25, 0.75]) {
          const point = { x: rect.left + rect.width * x, y: rect.top + rect.height * y };
          const hit = root.elementFromPoint(point.x, point.y);
          if (hit && element.contains(hit)) return point;
        }
      }
      return null;
    });

    if (point) candidates.push({ index, x: frame.x + point.x, y: frame.y + point.y });
  }

  if (from) candidates.sort((a, b) => Math.hypot(b.x - from.x, b.y - from.y) - Math.hypot(a.x - from.x, a.y - from.y));
  if (!candidates.length) throw new Error('누를 수 있는 제비를 찾지 못했어요.');
  return candidates[0];
}

async function expectChosen(chat, index) {
  await expect(chat.getByRole('button', { name: '선택한 제비', exact: true })).toHaveCount(1);
  await expect(chat.getByRole('status').filter({ hasText: contents[index] })).toHaveText(contents[index]);
  await expect(chat.getByRole('button', { name: '확인', exact: true })).toBeVisible();

  for (const content of contents.filter((_, item) => item !== index)) {
    await expect(chat.getByText(content, { exact: true })).toHaveCount(0);
    expect(await chat.getByRole('dialog').ariaSnapshot()).not.toContain(content);
  }
}

test('Gemini가 만든 개수의 종이에서 하나를 누르면 해당 내용만 펼쳐 보인다', async ({ page }) => {
  const chat = await openPapers(page);
  await expect(chat.getByRole('listitem', { name: '접힌 제비', exact: true })).toHaveCount(contents.length);
  for (const content of contents) await expect(chat.getByText(content, { exact: true })).toHaveCount(0);

  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);
  await expect(chat.getByRole('button', { name: '다시 섞기', exact: true })).toHaveCount(0);
});

test('누른 채 다른 종이로 옮겨 놓으면 마지막 종이를 펼치고 선택을 바꾸지 않는다', async ({ page }) => {
  const chat = await openPapers(page);
  const first = await visiblePaper(page, chat);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  const second = await visiblePaper(page, chat, first);
  await page.mouse.move(second.x, second.y, { steps: 12 });
  await page.mouse.up();
  await expectChosen(chat, second.index);

  const other = await visiblePaper(page, chat, second);
  await page.mouse.click(other.x, other.y);
  await expectChosen(chat, second.index);
});

test('빈 곳에서 누른 채 종이로 이동해도 그 종이를 펼친다', async ({ page }) => {
  const chat = await openPapers(page);
  const stage = await chat.getByRole('group', { name: '제비 고르기', exact: true }).boundingBox();
  await page.mouse.move(stage.x + 2, stage.y + 2);
  await page.mouse.down();
  const chosen = await visiblePaper(page, chat);
  await page.mouse.move(chosen.x, chosen.y, { steps: 12 });
  await page.mouse.up();
  await expectChosen(chat, chosen.index);
});

test('종이 밖에 놓으면 펼치지 않고 다른 종이를 다시 고를 수 있다', async ({ page }) => {
  const chat = await openPapers(page);
  const first = await visiblePaper(page, chat);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  const stage = await chat.getByRole('group', { name: '제비 고르기', exact: true }).boundingBox();
  await page.mouse.move(stage.x + 2, stage.y + 2, { steps: 12 });
  await page.mouse.up();
  await expect(chat.getByRole('button', { name: '선택한 제비', exact: true })).toHaveCount(0);
  await expect(chat.getByRole('button', { name: '확인', exact: true })).toHaveCount(0);

  const chosen = await visiblePaper(page, chat, first);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);
});

test('종이가 생성되면 닫기 없이 선택을 진행하고 Escape로도 종료하지 않는다', async ({ page }) => {
  const chat = await openPapers(page);
  await expect(chat.getByRole('button', { name: '제비뽑기 닫기' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(chat.getByRole('dialog')).toBeVisible();
  await expect(chat.getByRole('button', { name: '선택한 제비', exact: true })).toHaveCount(0);
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await page.keyboard.press('Escape');
  await expectChosen(chat, chosen.index);
  await page.keyboard.press('Escape');
  await expectChosen(chat, chosen.index);
});

async function confirmResult(page, chat) {
  const printed = page.waitForEvent('console', {
    predicate: message => message.type() === 'info' && message.text().startsWith('[제타 제비뽑기] 추첨 결과'),
  });
  await chat.getByRole('button', { name: '확인', exact: true }).click();
  return (await printed).args()[1].jsonValue();
}

test('확인을 누르면 전원의 결과를 콘솔에 출력하고 다시 눌러도 같은 결과를 출력한다', async ({ page }) => {
  const results = [];
  page.on('console', message => {
    if (message.text().startsWith('[제타 제비뽑기] 추첨 결과')) results.push(message);
  });
  const chat = await openPapers(page);
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);
  expect(results).toHaveLength(0);

  const result = await confirmResult(page, chat);
  expect(result.assignments).toHaveLength(2);
  expect(result.assignments.find(item => item.participant.role === 'user').lot).toMatchObject({
    id: `choice-${chosen.index}`, content: contents[chosen.index],
  });
  expect(result.assignments.map(item => item.participant.id).sort()).toEqual(drawingConfiguration.participants.map(item => item.id).sort());
  expect(new Set(result.assignments.map(item => item.lot.id)).size).toBe(2);
  expect(result.promises).toEqual(drawingConfiguration.promises);
  expect(await confirmResult(page, chat)).toEqual(result);
  await expectChosen(chat, chosen.index);
});

test('혼자 뽑아도 확인으로 사용자 결과를 출력한다', async ({ page }) => {
  const chat = await openPapers(page, { alone: true });
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);

  const result = await confirmResult(page, chat);
  expect(result.assignments).toHaveLength(1);
  expect(result.assignments[0].participant.role).toBe('user');
  expect(result.assignments[0].lot.content).toBe(contents[chosen.index]);
});

test('종이를 고른 뒤 채팅방을 옮겨 새로 고르면 이전 결과를 재사용하지 않는다', async ({ page }) => {
  const chat = await openPapers(page);
  const first = await visiblePaper(page, chat);
  await page.mouse.click(first.x, first.y);
  await expectChosen(chat, first.index);
  await confirmResult(page, chat);
  await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  await startDrawing(page);
  const second = await visiblePaper(page, chat, first);
  await page.mouse.click(second.x, second.y);
  await expectChosen(chat, second.index);
  const result = await confirmResult(page, chat);
  expect(result.assignments.find(item => item.participant.role === 'user').lot.id).toBe(`choice-${second.index}`);
});
