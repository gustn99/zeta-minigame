import { expect, test } from '@playwright/test';

import { openChat } from '../../../../tests/support/zeta.mjs';

async function startDrawing(page) {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/제비뽑기');
  await input.press('Enter');
  return chat;
}

test('목 모드를 켜면 새로고침 없이 키와 대화가 없는 채팅방에서 제비를 만든다', async ({ page }) => {
  await openChat(page, { apiKeyConfigured: false, conversation: 'intro-only' });
  const toggle = page.getByRole('switch', { name: '목 모드' });
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeEnabled();

  const chat = await startDrawing(page);
  await expect(chat.getByRole('button', { name: 'API 키 설정', exact: true })).toBeVisible();
  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();

  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeEnabled();
  await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');
  await expect(chat.getByRole('status')).toHaveText('당번을 정해보세요.');
  await expect(chat.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('listitem')).toHaveCount(4);

  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeEnabled();
  await expect(chat.getByRole('status')).toHaveText('당번을 정해보세요.');

  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
  await startDrawing(page);
  await expect(chat.getByRole('button', { name: 'API 키 설정', exact: true })).toBeVisible();
});

test('페이지를 새로고침해도 선택한 목 모드를 유지한다', async ({ page }) => {
  await openChat(page, { apiKeyConfigured: false, conversation: 'intro-only' });
  const toggle = page.getByRole('switch', { name: '목 모드' });
  await expect(toggle).toBeEnabled();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeEnabled();

  await page.reload();
  await expect(toggle).toBeChecked();
  const chat = await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('당번을 정해보세요.');

  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeEnabled();

  await page.reload();
  await expect(toggle).not.toBeChecked();
  await startDrawing(page);
  await expect(chat.getByRole('button', { name: 'API 키 설정', exact: true })).toBeVisible();
});
