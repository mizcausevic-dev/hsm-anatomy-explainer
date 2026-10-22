export type CanonicalEventName =
  | 'lead_submit'
  | 'sponsor_click'
  | 'affiliate_out'
  | 'demo_request'
  | 'premium_view'
  | 'partner_click'
  | 'newsletter_signup'
  | 'tool_complete'
  | 'marketplace_outbound_click'
  | 'content_engagement_click'
  | 'self_serve_cta_click';

export interface TelemetryEventRecord {
  id: string;
  timestamp: string;
  event: CanonicalEventName;
  parameters: {
    property_id: string;
    content_type: string;
    cta_target?: string;
    placement?: string;
    destination?: string;
    offer?: string;
    frame_index?: number;
    act_slug?: string;
  };
}

type Listener = (events: TelemetryEventRecord[]) => void;

const eventHistory: TelemetryEventRecord[] = [];
const listeners: Set<Listener> = new Set();

export function emitCanonicalEvent(
  event: CanonicalEventName,
  params: Omit<TelemetryEventRecord['parameters'], 'property_id'>
): TelemetryEventRecord {
  const record: TelemetryEventRecord = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString().split('T')[1].slice(0, 12),
    event,
    parameters: {
      property_id: 'kg-hsm-anatomy-explainer',
      ...params,
    },
  };

  eventHistory.unshift(record);
  if (eventHistory.length > 25) {
    eventHistory.pop();
  }

  // Optional GTM dataLayer push if present on window
  if (typeof window !== 'undefined') {
    const win = window as unknown as { dataLayer?: Record<string, unknown>[] };
    if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({
        event: record.event,
        ...record.parameters,
      });
    }
  }

  listeners.forEach((fn) => fn([...eventHistory]));
  return record;
}

export function subscribeTelemetry(listener: Listener): () => void {
  listeners.add(listener);
  listener([...eventHistory]);
  return () => {
    listeners.delete(listener);
  };
}
