// The app chooses message ids itself, so a retry sends the same id and can never create a copy.
// This makes a normal MongoDB id: 8 characters of time, then 16 random ones.
export function newMessageId() {
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  const random = crypto.getRandomValues(new Uint8Array(8));
  return time + [...random].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function previewText(message) {
  if (!message) return "";
  if (message.unsent) return "Message unsent";
  return message.text || "Photo";
}

const formatTime = (value) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function formatDay(value) {
  const day = new Date(value).toDateString();
  if (day === new Date().toDateString()) return "Today";
  if (day === new Date(Date.now() - 86_400_000).toDateString()) return "Yesterday";
  return new Date(value).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

const GROUP_GAP_MS = 5 * 60_000;

const inSameGroup = (a, b) =>
  a && b && a.from === b.from && formatDay(a.at) === formatDay(b.at) && new Date(b.at) - new Date(a.at) < GROUP_GAP_MS;

// Adds what the screen needs to each message: day headings, grouping, and "Sent" or "Seen".
export function layoutMessages(messages, myId, peerReadAt) {
  const mine = messages.filter((message) => message.from === myId && !message.unsent && !message.status);
  const lastMine = mine.at(-1);
  const lastSeen = peerReadAt && mine.findLast((message) => new Date(message.at) <= new Date(peerReadAt));

  return messages.map((message, index) => {
    const previous = messages[index - 1];
    const isLastInGroup = !inSameGroup(message, messages[index + 1]);
    let receipt = "";
    if (message === lastSeen) receipt = "Seen";
    else if (message === lastMine) receipt = "Sent";
    return {
      message,
      isMine: message.from === myId,
      day: !previous || formatDay(previous.at) !== formatDay(message.at) ? formatDay(message.at) : "",
      isFirstInGroup: !inSameGroup(previous, message),
      time: isLastInGroup ? formatTime(message.at) : "",
      receipt,
    };
  });
}
