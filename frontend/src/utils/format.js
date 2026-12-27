const UNITS = [
  ["d", 86_400],
  ["h", 3_600],
  ["m", 60],
];

// "now", "5m", "3h", "2d", then a date once it is more than a week old
export function timeAgo(value) {
  const date = new Date(value);
  const seconds = (Date.now() - date) / 1000;
  if (seconds > 7 * 86_400) return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const unit = UNITS.find(([, size]) => seconds >= size);
  return unit ? `${Math.floor(seconds / unit[1])}${unit[0]}` : "now";
}

export const countLabel = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Cloudinary makes a smaller, modern version of the image when we ask for it in the address.
export const feedImage = (url) => sizedImage(url, 900);
export const fullImage = (url) => sizedImage(url, 1600);

// Square photos at twice the size on screen, so they stay sharp on phones. Only two sizes, so they are cached well.
export function avatarImage(url, size) {
  const pixels = size > 48 ? 192 : 96;
  return url.replace("/upload/", `/upload/c_fill,w_${pixels},h_${pixels},f_auto,q_auto/`);
}

function sizedImage(url, width) {
  return url.replace("/upload/", `/upload/c_limit,w_${width},f_auto,q_auto/`);
}
