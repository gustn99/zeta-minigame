import { expect, test } from '@playwright/test';
import { drawingConfiguration, interactionResponse } from '../../../../tests/fixtures/drawing.mjs';
import { openChat } from '../../../../tests/support/zeta.mjs';

const apiUrl = 'https://generativelanguage.googleapis.com/**';

async function startDrawing(page) {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/제비뽑기');
  await input.press('Enter');
  return chat;
}

test('목 모드는 키와 대화 없이 로딩 후 제비를 표시하고, 로딩 중 닫으면 종료한다', async ({ page }) => {
  await openChat(page, { useMock: true, apiKeyConfigured: false, conversation: 'intro-only' });
  const chat = await startDrawing(page);

  await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');
  await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');

  await expect(chat.getByRole('status')).toHaveText('당번을 정해보세요.');
  await expect(chat.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('listitem')).toHaveCount(4);
  await expect(chat.getByRole('list', { name: '참가자', exact: true })).toHaveCount(0);
});

test('명령어를 실행하면 뽑는 대상의 설명과 내용을 가린 제비만 볼 수 있다', async ({ page }) => {
  await openChat(page);
  const chat = await startDrawing(page);
  const dialog = chat.getByRole('dialog', { name: '제비뽑기', exact: true });

  await expect(dialog.getByRole('status')).toHaveText('청소 당번을 정해보세요.');
  await expect(dialog.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('listitem')).toHaveCount(2);
  await expect(dialog.getByRole('listitem', { name: '접힌 제비', exact: true })).toHaveCount(2);
  await expect(dialog.getByText('함께 뽑는 사람', { exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('list', { name: '참가자', exact: true })).toHaveCount(0);
  await expect(dialog.getByText('1', { exact: true })).toHaveCount(0);
});

test('로딩 중 스크롤해도 뒤 대화는 움직이지 않고, 닫은 뒤 다시 스크롤할 수 있다', async ({ page }) => {
  await openChat(page);
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.context().route(apiUrl, async route => {
    await held;
    await route.fulfill({ json: interactionResponse() }).catch(() => {});
  });
  const requested = page.waitForRequest(apiUrl);
  const chat = await startDrawing(page);
  await requested;

  try {
    const dialog = chat.getByRole('dialog', { name: '제비뽑기', exact: true });
    await expect(dialog.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');
    await dialog.hover();
    await page.mouse.wheel(0, -1600);
    await page.keyboard.press('PageUp');
    await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();

    await expect(chat.getByRole('log').getByText('대화 40: 오늘은 어떤 이야기를 할까?', { exact: true })).toBeInViewport();
    await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeFocused();
    await chat.getByRole('log').hover();
    await page.mouse.wheel(0, -1600);
    await expect(chat.getByRole('button', { name: '최신 대화로 이동' })).toBeVisible();
  } finally {
    release();
  }
});

test('로딩 중 Escape를 누르면 닫히고 다시 채팅할 수 있다', async ({ page }) => {
  await openChat(page, { useMock: true, apiKeyConfigured: false, conversation: 'intro-only' });
  const chat = await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');
  await page.keyboard.press('Escape');
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await expect(input).toBeFocused();
  await input.fill('계속 이야기하자');
  await input.press('Enter');
  await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('계속 이야기하자', { exact: true })).toBeVisible();
});

test('제비 내용과 결과 약속은 안내나 접근성 문구로도 미리 공개하지 않는다', async ({ page }) => {
  await openChat(page);
  const hidden = '당첨자는 비밀 장소에서 노래하기';
  const game = structuredClone(drawingConfiguration);
  game.purpose = hidden;
  game.promises = [hidden];
  game.resultNarration.closing = hidden;
  game.lots[0].content = hidden;
  await page.context().route(apiUrl, route => route.fulfill({ json: interactionResponse({ found: true, game }) }));

  const chat = await startDrawing(page);
  const dialog = chat.getByRole('dialog', { name: '제비뽑기', exact: true });
  await expect(dialog.getByRole('list', { name: '내용을 가린 제비', exact: true })).toBeVisible();
  await expect(dialog.getByText(hidden)).toHaveCount(0);
  expect(await dialog.ariaSnapshot()).not.toContain(hidden);
});

test('채팅방을 옮겨 다시 실행하면 새 뽑기의 대상 설명과 제비를 표시한다', async ({ page }) => {
  await openChat(page);
  const chat = await startDrawing(page);
  const papers = chat.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('listitem');
  await expect(papers).toHaveCount(2);
  await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  const game = structuredClone(drawingConfiguration);
  game.purpose = '점심 메뉴 정하기';
  game.description = '오늘의 점심 메뉴를 정해보세요.';
  game.lots.push({ id: 'extra', content: '오늘은 쉬기', isWinner: false });
  game.conditions.lotCount = 3;
  await page.context().route(apiUrl, route => route.fulfill({ json: interactionResponse({ found: true, game }) }));
  await startDrawing(page);

  await expect(papers).toHaveCount(3);
  await expect(chat.getByRole('status')).toHaveText('오늘의 점심 메뉴를 정해보세요.');
});

for (const [name, response, message] of [
  ['뽑기 맥락 없음', interactionResponse({ found: false, game: null }), '최근 대화에서 제비뽑기 상황을 찾지 못했어요. 뽑기 조건을 대화로 정한 뒤 다시 실행해 주세요.'],
  ['당첨 수와 다른 구성', interactionResponse({ found: true, game: {
    ...drawingConfiguration, conditions: { ...drawingConfiguration.conditions, winnerCount: 2 },
  } }), '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.'],
  ['깨진 JSON', { status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: '{' }] }] }, '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.'],
  ['미완성 응답', { ...interactionResponse(), status: 'incomplete' }, '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.'],
]) {
  test(`${name}이면 제비 대신 오류와 채팅 복귀 버튼을 표시한다`, async ({ page }) => {
    await openChat(page);
    await page.context().route(apiUrl, route => route.fulfill({ json: response }));
    const chat = await startDrawing(page);

    await expect(chat.getByRole('alert')).toHaveText(message);
    await expect(chat.getByRole('dialog')).toBeVisible();
    await expect(chat.getByRole('list', { name: '내용을 가린 제비', exact: true })).toHaveCount(0);
    await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
    await expect(chat.getByRole('dialog')).toHaveCount(0);
    await expect(chat.getByRole('textbox', { name: '내용 입력하기' })).toBeFocused();
  });
}

