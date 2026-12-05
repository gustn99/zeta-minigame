import { expect, test } from '@playwright/test';
import { openChat } from '../../../../tests/support/zeta.mjs';

for (const scrollUp of [false, true]) {
  test(`${scrollUp ? '대화를 위로 1600px 스크롤한 상태' : '대화의 가장 아래'}에서 실행하면 최근 대화를 확인한다`, async ({ page }) => {
    await openChat(page);

    const chat = page.frameLocator('iframe[title="scene"]');

    if (scrollUp) {
      await chat.getByRole('log').hover();
      await page.mouse.wheel(0, -1600);
      await expect(chat.getByRole('button', { name: '최신 대화로 이동' })).toBeVisible();
    }

    const input = chat.getByRole('textbox', { name: '내용 입력하기' });


    await input.fill('/제비뽑기');
    await input.press('Enter');


    await expect(chat.getByRole('status')).toHaveText('청소 당번을 정해보세요.');
    await expect(chat.getByRole('log').getByText('대화 40: 오늘은 어떤 이야기를 할까?', { exact: true })).toBeInViewport();
    await expect(chat.getByRole('alert')).toHaveCount(0);
  });
}

test('말풍선이 20개보다 적은 대화에서도 실행할 수 있다', async ({ page }) => {
  await openChat(page, { conversation: 'short' });
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/제비뽑기');
  await input.press('Enter');

  await expect(chat.getByRole('status')).toHaveText('청소 당번을 정해보세요.');
  await expect(chat.getByRole('alert')).toHaveCount(0);
});

test('도입만 있고 대화가 없으면 오류 화면에서 채팅으로 돌아간다', async ({ page }) => {
  await openChat(page, { conversation: 'intro-only' });
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/제비뽑기');
  await input.press('Enter');

  await expect(chat.getByRole('alert')).toHaveText('읽을 대화가 없어요. 대화를 나눈 뒤 다시 시도해 주세요.');
  await expect(chat.getByRole('dialog')).toBeVisible();
  await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await expect(input).toBeEmpty();
});

test('답변이 계속 작성 중이라 최근 대화를 확인하지 못하면 오류 화면을 표시한다', async ({ page }) => {
  await openChat(page, { conversation: 'generating' });
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/제비뽑기');
  await input.press('Enter');

  await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');
  await expect(chat.getByRole('alert')).toHaveText('최신 대화를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.', { timeout: 10000 });
  await expect(chat.getByRole('dialog')).toBeVisible();
  await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
});
