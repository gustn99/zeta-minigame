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
    await expect(chat.getByRole('dialog')).toHaveCount(0);
  }

  for (const text of ['', '안녕', ' /', '안녕/']) {
    await input.fill(text);
    await expect(menu).toBeHidden();
  }
});

for (const key of ['ArrowDown', 'ArrowUp']) {
  test(`입력창의 ${key}로 선택하고 Enter를 누르면 명령어를 실행한다`, async ({ page }) => {
    const chat = page.frameLocator('iframe[title="scene"]');
    const input = chat.getByRole('textbox', { name: '내용 입력하기' });
    const option = chat.getByRole('option', { name: /\/제비뽑기/ });

    await input.fill('/');
    await expect(option).toHaveAttribute('aria-selected', 'false');
    await input.press(key);

    await expect(option).toHaveAttribute('aria-selected', 'true');
    await expect(input).toBeFocused();
    await input.press('Enter');

    await expectDrawingStarted(chat);
    await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('/', { exact: true })).toHaveCount(0);
  });
}

test('명령어를 직접 클릭하면 선택한 명령어를 실행한다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/다른명령어');
  await chat.getByRole('option', { name: /\/제비뽑기/ }).click();

  await expectDrawingStarted(chat);
  await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('/다른명령어', { exact: true })).toHaveCount(0);
  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
  await expect(input).toBeEmpty();
  await expect(input).toBeFocused();
});

test('정확한 명령어를 입력하면 해당 항목을 선택하고 Enter로 실행한다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/제비뽑기');
  await expect(chat.getByRole('option', { name: /\/제비뽑기/ })).toHaveAttribute('aria-selected', 'true');
  await input.press('Enter');

  await expectDrawingStarted(chat);
  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
});

test('선택한 상태에서도 Shift+Enter는 줄바꿈하며 실행하지 않는다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await input.fill('/');
  await expect(chat.getByRole('listbox')).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Shift+Enter');

  await expect(input).toHaveValue('/\n');
  await expect(chat.getByRole('dialog')).toHaveCount(0);
});

test('Escape로 목록을 닫아도 입력은 유지하고 입력을 바꾸면 다시 표시한다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  const menu = chat.getByRole('region', { name: '미니게임 명령어' });

  await input.fill('/');
  await expect(menu).toBeVisible();
  await input.press('Escape');

  await expect(menu).toBeHidden();
  await expect(input).toHaveValue('/');
  await expect(input).toBeFocused();

  await input.fill('/다른명령어');
  await expect(menu).toBeVisible();
});

for (const method of ['Enter', '전송 버튼']) {
  test(`선택하지 않은 알 수 없는 명령어는 ${method}으로 일반 메시지를 보낸다`, async ({ page }) => {
    const chat = page.frameLocator('iframe[title="scene"]');
    const input = chat.getByRole('textbox', { name: '내용 입력하기' });

    await input.fill('/다른명령어');
    await expect(chat.getByRole('option')).toHaveAttribute('aria-selected', 'false');

    if (method === 'Enter') await input.press('Enter');
    else await chat.getByRole('button', { name: '전송', exact: true }).click();

    await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('/다른명령어', { exact: true })).toBeVisible();
    await expect(input).toBeEmpty();
    await expect(chat.getByRole('region', { name: '미니게임 명령어' })).toBeHidden();
    await expect(chat.getByRole('dialog')).toHaveCount(0);
  });
}

test('위로 1600px 스크롤한 상태에서도 목록을 보고 선택해 실행한다', async ({ page }) => {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });

  await chat.getByRole('log').hover();
  await page.mouse.wheel(0, -1600);
  await expect(chat.getByRole('button', { name: '최신 대화로 이동' })).toBeVisible();

  await input.fill('/');

  await expect(chat.getByRole('option', { name: /\/제비뽑기/ })).toBeInViewport();
  await input.press('ArrowDown');
  await input.press('Enter');

  await expectDrawingStarted(chat);
});

async function expectDrawingStarted(chat) {
  await expect(chat.getByRole('dialog', { name: '제비뽑기', exact: true })).toBeVisible();
  await expect(chat.getByRole('heading', { name: '제비뽑기', exact: true })).toBeVisible();
  await expect(chat.getByRole('region', { name: '미니게임 명령어' })).toBeHidden();
}
