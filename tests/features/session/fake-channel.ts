import type {
  SessionChannel,
  SessionMessage,
} from "@/features/session/idle-controller";

/**
 * Bus en memoria que imita BroadcastChannel: un mensaje publicado por una pestaña llega a
 * todas las demás suscritas al mismo bus, nunca a la emisora.
 */
export function createFakeBus() {
  const endpoints = new Set<{
    listeners: Set<(message: SessionMessage) => void>;
  }>();
  const sent: SessionMessage[] = [];

  function connect(): SessionChannel {
    const endpoint = {
      listeners: new Set<(message: SessionMessage) => void>(),
    };
    endpoints.add(endpoint);
    return {
      post(message) {
        sent.push(message);
        for (const other of endpoints) {
          if (other === endpoint) continue;
          for (const listener of other.listeners) listener(message);
        }
      },
      subscribe(listener) {
        endpoint.listeners.add(listener);
        return () => endpoint.listeners.delete(listener);
      },
      close() {
        endpoints.delete(endpoint);
      },
    };
  }

  return { connect, sent };
}
