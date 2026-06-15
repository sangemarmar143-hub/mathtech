const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ---------- Chat ----------

export async function createNewChat(token, classLevel) {
  const res = await fetch(`${API_URL}/api/chat/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ classLevel }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to create chat");
  return data;
}

export async function fetchChats(token) {
  const res = await fetch(`${API_URL}/api/chat`, {
    headers: authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to fetch chats");
  return data;
}

export async function fetchChat(token, id) {
  const res = await fetch(`${API_URL}/api/chat/${id}`, {
    headers: authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to fetch chat");
  return data;
}

export async function deleteChatApi(token, id) {
  const res = await fetch(`${API_URL}/api/chat/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to delete chat");
  return data;
}

export async function updateChatClass(token, id, classLevel) {
  const res = await fetch(`${API_URL}/api/chat/${id}/class`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ classLevel }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to update class");
  return data;
}

/**
 * Streams a chat response using Server-Sent Events.
 * onError receives an object: { message, code } where code may be
 * "DAILY_LIMIT_REACHED" or "AUTH" for special handling.
 */
export async function streamChatMessage({ token, chatId, message, classLevel, onChunk, onDone, onError }) {
  try {
    const res = await fetch(`${API_URL}/api/chat/${chatId}/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify({ message, classLevel }),
    });

    if (res.status === 429) {
      const data = await res.json();
      onError?.({ message: data.message || "Daily limit reached", code: "DAILY_LIMIT_REACHED", data });
      return;
    }

    if (res.status === 401) {
      onError?.({ message: "Session expired. Kripya dobara login karein.", code: "AUTH" });
      return;
    }

    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Server error: ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const parts = buffer.split("\n\n");
      buffer = parts.pop();

      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.replace(/^data:\s*/, "");
        try {
          const data = JSON.parse(jsonStr);
          if (data.error) {
            onError?.({ message: data.error, code: "STREAM_ERROR" });
            return;
          }
          if (data.text) {
            onChunk?.(data.text);
          }
          if (data.done) {
            onDone?.(data);
            return;
          }
        } catch (e) {
          // ignore malformed chunk
        }
      }
    }

    onDone?.();
  } catch (err) {
    onError?.({ message: err.message || "Something went wrong", code: "NETWORK" });
  }
}

// ---------- Payments ----------

export async function fetchPlans() {
  const res = await fetch(`${API_URL}/api/payments/plans`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to fetch plans");
  return data;
}

export async function createOrder(token) {
  const res = await fetch(`${API_URL}/api/payments/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to create order");
  return data;
}

export async function verifyPayment(token, payload) {
  const res = await fetch(`${API_URL}/api/payments/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Payment verification failed");
  return data;
}

export { API_URL };
