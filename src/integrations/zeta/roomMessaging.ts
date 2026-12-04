const ZETA_ORIGIN = 'https://zeta-ai.io';
const FRAME_ORIGIN = 'https://frame.pingpong.ai';

const CONNECT = 'zeta-minigames:connect-room';
const REQUEST = 'zeta-minigames:request-room';
const UPDATE = 'zeta-minigames:room';

function roomFromPath(path: string): string | null {
  return path.match(/^\/[a-z]{2}(?:-[A-Za-z]{2})?\/rooms\/([\w-]+)\/?$/)?.[1] ?? null;
}

/** 프레임이 실제 출처를 확인받아 연결한 채널로만 채팅방 식별자를 전달한다. */
export function publishRoomToFrames(): () => void {
  const events = new AbortController();
  const connections = new Map<HTMLIFrameElement, MessagePort>();

  function disconnect(frame: HTMLIFrameElement) {
    const port = connections.get(frame);
    if (!port) return;

    port.onmessage = null;
    port.close();
    connections.delete(frame);
  }

  function send(port: MessagePort, requestId?: string) {
    port.postMessage({ type: UPDATE, roomId: roomFromPath(location.pathname), requestId });
  }

  function removeDetachedFrames() {
    for (const frame of connections.keys()) {
      if (!frame.isConnected || !frame.src.startsWith(`${FRAME_ORIGIN}/v1/`)) disconnect(frame);
    }
  }

  function publish() {
    removeDetachedFrames();
    connections.forEach(port => send(port));
  }

  window.addEventListener('message', event => {
    if (event.origin !== FRAME_ORIGIN || event.data?.type !== CONNECT) return;

    const port = event.ports[0];
    const frame = Array.from(document.querySelectorAll('iframe'))
      .find(candidate => candidate.contentWindow === event.source
        && candidate.src.startsWith(`${FRAME_ORIGIN}/v1/`));

    if (!frame || !port) {
      port?.close();
      return;
    }

    disconnect(frame);
    connections.set(frame, port);

    port.onmessage = ({ data }) => {
      if (data?.type === REQUEST && typeof data.requestId === 'string') send(port, data.requestId);
    };

    port.start();
    send(port);
  }, { signal: events.signal });

  // Navigation API는 pushState로 이동한 채팅방도 알린다.
  const navigation = (window as Window & { navigation?: EventTarget }).navigation;
  navigation?.addEventListener('currententrychange', publish, { signal: events.signal });
  window.addEventListener('popstate', publish, { signal: events.signal });

  const frames = new MutationObserver(removeDetachedFrames);
  frames.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

  return () => {
    events.abort();
    frames.disconnect();
    Array.from(connections.keys()).forEach(disconnect);
  };
}

export function connectRoom(onChange: (roomId: string | null) => void) {
  const pending = new Map<string, (roomId: string | null) => void>();
  let port: MessagePort | null = null;
  let currentRoom: string | null | undefined;

  function disconnect() {
    if (!port) return;

    port.onmessage = null;
    port.close();
    port = null;
  }

  function connect(): MessagePort {
    if (port) return port;

    const channel = new MessageChannel();
    port = channel.port1;

    port.onmessage = ({ data }) => {
      if (data?.type !== UPDATE) return;

      const { roomId, requestId } = data;
      if (requestId !== undefined && (typeof requestId !== 'string' || !pending.has(requestId))) return;
      if (roomId !== null && (typeof roomId !== 'string' || !/^[\w-]+$/.test(roomId))) return;

      if (currentRoom !== roomId) {
        currentRoom = roomId;
        onChange(roomId);
      }

      if (typeof requestId === 'string') pending.get(requestId)?.(roomId);
    };

    port.start();

    // src는 로드할 주소일 뿐 현재 출처를 보장하지 않으므로 문서에 연결된 포트로 응답받는다.
    parent.postMessage({ type: CONNECT }, ZETA_ORIGIN, [channel.port2]);

    return port;
  }

  function getCurrentRoom(signal: AbortSignal): Promise<string | null> {
    if (signal.aborted) return Promise.resolve(null);

    const requestId = crypto.randomUUID();

    return new Promise(resolve => {
      function finish(roomId: string | null) {
        clearTimeout(timeout);
        pending.delete(requestId);
        signal.removeEventListener('abort', cancel);

        resolve(roomId);
      }

      const cancel = () => finish(null);
      const timeout = setTimeout(() => {
        finish(null);
        if (!pending.size) disconnect();
      }, 2000);

      pending.set(requestId, finish);
      signal.addEventListener('abort', cancel, { once: true });

      connect().postMessage({ type: REQUEST, requestId });
    });
  }

  function dispose() {
    disconnect();

    Array.from(pending.values()).forEach(finish => finish(null));
  }

  return { getCurrentRoom, dispose };
}
