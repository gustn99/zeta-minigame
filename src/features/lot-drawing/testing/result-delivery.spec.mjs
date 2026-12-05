import { expect, test } from '@playwright/test';

import { openChat } from '../../../../tests/support/zeta.mjs';
import { drawingConfiguration, interactionResponse } from '../../../../tests/fixtures/drawing.mjs';

async function selectPaper(page, options = {}, game = null) {
  await openChat(page, options);
  if (game) {
    await page.context().route('https://generativelanguage.googleapis.com/**', route => route.fulfill({ json: interactionResponse({ found: true, game }) }));
  }
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/제비뽑기');
  await input.press('Enter');

  const paper = chat.getByRole('button', { name: '접힌 제비', exact: true }).first();
  await expect(paper).toBeEnabled();
  await paper.focus();
  await paper.press('Enter');
  await expect(chat.getByRole('button', { name: '확인', exact: true })).toBeVisible();

  return chat;
}

function resultMessages(chat) {
  return chat.getByRole('region', { name: '대화 내용', includeHidden: true })
    .locator('.message-context-menu-trigger .chat').filter({ hasText: drawingConfiguration.resultNarration.opening });
}

test('확인 직후 채팅으로 돌아가고 연달아 Enter를 눌러도 결과는 한 번만 보낸다', async ({ page }) => {
  const chat = await selectPaper(page);
  const confirm = chat.getByRole('button', { name: '확인', exact: true });
  await confirm.focus();
  await confirm.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');

  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await expect(resultMessages(chat)).toHaveCount(1);
  await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeEmpty();
});

test('전송 전에 막히면 결과를 입력창에 복구하고 사용자가 직접 보낸다', async ({ page }) => {
  const chat = await selectPaper(page, { delivery: 'busy' });
  await chat.getByRole('button', { name: '확인', exact: true }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await expect(chat.getByRole('alert')).toHaveCount(0);

  await expect(resultMessages(chat)).toHaveCount(0);
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await expect(input).toHaveValue(new RegExp(`^@: ${drawingConfiguration.resultNarration.opening}`));
  await expect(input).toBeFocused();
  const draft = await input.inputValue();
  const send = chat.getByRole('button', { name: '전송', exact: true });
  await expect(send).toBeEnabled();
  await send.click();
  await expect(resultMessages(chat)).toHaveCount(1);
  await expect(resultMessages(chat)).toHaveText(draft.replace(/^@:\s*/, '').trim());
});

for (const [name, delivery] of [['입력창만 비워진 경우', 'silent'], ['입력창도 그대로인 경우', 'unacknowledged']]) {
  test(`메시지가 나타나지 않으면 채팅에서 결과를 직접 보낼 수 있게 복구한다: ${name}`, async ({ page }) => {
    const chat = await selectPaper(page, { delivery });
    await chat.getByRole('button', { name: '확인', exact: true }).click();
    await expect(chat.getByRole('dialog')).toHaveCount(0);
    await expect(chat.getByRole('alert')).toHaveCount(0);
    await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toHaveValue(/^@: /, { timeout: 5000 });
    await expect(resultMessages(chat)).toHaveCount(0);
    await expect(chat.getByRole('button', { name: '전송', exact: true })).toBeEnabled();
  });
}

test('결과를 보내기 전에 방을 옮기면 새 방에 이전 결과를 보내지 않는다', async ({ page }) => {
  const chat = await selectPaper(page);
  await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await expect(resultMessages(chat)).toHaveCount(0);
  await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeEmpty();
});

for (const [label, name] of [['서연', '서연'], ['나', '나']]) {
  test(`${label === '나' ? '실제 이름이 없으면 나를' : '말풍선에서 확인한 실제 이름을'} 이름 제비에 반영한다`, async ({ page }) => {
    const game = structuredClone(drawingConfiguration);
    game.purpose = '마니또 정하기';
    game.description = '마니또를 정해보세요.';
    game.resultNarration = { opening: '마니또를 정하는 제비뽑기가 끝났다.', closing: '' };
    game.promises = [];
    game.lots = [
      { id: 'user-name', content: '사용자', isWinner: false },
      { id: 'ai-name', content: '아이', isWinner: false },
    ];
    game.conditions.winnerCount = 0;
    const chat = await selectPaper(page, { userName: label }, game);
    await expect(chat.getByRole('status').filter({ hasText: name })).toHaveText(name);
    await chat.getByRole('button', { name: '확인', exact: true }).click();
    const result = chat.getByRole('region', { name: '대화 내용' }).locator('.message-context-menu-trigger .chat').filter({ hasText: game.resultNarration.opening });
    await expect(result).toContainText(`나는 "${name}"`);
    await expect(result).not.toContainText('사용자');
  });
}

for (const [name, delivery] of [['나레이션으로만 표시돼도', 'normal'], ['이어서 캐릭터 답변이 도착해도', 'reply']]) {
  test(`결과가 ${name} 입력창에 다시 넣지 않는다`, async ({ page }) => {
    const chat = await selectPaper(page, { delivery });
    await chat.getByRole('button', { name: '확인', exact: true }).click();
    await expect(resultMessages(chat)).toHaveCount(1);
    await expect(resultMessages(chat)).not.toContainText('@:');
    await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeEmpty();
  });
}

test('결과가 표시된 뒤 제타가 답변 실패로 메시지를 되돌려도 확장은 복구하지 않는다', async ({ page }) => {
  const chat = await selectPaper(page, { delivery: 'rollback' });
  await chat.getByRole('button', { name: '확인', exact: true }).click();
  await expect(chat.getByRole('alert')).toHaveText('답변을 만들지 못했어요.');
  await expect(resultMessages(chat)).toHaveCount(0);
  await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeEmpty();
});
