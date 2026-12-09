import { onBeforeUnmount, onMounted } from 'vue';

import { createEventsLiveClient } from '../services/events-live.service';
import { useEventsStore } from '../stores/events.store';

export function useEventsLiveConnection(): void {
  const eventsStore = useEventsStore();

  const client = createEventsLiveClient(
    (message) => {
      eventsStore.handleSocketMessage(message);
    },
    (state) => {
      eventsStore.setConnectionState(state);
    },
  );

  onMounted(() => {
    client.connect();
  });

  onBeforeUnmount(() => {
    client.disconnect();
  });
}
