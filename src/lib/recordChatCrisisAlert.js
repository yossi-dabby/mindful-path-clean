// Only after local help is visible. Never retry with a direct entity write.
export async function recordSafetyAlert(client, surface, reasonCode, conversationId) {
  try {
    const result = await client.functions.invoke('recordSafetyAlert', {
      surface, reason_code: reasonCode,
      ...(conversationId ? { conversation_id: conversationId } : {}),
    });
    return result?.data?.ok === true;
  } catch {
    console.warn('[Chat] Unable to save safety record');
    return false;
  }
}

export async function trackChatCrisisDetection(client, severity, confidence) {
  try {
    await client.analytics.track({
      eventName: 'crisis_detected_llm_layer2',
      properties: { severity, confidence, surface: 'chat' },
    });
  } catch {
    // Optional analytics must not influence delivery or the alert write.
  }
}
