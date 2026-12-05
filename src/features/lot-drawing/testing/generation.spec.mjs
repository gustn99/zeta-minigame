import { expect, test } from '@playwright/test';
import { drawingConfiguration, interactionResponse } from '../../../../tests/fixtures/drawing.mjs';
import { openChat } from '../../../../tests/support/zeta.mjs';

const apiUrl = 'https://generativelanguage.googleapis.com/**';
const resultLabel = '[제타 제비뽑기] 자동 구성';

function collectConfigurations(page) {
  const results = [];
  page.on('console', message => {
    if (message.type() === 'info' && message.text().startsWith(resultLabel)) {
      results.push(message.args()[1].jsonValue());
    }
  });

  return () => Promise.all(results);
}

async function startDrawing(page) {
  const chat = page.frameLocator('iframe[title="scene"]');
  const input = chat.getByRole('textbox', { name: '내용 입력하기' });
  await input.fill('/제비뽑기');
  await input.press('Enter');
  return chat;
}

test('명령어를 실행하면 생성한 구성을 콘솔에서 확인할 수 있다', async ({ page }) => {
  await openChat(page);
  const configurations = collectConfigurations(page);
  const chat = await startDrawing(page);

  await expect(chat.getByRole('status')).toHaveText('제비뽑기 구성을 만들었어요. 결과는 콘솔에서 확인해 주세요.');
  await expect.poll(configurations).toEqual([drawingConfiguration]);
});

for (const [name, response, message] of [
  ['뽑기 맥락 없음', interactionResponse({ found: false, game: null }), '최근 대화에서 제비뽑기 상황을 찾지 못했어요. 뽑기 조건을 대화로 정한 뒤 다시 실행해 주세요.'],
  ['당첨 수와 다른 구성', interactionResponse({ found: true, game: {
    ...drawingConfiguration, conditions: { ...drawingConfiguration.conditions, winnerCount: 2 },
  } }), '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.'],
  ['깨진 JSON', { status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: '{' }] }] }, '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.'],
  ['미완성 응답', { ...interactionResponse(), status: 'incomplete' }, '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.'],
]) {
  test(`${name}이면 안내 후 종료하고 구성을 출력하지 않는다`, async ({ page }) => {
    await openChat(page);
    await page.context().route(apiUrl, route => route.fulfill({ json: response }));
    const configurations = collectConfigurations(page);
    const chat = await startDrawing(page);

    await expect(chat.getByRole('alert')).toHaveText(message);
    await expect(chat.getByRole('dialog')).toHaveCount(0);
    expect(await configurations()).toEqual([]);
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

  await page.context().route(apiUrl, route => route.fulfill({ json: interactionResponse() }));
  await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('제비뽑기 구성을 만들었어요. 결과는 콘솔에서 확인해 주세요.');
});

test('Gemini 서버가 일시적으로 응답하지 못하면 원인과 비밀 없는 진단 정보를 확인할 수 있다', async ({ page }) => {
  await openChat(page);
  await page.context().route(apiUrl, route => route.fulfill({
    status: 503, json: { error: { code: 'service_unavailable', message: 'synthetic-response-not-for-logging' } },
  }));
  const warning = page.waitForEvent('console', {
    predicate: message => message.type() === 'warning' && message.text().startsWith('[제타 제비뽑기] 생성 실패'),
  });

  const chat = await startDrawing(page);
  await expect(chat.getByRole('alert')).toHaveText('Gemini 서버가 일시적으로 요청을 처리하지 못하고 있어요. 잠시 후 /제비뽑기로 다시 시도해 주세요.');
  await expect(chat.getByRole('dialog')).toHaveCount(0);

  const message = await warning;
  expect(await message.args()[1].jsonValue()).toEqual({ stage: 'api-response', httpStatus: 503 });
});

test('생성이 제한 시간을 넘으면 안내 후 종료한다', async ({ page }) => {
  await openChat(page);
  await page.clock.install();
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.context().route(apiUrl, async route => {
    await held;
    await route.fulfill({ json: interactionResponse() }).catch(() => {});
  });

  const chat = await startDrawing(page);
  await expect(chat.getByRole('status')).toHaveText('제비뽑기 구성을 만들고 있어요.');
  await page.clock.fastForward(26000);

  await expect(chat.getByRole('alert')).toHaveText('제비뽑기 구성을 만드는 데 시간이 오래 걸려요. 잠시 후 다시 실행해 주세요.');
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  release();
});

for (const action of ['닫기', '방 이동', '재실행']) {
  test(`생성 중 ${action} 후 이전 응답이 도착해도 구성을 출력하지 않는다`, async ({ page }) => {
    await openChat(page);
    const configurations = collectConfigurations(page);
    let release;
    let delivered;
    let first = true;
    const held = new Promise(resolve => { release = resolve; });
    const responseDelivered = new Promise(resolve => { delivered = resolve; });
    await page.context().route(apiUrl, async route => {
      if (!first) {
        await route.fulfill({ json: interactionResponse() });
        return;
      }

      first = false;
      await held;
      await route.fulfill({ json: interactionResponse() }).catch(() => {});
      delivered();
    });

    const chat = await startDrawing(page);
    await expect(chat.getByRole('status')).toHaveText('제비뽑기 구성을 만들고 있어요.');

    if (action === '닫기') await chat.getByRole('button', { name: '제비뽑기 닫기' }).click();
    else if (action === '방 이동') await page.getByRole('button', { name: '다른 채팅방으로 이동' }).click();
    else await startDrawing(page);

    if (action === '재실행') {
      await expect(chat.getByRole('status')).toHaveText('제비뽑기 구성을 만들었어요. 결과는 콘솔에서 확인해 주세요.');
    } else {
      await expect(chat.getByRole('dialog')).toHaveCount(0);
    }

    release();
    await responseDelivered;
    // 브라우저의 예약 작업을 진행한 뒤에도 종료된 요청이 결과를 표시하지 않아야 한다.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await configurations()).toHaveLength(action === '재실행' ? 1 : 0);
    if (action !== '재실행') await expect(chat.getByRole('dialog')).toHaveCount(0);
  });
}
