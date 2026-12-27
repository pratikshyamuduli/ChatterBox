import { useSyncExternalStore } from "react";

// One shared list of profile photos: { userId: photo address }. Every answer from the server that
// shows people also brings their photos, and client.js puts them here. So changing a photo
// updates it everywhere on the screen at once.
let avatars = {};
const listeners = new Set();

export function mergeAvatars(next) {
  if (!next || Object.entries(next).every(([id, url]) => avatars[id] === url)) return;
  avatars = { ...avatars, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useAvatar = (userId) => useSyncExternalStore(subscribe, () => avatars[userId] || "");
