import { expect, test } from '@playwright/test';
import { openChat } from '../../../../tests/support/zeta.mjs';

test.beforeEach(async ({ page }) => { await openChat(page); });

for (const method of ['Enter', '전송 버튼']) {
  test(`${method}으로 제비뽑기를 실행하면 일반 메시지로 전송되지 않는다`, async ({ page }) => {
    const chat = page.frameLocator('iframe[title="scene"]');
    const input = chat.getByRole('textbox', { name: '내용 입력하기' });
    await input.fill('/제비뽑기');
    if (method === 'Enter') await input.press('Enter');
    else await chat.getByRole('button', { name: '전송', exact: true }).click();
    await expect(chat.getByRole('dialog', { name: '제비뽑기', exact: true })).toBeVisible();
    await expect(chat.getByRole('status')).toHaveText('최근 대화를 확인했어요.');
    await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('/제비뽑기', { exact: true })).toHaveCount(0);
    await expect(input).toBeEmpty();
    await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
    await expect(chat.getByRole('dialog', { name: '제비뽑기', exact: true })).toBeHidden();
  });
}

test('슬래시 입력만 하거나 Shift+Enter로 줄바꿈하면 게임을 시작하지 않는다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/');
  await expect(chat.getByRole('region', { name: '미니게임 명령어' })).toBeVisible();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await input.fill('/제비뽑기');
  await input.press('Shift+Enter');
  await expect(input).toHaveValue('/제비뽑기\n');
  await expect(chat.getByRole('dialog')).toHaveCount(0);
});

test('다시 실행해도 열린 게임은 하나이고, 채팅방을 옮기면 닫힌다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/제비뽑기');
  await input.press('Enter');
  await expect(chat.getByRole('status')).toHaveText('최근 대화를 확인했어요.');
  await input.fill('/제비뽑기');
  await input.press('Enter');
  await expect(chat.getByRole('dialog')).toHaveCount(1);
  await expect(chat.getByRole('status')).toHaveText('최근 대화를 확인했어요.');
  await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await input.fill('/제비뽑기');
  await input.press('Enter');
  await expect(chat.getByRole('dialog')).toBeVisible();
  await expect(chat.getByRole('status')).toHaveText('최근 대화를 확인했어요.');
  await expect(chat.getByRole('alert')).toHaveCount(0);
});

test('일반 대화에 제비뽑기가 등장해도 메시지를 그대로 보낸다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const text = '우리 제비뽑기 할까?';
  await chat.getByRole('textbox', { name: '내용 입력하기' }).fill(text);
  await chat.getByRole('textbox', { name: '내용 입력하기' }).press('Enter');
  await expect(chat.getByRole('region', { name: '대화 내용' }).getByText(text, { exact: true })).toBeVisible();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
});
