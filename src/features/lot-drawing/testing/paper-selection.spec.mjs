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

async function openPapers(page) {
  await openChat(page);
  const game = structuredClone(drawingConfiguration);
  game.lots = contents.map((content, index) => ({ id: `choice-${index}`, content, isWinner: index === 0 }));
  game.conditions.lotCount = contents.length;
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

test('종이를 잡은 채 종료한 뒤 다시 실행하면 새로 고를 수 있다', async ({ page }) => {
  const chat = await openPapers(page);
  const first = await visiblePaper(page, chat);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  await startDrawing(page);
  await expect(chat.getByRole('button', { name: '선택한 제비', exact: true })).toHaveCount(0);
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);
});
