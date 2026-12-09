export type WebSocketMessageHandler<T> = (message: T) => void;

export type WebSocketConnectionState =
  'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface WebSocketClientOptions {
  reconnect?: boolean;
  maxReconnectDelay?: number;
  onStateChange?: (state: WebSocketConnectionState) => void;
}

export class WebSocketClient<TMessage> {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private manuallyDisconnected = false;

  private readonly url: string;
  private readonly onMessage: WebSocketMessageHandler<TMessage>;
  private readonly reconnectEnabled: boolean;
  private readonly maxReconnectDelay: number;
  private readonly onStateChange?: (state: WebSocketConnectionState) => void;

  constructor(
    url: string,
    onMessage: WebSocketMessageHandler<TMessage>,
    options: WebSocketClientOptions = {},
  ) {
    this.url = url;
    this.onMessage = onMessage;
    this.reconnectEnabled = options.reconnect ?? true;
    this.maxReconnectDelay = options.maxReconnectDelay ?? 30_000;
    this.onStateChange = options.onStateChange;
  }

  connect(): void {
    this.manuallyDisconnected = false;

    if (this.reconnectTimer) {
      return;
    }

    if (
      this.socket?.readyState === WebSocket.OPEN ||
      this.socket?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    this.updateState('connecting');
    this.openSocket();
  }

  disconnect(): void {
    this.manuallyDisconnected = true;
    this.reconnectAttempts = 0;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const socket = this.socket;
    this.socket = null;
    socket?.close();

    this.updateState('disconnected');
  }

  private openSocket(): void {
    const socket = new WebSocket(this.url);
    this.socket = socket;

    // Ignore late events from a socket that was replaced or disconnected.
    const isCurrent = () => this.socket === socket;

    socket.onopen = () => {
      if (!isCurrent()) {
        return;
      }

      this.reconnectAttempts = 0;
      this.updateState('connected');
    };

    socket.onmessage = (event) => {
      if (!isCurrent()) {
        return;
      }

      try {
        const message = JSON.parse(event.data) as TMessage;
        this.onMessage(message);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    socket.onclose = () => {
      if (!isCurrent()) {
        return;
      }

      this.socket = null;

      if (!this.manuallyDisconnected && this.reconnectEnabled) {
        this.scheduleReconnect();
        return;
      }

      this.updateState('disconnected');
    };

    socket.onerror = (error) => {
      if (!isCurrent()) {
        return;
      }

      console.error('WebSocket error:', error);
    };
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      return;
    }

    this.updateState('reconnecting');

    const delay = Math.min(
      1000 * 2 ** this.reconnectAttempts,
      this.maxReconnectDelay,
    );

    this.reconnectAttempts += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;

      if (!this.manuallyDisconnected) {
        this.openSocket();
      }
    }, delay);
  }

  private updateState(state: WebSocketConnectionState): void {
    this.onStateChange?.(state);
  }
}