for (const [status, json, message] of [
  [400, { error: { details: [{ reason: 'API_KEY_INVALID' }] } }, 'Gemini API 키가 유효하지 않아요. 설정에서 키를 바꾼 뒤 다시 실행해 주세요.'],
  [403, { error: {} }, '이 키로 Gemini를 이용할 권한이 없어요. 키와 프로젝트 권한을 확인한 뒤 다시 실행해 주세요.'],
]) {
  test(`API에서 ${status} 키 오류가 나면 설정 경로를 제공한다`, async ({ page }) => {
    await openChat(page);
    await page.context().route(apiUrl, route => route.fulfill({ status, json }));
    const chat = await startDrawing(page);

    await expect(chat.getByRole('status')).toHaveText(message);
    await expect(chat.getByRole('button', { name: 'API 키 설정', exact: true })).toBeVisible();
  });
}

test('이용 한도에 도달하면 안내하고 사용자가 다시 실행할 수 있다', async ({ page }) => {
  await openChat(page);
  await page.context().route(apiUrl, route => route.fulfill({ status: 429, json: { error: {} } }));
  const chat = await startDrawing(page);

  await expect(chat.getByRole('alert')).toHaveText('Gemini API 이용 한도에 도달했어요. 이용량과 결제 설정을 확인한 뒤 다시 시도해 주세요.');

  await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
  await page.context().route(apiUrl, route => route.fulfill({ json: interactionResponse() }));
  await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('청소 당번을 정해보세요.');
});

