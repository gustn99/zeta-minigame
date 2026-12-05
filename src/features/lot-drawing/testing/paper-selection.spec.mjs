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

async function openPapers(page, { alone = false, noPromises = false } = {}) {
  await openChat(page);
  const game = structuredClone(drawingConfiguration);
  game.lots = contents.map((content, index) => ({ id: `choice-${index}`, content, isWinner: index === 0 }));
  game.conditions.lotCount = contents.length;
  if (alone) {
    game.participants = game.participants.filter(participant => participant.role === 'user');
    game.conditions.participantNames = game.participants.map(participant => participant.name);
  }
  if (noPromises) {
    game.promises = [];
    game.resultNarration.closing = '';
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

test('겹친 종이에서 보이는 부분을 누르면 그 제비의 내용이 펼쳐진다', async ({ page }) => {
  // 이웃 종이의 선택 영역이 보이는 종이를 침범했던 배치를 재현한다.
  await page.addInitScript(() => {
    let seed = 4;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });

  const chat = await openPapers(page);
  const chosen = await visiblePaper(page, chat);

  await page.mouse.click(chosen.x, chosen.y);

  await expectChosen(chat, chosen.index);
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

  await page.mouse.click(first.x, first.y);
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

async function confirmResult(chat) {
  await chat.getByRole('button', { name: '확인', exact: true }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  return chat.getByRole('region', { name: '대화 내용' }).locator('.message-context-menu-trigger .chat').filter({ hasText: drawingConfiguration.resultNarration.opening }).last().innerText();
}

test('확인을 누르면 선택한 결과와 전원의 배정·약속을 대화로 보내고 닫는다', async ({ page }) => {
  const chat = await openPapers(page);
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);
  await expect(chat.getByRole('region', { name: '대화 내용', includeHidden: true }).getByText(drawingConfiguration.resultNarration.opening, { exact: false })).toHaveCount(0);

  const text = await confirmResult(chat);
  expect(text.startsWith(drawingConfiguration.resultNarration.opening)).toBe(true);
  expect(text).toContain(`나는 "${contents[chosen.index]}"를`);
  expect(text).toContain(drawingConfiguration.resultNarration.closing);
  expect(text).not.toContain('뽑는 대상:');
  expect(text).not.toContain('앞서 정한 약속:');
  const characterContent = text.match(/아이는 "([^"]+)"/)[1];
  expect(contents.filter((_, index) => index !== chosen.index)).toContain(characterContent);
});

test('혼자 뽑아도 확인으로 사용자 결과만 대화에 보낸다', async ({ page }) => {
  const chat = await openPapers(page, { alone: true });
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);

  const text = await confirmResult(chat);
  expect(text).toContain(`나는 "${contents[chosen.index]}"를`);
  expect(text).not.toContain('아이는 ');
});

test('결과 이후에 대한 합의가 없으면 추첨 결과만 전달한다', async ({ page }) => {
  const chat = await openPapers(page, { noPromises: true });
  const chosen = await visiblePaper(page, chat);
  await page.mouse.click(chosen.x, chosen.y);
  await expectChosen(chat, chosen.index);

  const text = await confirmResult(chat);
  expect(text).toContain(`나는 "${contents[chosen.index]}"를`);
  expect(text).not.toContain(drawingConfiguration.resultNarration.closing);
});

test('종이를 고른 뒤 채팅방을 옮겨 새로 고르면 이전 결과를 재사용하지 않는다', async ({ page }) => {
  const chat = await openPapers(page);
  const first = await visiblePaper(page, chat);
  await page.mouse.click(first.x, first.y);
  await expectChosen(chat, first.index);
  await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  await startDrawing(page);
  const second = await visiblePaper(page, chat, first);
  await page.mouse.click(second.x, second.y);
  await expectChosen(chat, second.index);
  expect(await confirmResult(chat)).toContain(`나는 "${contents[second.index]}"를`);
});
