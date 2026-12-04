import { expect, test } from '@playwright/test';
import { openChat } from '../../../../tests/support/zeta.mjs';

test.beforeEach(async ({ page }) => {
  await openChat(page);
});

test('슬래시로 시작하면 명령어와 설명을 보고, 지우거나 일반 문장으로 바꾸면 목록이 사라진다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  const menu = chat.getByRole('region', { name: '미니게임 명령어' });
  await expect(menu).toBeHidden();
  for (const text of ['/', '/제비뽑기', '/다른명령어']) {
    await input.fill(text);
    await expect(menu).toBeVisible();
    await expect(menu.getByText('/제비뽑기', { exact: true })).toBeVisible();
    await expect(menu.getByText('캐릭터와 함께 종이 제비를 뽑아요.')).toBeVisible();
    await expect(input).toHaveValue(text);
  }
  for (const text of ['', '안녕', ' /', '안녕/']) {
    await input.fill(text);
    await expect(menu).toBeHidden();
  }
});

test('알 수 없는 슬래시 명령어는 일반 메시지로 보낼 수 있다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  await chat.getByRole('textbox', { name: '내용 입력하기' }).fill('/다른명령어');
  await expect(chat.getByRole('region', { name: '미니게임 명령어' })).toBeVisible();
  await chat.getByRole('button', { name: '전송', exact: true }).click();
  await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('/다른명령어', { exact: true })).toBeVisible();
  await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeEmpty();
  await expect(chat.getByRole('region', { name: '미니게임 명령어' })).toBeHidden();
});