test('서버 오류는 자동으로 사라지지 않고 채팅으로 돌아가 다시 대화할 수 있다', async ({ page }) => {
  await openChat(page);
  await page.clock.install();
  await page.context().route(apiUrl, route => route.fulfill({
    status: 503, json: { error: { code: 'service_unavailable', message: 'synthetic-response-not-for-logging' } },
  }));
  const warning = page.waitForEvent('console', {
    predicate: message => message.type() === 'warning' && message.text().startsWith('[제타 제비뽑기] 생성 실패'),
  });

  const chat = await startDrawing(page);
  await expect(chat.getByRole('alert')).toHaveText('Gemini 서버가 일시적으로 요청을 처리하지 못하고 있어요. 잠시 후 다시 시도해 주세요.');
  await expect(chat.getByRole('dialog')).toBeVisible();
  await page.clock.fastForward(12000);
  await expect(chat.getByRole('alert')).toBeVisible();

  const message = await warning;
  expect(await message.args()[1].jsonValue()).toEqual({ stage: 'api-response', httpStatus: 503 });

  await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await expect(input).toBeFocused();
  await input.fill('계속 이야기하자');
  await input.press('Enter');
  await expect(chat.getByRole('region', { name: '대화 내용' }).getByText('계속 이야기하자', { exact: true })).toBeVisible();
});

test('생성이 제한 시간을 넘으면 오류 화면에서 채팅으로 돌아갈 수 있다', async ({ page }) => {
  await openChat(page);
  await page.clock.install();
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.context().route(apiUrl, async route => {
    await held;
    await route.fulfill({ json: interactionResponse() }).catch(() => {});
  });

  const requested = page.waitForRequest(apiUrl);
  const chat = await startDrawing(page);
  await requested;
  await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');
  await page.clock.fastForward(26000);

  await expect(chat.getByRole('alert')).toHaveText('제비뽑기 구성을 만드는 데 시간이 오래 걸려요. 잠시 후 다시 실행해 주세요.');
  await expect(chat.getByRole('dialog')).toBeVisible();
  await chat.getByRole('button', { name: '채팅으로 돌아가기', exact: true }).click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  release();
});

for (const action of ['닫기', '방 이동', '닫고 재실행']) {
  test(`생성 중 ${action} 후 이전 응답이 도착해도 이전 제비 화면을 표시하지 않는다`, async ({ page }) => {
    await openChat(page);
    const newGame = structuredClone(drawingConfiguration);
    newGame.lots.push({ id: 'extra', content: '오늘은 쉬기', isWinner: false });
    newGame.conditions.lotCount = 3;
    let release;
    let delivered;
    let first = true;
    const held = new Promise(resolve => { release = resolve; });
    const responseDelivered = new Promise(resolve => { delivered = resolve; });
    await page.context().route(apiUrl, async route => {
      if (!first) {
        await route.fulfill({ json: interactionResponse({ found: true, game: newGame }) });
        return;
      }

      first = false;
      await held;
      await route.fulfill({ json: interactionResponse() }).catch(() => {});
      delivered();
    });

    const requested = page.waitForRequest(apiUrl);
    const chat = await startDrawing(page);
    await requested;
    await expect(chat.getByRole('status')).toHaveText('제비뽑기를 만들고 있어요.');

    if (action === '닫기') await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
    else if (action === '방 이동') await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
    else {
      await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
      await startDrawing(page);
    }

    if (action === '닫고 재실행') {
      await expect(chat.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('listitem')).toHaveCount(3);
    } else {
      await expect(chat.getByRole('dialog')).toHaveCount(0);
    }

    release();
    await responseDelivered;
    // 브라우저의 예약 작업을 진행한 뒤에도 종료된 요청이 결과를 표시하지 않아야 한다.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    if (action === '닫고 재실행') {
      await expect(chat.getByRole('list', { name: '내용을 가린 제비', exact: true }).getByRole('listitem')).toHaveCount(3);
    } else {
      await expect(chat.getByRole('dialog')).toHaveCount(0);
    }
  });
}
