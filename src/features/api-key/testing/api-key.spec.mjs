import { expect, test } from '@playwright/test';
import { serveExtension, settingsUrl } from '../../../../tests/support/extension.mjs';
import { openChat } from '../../../../tests/support/zeta.mjs';

test('키를 저장하고 설정을 다시 열어도 등록 상태가 유지되며 키 원문은 표시하지 않는다', async ({ page }) => {
  await page.context().route('**/*', route => route.abort());
  await serveExtension(page.context(), { apiKeyConfigured: false });
  await page.goto(settingsUrl);

  await expect(page.getByText('저장된 API 키가 없어요.', { exact: true })).toBeVisible();
  await page.getByLabel('API 키 입력', { exact: true }).fill('synthetic-new-key');
  await page.getByRole('button', { name: '키 저장', exact: true }).click();

  await expect(page.getByRole('status')).toHaveText('API 키를 저장했어요. 채팅에서 /제비뽑기를 다시 실행해 주세요.');
  await expect(page.getByLabel('API 키 입력', { exact: true })).toBeEmpty();

  await page.reload();

  await expect(page.getByText('저장된 API 키가 있어요.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('API 키 입력', { exact: true })).toBeEmpty();

  await page.getByLabel('API 키 입력', { exact: true }).fill('synthetic-replacement-key');
  await page.getByRole('button', { name: '키 저장', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('API 키를 저장했어요. 채팅에서 /제비뽑기를 다시 실행해 주세요.');

  await page.getByRole('button', { name: '저장한 키 삭제' }).click();
  await expect(page.getByRole('status')).toHaveText('저장한 API 키를 삭제했어요.');
  await page.reload();

  await expect(page.getByText('저장된 API 키가 없어요.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '저장한 키 삭제' })).toBeDisabled();
});

test('빈 키는 저장하지 않고 입력을 안내한다', async ({ page }) => {
  await page.context().route('**/*', route => route.abort());
  await serveExtension(page.context(), { apiKeyConfigured: false });
  await page.goto(settingsUrl);

  await expect(page.getByRole('button', { name: '키 저장', exact: true })).toBeEnabled();
  await page.getByLabel('API 키 입력', { exact: true }).fill('   ');
  await page.getByRole('button', { name: '키 저장', exact: true }).click();

  await expect(page.getByRole('alert')).toHaveText('Gemini API 키를 입력해 주세요.');
  await expect(page.getByText('저장된 API 키가 없어요.', { exact: true })).toBeVisible();
});

test('저장에 실패하면 입력한 키를 유지하고 다시 시도하도록 안내한다', async ({ page }) => {
  await page.context().route('**/*', route => route.abort());
  await serveExtension(page.context(), { apiKeyConfigured: false, failSave: true });
  await page.goto(settingsUrl);

  const input = page.getByLabel('API 키 입력', { exact: true });
  await input.fill('synthetic-new-key');
  await page.getByRole('button', { name: '키 저장', exact: true }).click();

  await expect(page.getByRole('alert')).toHaveText('API 키를 저장하지 못했어요. 다시 시도해 주세요.');
  await expect(input).toHaveValue('synthetic-new-key');
  await expect(page.getByText('저장된 API 키가 없어요.', { exact: true })).toBeVisible();
});

test('키가 없으면 설정으로 이동하고, 저장 후 명령어를 다시 실행할 수 있다', async ({ page }) => {
  await openChat(page, { apiKeyConfigured: false });
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/제비뽑기');
  await input.press('Enter');

  await expect(chat.getByRole('status')).toHaveText('Gemini API 키가 없어요. 설정에서 키를 저장한 뒤 다시 실행해 주세요.');

  const settingsOpened = page.context().waitForEvent('page');
  await chat.getByRole('button', { name: 'API 키 설정', exact: true }).click();
  const settings = await settingsOpened;
  await settings.getByLabel('API 키 입력', { exact: true }).fill('synthetic-new-key');
  await settings.getByRole('button', { name: '키 저장', exact: true }).click();
  await expect(settings.getByRole('status')).toHaveText('API 키를 저장했어요. 채팅에서 /제비뽑기를 다시 실행해 주세요.');
  await settings.close();

  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
  await input.fill('/제비뽑기');
  await input.press('Enter');
  await expect(chat.getByRole('status')).toHaveText('청소 당번을 정해보세요.');

  await page.goto(settingsUrl);
  await page.getByRole('button', { name: '저장한 키 삭제' }).click();
  await expect(page.getByRole('status')).toHaveText('저장한 API 키를 삭제했어요.');

  await page.goto('https://zeta-ai.io/ko/rooms/room-a');
  await input.fill('/제비뽑기');
  await input.press('Enter');
  await expect(chat.getByRole('button', { name: 'API 키 설정', exact: true })).toBeVisible();
});

test('설정을 열지 못하면 직접 설정을 여는 경로를 안내한다', async ({ page }) => {
  await openChat(page, { apiKeyConfigured: false, failOpen: true });
  const chat = page.frameLocator('iframe[title="scene"]');

  await chat.getByRole('textbox', { name: '내용 입력하기' }).fill('/제비뽑기');
  await chat.getByRole('textbox', { name: '내용 입력하기' }).press('Enter');
  await chat.getByRole('button', { name: 'API 키 설정', exact: true }).click();

  await expect(chat.getByRole('alert')).toHaveText('키 설정을 확인하거나 열지 못했어요. 확장 관리 화면에서 이 확장의 세부정보 → 확장 프로그램 옵션을 열어 주세요.');
  await expect(chat.getByRole('dialog')).toBeVisible();
  await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
  await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeFocused();
});
