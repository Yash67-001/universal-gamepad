import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ControllerState,
  ConnectionStatus,
  LatencyReport,
  MotionTelemetryState,
  encodeControllerState,
  encodePingPacket,
  calculateRttMs,
  PacketType,
  PROTOCOL_VERSION,
  HandshakeRequestPayload,
  HandshakeResponsePayload,
} from '@universal-gamepad/shared-protocol';
import { detectDeviceCapabilities } from '../utils/capabilities';

interface UseGamepadSocketResult {
  status: ConnectionStatus;
  latency: LatencyReport;
  errorMessage: string | null;
  serverParams: { host: string; port: number; session: string; hasToken: boolean };
  sendInputState: (state: ControllerState) => void;
  sendMouseMove: (dx: number, dy: number) => void;
  sendMouseClick: (button: 'left' | 'right', down: boolean) => void;
  sendMouseScroll: (deltaY: number) => void;
  sendProfileChange: (profile: string) => void;
  sendMotionTelemetry: (motion: MotionTelemetryState) => void;
  connectWithPin: (pin: string, hostOverride?: string, portOverride?: number) => void;
  disconnect: () => void;
}

export function useGamepadSocket(): UseGamepadSocketResult {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [latency, setLatency] = useState<LatencyReport>({
    rttMs: 0,
    jitterMs: 0,
    packetsSent: 0,
    packetsReceived: 0,
    packetLossPercent: 0,
    lastUpdated: Date.now(),
  });

  const socketRef = useRef<WebSocket | null>(null);
  const transportModeRef = useRef<'ws' | 'http'>('ws');
  const httpBaseRef = useRef<string>('');
  const httpSendingRef = useRef(false);
  const pendingHttpPayloadRef = useRef<Record<string, any> | null>(null);
  const pendingMouseDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const sequenceRef = useRef<number>(0);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const packetsSentRef = useRef<number>(0);

  const getParamsFromUrl = useCallback(() => {
    if (typeof window === 'undefined') {
      return { host: '', port: 8080, token: '', pin: '', session: '', hasToken: false };
    }
    const params = new URLSearchParams(window.location.search);
    const currentHostname = window.location.hostname;
    const isHttpsPage = window.location.protocol === 'https:';
    const isLocalhost = !currentHostname || currentHostname === 'localhost' || currentHostname === '127.0.0.1';
    const host = !isLocalhost ? currentHostname : (params.get('host') || '127.0.0.1');
    const urlPort = window.location.port ? parseInt(window.location.port, 10) : (isHttpsPage ? 8443 : 8080);
    const port = isHttpsPage && window.location.port
      ? urlPort
      : parseInt(params.get('port') || String(urlPort), 10);
    const token = params.get('token') || '';
    const pin = params.get('pin') || '';
    const session = params.get('session') || '';
    return { host, port, token, pin, session, hasToken: !!token || !!pin };
  }, []);

  const [serverParams] = useState(getParamsFromUrl);
  const autoConnectAttempted = useRef(false);
  const isSilentStorageReconnectRef = useRef(false);

  const flushHttpQueue = useCallback(async () => {
    if (transportModeRef.current !== 'http' || httpSendingRef.current || !httpBaseRef.current) return;

    const payload = pendingHttpPayloadRef.current ? { ...pendingHttpPayloadRef.current } : {};
    const md = pendingMouseDeltaRef.current;
    if (Math.abs(md.dx) > 0.01 || Math.abs(md.dy) > 0.01) {
      payload.mouseMove = { dx: md.dx, dy: md.dy };
      pendingMouseDeltaRef.current = { dx: 0, dy: 0 };
    }
    pendingHttpPayloadRef.current = null;

    if (Object.keys(payload).length === 0) return;

    httpSendingRef.current = true;
    try {
      await fetch(`${httpBaseRef.current}/api/http-input`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
    } catch {
      // Best-effort real-time fallback frame
    } finally {
      httpSendingRef.current = false;
      const hasMoreDelta =
        Math.abs(pendingMouseDeltaRef.current.dx) > 0.01 ||
        Math.abs(pendingMouseDeltaRef.current.dy) > 0.01;
      if (pendingHttpPayloadRef.current || hasMoreDelta) {
        void flushHttpQueue();
      }
    }
  }, []);

  const queueHttpField = useCallback(
    (fields: Record<string, any>) => {
      pendingHttpPayloadRef.current = {
        ...(pendingHttpPayloadRef.current || {}),
        ...fields,
      };
      void flushHttpQueue();
    },
    [flushHttpQueue]
  );

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    if (transportModeRef.current === 'http' && httpBaseRef.current) {
      fetch(`${httpBaseRef.current}/api/http-disconnect`, { method: 'POST', keepalive: true }).catch(() => {});
    }
    transportModeRef.current = 'ws';
    pendingHttpPayloadRef.current = null;
    pendingMouseDeltaRef.current = { dx: 0, dy: 0 };
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
    setStatus('disconnected');
  }, []);

  const pairViaHttpFallback = useCallback(
    async (host: string, port: number, pin: string, token: string, session: string) => {
      const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
      const base = `${protocol}//${host}:${port}`;
      httpBaseRef.current = base;

      const caps = detectDeviceCapabilities();
      const handshake: HandshakeRequestPayload = {
        type: 'handshake_request',
        protocolVersion: PROTOCOL_VERSION,
        sessionId: session || serverParams.session,
        token,
        pin,
        deviceCapabilities: caps,
        clientTime: Date.now(),
      };

      try {
        const res = await fetch(`${base}/api/http-pair`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(handshake),
        });
        const data = (await res.json()) as HandshakeResponsePayload;
        if (res.ok && data.success) {
          transportModeRef.current = 'http';
          isSilentStorageReconnectRef.current = false;
          setStatus('connected');
          setErrorMessage(null);
          if (typeof window !== 'undefined') {
            if (pin) localStorage.setItem('ug_last_pin', pin);
            if (token) localStorage.setItem('ug_last_token', token);
            localStorage.setItem('ug_last_host', host);
          }

          if (pingTimerRef.current) clearInterval(pingTimerRef.current);
          pingTimerRef.current = setInterval(async () => {
            if (transportModeRef.current !== 'http') return;
            const start = performance.now();
            try {
              const r = await fetch(`${base}/api/http-input`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pingTime: Date.now() }),
              });
              if (r.ok) {
                const rtt = Math.max(0.5, Math.round((performance.now() - start) * 10) / 10);
                setLatency((prev) => ({
                  ...prev,
                  rttMs: rtt,
                  packetsSent: packetsSentRef.current,
                  packetsReceived: prev.packetsReceived + 1,
                  lastUpdated: Date.now(),
                }));
                queueHttpField({ rttMs: rtt });
              }
            } catch {
              // Transient network glitch
            }
          }, 1200);
          return;
        }

        setStatus('disconnected');
        if (isSilentStorageReconnectRef.current) {
          isSilentStorageReconnectRef.current = false;
          localStorage.removeItem('ug_last_pin');
          setErrorMessage(null);
        } else {
          setErrorMessage(data.error || 'Authentication failed. Please check the PIN.');
        }
      } catch {
        setStatus('disconnected');
        setErrorMessage('Could not connect to computer. Check Wi-Fi and accept the HTTPS prompt.');
      }
    },
    [queueHttpField, serverParams.session]
  );

  const connectToHost = useCallback(
    (host: string, port: number, pin = '', token = '', session = '') => {
      disconnect();
      setStatus('pairing');
      setErrorMessage(null);

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${host}:${port}/gamepad-ws`;
      let didOpen = false;
      let fallbackTriggered = false;

      const tryHttpFallbackIfHttps = () => {
        if (fallbackTriggered) return;
        fallbackTriggered = true;
        if (window.location.protocol === 'https:') {
          void pairViaHttpFallback(host, port, pin, token, session);
        } else {
          setStatus('disconnected');
          setErrorMessage('Could not connect to computer. Ensure you are on the same Wi-Fi/network.');
        }
      };

      try {
        const ws = new WebSocket(wsUrl);
        ws.binaryType = 'arraybuffer';
        socketRef.current = ws;

        ws.onopen = () => {
          didOpen = true;
          transportModeRef.current = 'ws';
          const caps = detectDeviceCapabilities();
          const handshake: HandshakeRequestPayload = {
            type: 'handshake_request',
            protocolVersion: PROTOCOL_VERSION,
            sessionId: session || serverParams.session,
            token,
            pin,
            deviceCapabilities: caps,
            clientTime: Date.now(),
          };
          ws.send(JSON.stringify(handshake));
        };

        ws.onmessage = (event) => {
          if (typeof event.data === 'string') {
            try {
              const msg = JSON.parse(event.data);
              if (msg.type === 'handshake_response') {
                const res = msg as HandshakeResponsePayload;
                if (res.success) {
                  isSilentStorageReconnectRef.current = false;
                  setStatus('connected');
                  setErrorMessage(null);
                  if (typeof window !== 'undefined') {
                    if (pin) localStorage.setItem('ug_last_pin', pin);
                    if (token) localStorage.setItem('ug_last_token', token);
                    localStorage.setItem('ug_last_host', host);
                  }
                } else {
                  setStatus('disconnected');
                  if (isSilentStorageReconnectRef.current) {
                    isSilentStorageReconnectRef.current = false;
                    if (typeof window !== 'undefined') {
                      localStorage.removeItem('ug_last_pin');
                    }
                    setErrorMessage(null);
                  } else {
                    console.error('Handshake failed:', res.error);
                    setErrorMessage(res.error || 'Authentication failed. Please check the PIN.');
                  }
                }
              }
            } catch (err) {
              console.error('Failed to parse text frame:', err);
            }
            return;
          }

          if (event.data instanceof ArrayBuffer) {
            const view = new DataView(event.data);
            if (view.byteLength >= 8) {
              const pType = view.getUint8(2);
              if (pType === PacketType.PONG) {
                const origTimestamp = view.getUint32(4, true);
                const rtt = calculateRttMs(origTimestamp);
                if (ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: 'latency_report', rttMs: rtt }));
                }
                setLatency((prev) => ({
                  ...prev,
                  rttMs: rtt,
                  packetsSent: packetsSentRef.current,
                  packetsReceived: prev.packetsReceived + 1,
                  lastUpdated: Date.now(),
                }));
              }
            }
          }
        };

        ws.onerror = () => {
          if (!didOpen) {
            tryHttpFallbackIfHttps();
          } else {
            setStatus('disconnected');
            setErrorMessage('Could not connect to computer. Ensure you are on the same Wi-Fi/network.');
          }
        };

        ws.onclose = () => {
          if (!didOpen) {
            tryHttpFallbackIfHttps();
            return;
          }
          if (transportModeRef.current === 'ws') {
            setStatus('disconnected');
          }
          if (pingTimerRef.current) {
            clearInterval(pingTimerRef.current);
            pingTimerRef.current = null;
          }
        };

        pingTimerRef.current = setInterval(() => {
          if (transportModeRef.current === 'ws' && ws.readyState === WebSocket.OPEN) {
            const pingBuf = encodePingPacket();
            ws.send(pingBuf);
          }
        }, 1000);
      } catch (err) {
        console.error('WebSocket connection error:', err);
        tryHttpFallbackIfHttps();
      }
    },
    [disconnect, pairViaHttpFallback, serverParams.session]
  );

  const connectWithPin = useCallback(
    (pin: string, hostOverride?: string, portOverride?: number) => {
      isSilentStorageReconnectRef.current = false;
      const h = hostOverride || serverParams.host || window.location.hostname || '127.0.0.1';
      const p = portOverride || serverParams.port || 8080;
      connectToHost(h, p, pin, '', serverParams.session);
    },
    [connectToHost, serverParams]
  );

  useEffect(() => {
    if (autoConnectAttempted.current) return;
    autoConnectAttempted.current = true;

    const params = getParamsFromUrl();
    const savedPin = typeof window !== 'undefined' ? localStorage.getItem('ug_last_pin') || '' : '';
    const pinToUse = params.pin || savedPin;

    if (params.token || pinToUse) {
      isSilentStorageReconnectRef.current = !params.token && !params.pin && !!savedPin;
      connectToHost(params.host, params.port, pinToUse, params.token, params.session);
    }
  }, [connectToHost, getParamsFromUrl]);

  const sendInputState = useCallback(
    (state: ControllerState) => {
      sequenceRef.current = (sequenceRef.current + 1) & 0xff;
      packetsSentRef.current++;

      if (transportModeRef.current === 'http') {
        queueHttpField({ state: { ...state, sequence: sequenceRef.current } });
        return;
      }

      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
      const buffer = encodeControllerState(state, sequenceRef.current);
      socketRef.current.send(buffer);
    },
    [queueHttpField]
  );

  const sendMouseMove = useCallback(
    (dx: number, dy: number) => {
      if (transportModeRef.current === 'http') {
        pendingMouseDeltaRef.current.dx += dx;
        pendingMouseDeltaRef.current.dy += dy;
        void flushHttpQueue();
        return;
      }
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(JSON.stringify({ type: 'mouse_move', dx, dy }));
    },
    [flushHttpQueue]
  );

  const sendMouseClick = useCallback(
    (button: 'left' | 'right', down: boolean) => {
      if (transportModeRef.current === 'http') {
        queueHttpField({ mouseClick: { button, down } });
        return;
      }
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(JSON.stringify({ type: 'mouse_click', button, down }));
    },
    [queueHttpField]
  );

  const sendMouseScroll = useCallback(
    (deltaY: number) => {
      if (transportModeRef.current === 'http') {
        queueHttpField({ mouseScroll: { deltaY } });
        return;
      }
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(JSON.stringify({ type: 'mouse_scroll', deltaY }));
    },
    [queueHttpField]
  );

  const sendProfileChange = useCallback(
    (profile: string) => {
      if (transportModeRef.current === 'http') {
        queueHttpField({ profile });
        return;
      }
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(JSON.stringify({ type: 'set_profile', profile }));
    },
    [queueHttpField]
  );

  const sendMotionTelemetry = useCallback(
    (motion: MotionTelemetryState) => {
      if (transportModeRef.current === 'http') {
        queueHttpField({ motionTelemetry: motion });
        return;
      }
      if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(JSON.stringify({ type: 'motion_telemetry', motion }));
    },
    [queueHttpField]
  );

  return {
    status,
    latency,
    errorMessage,
    serverParams,
    sendInputState,
    sendMouseMove,
    sendMouseClick,
    sendMouseScroll,
    sendProfileChange,
    sendMotionTelemetry,
    connectWithPin,
    disconnect,
  };
}
