import { messages } from "./messages";
import type { Locale } from "./locale";
export function shareUrl(score: number, locale: Locale) {
  const query = new URLSearchParams({
    text: `${messages[locale].post(score)} #flappysyumai3d`,
    url: "https://flappy3d.syum.ai/",
  });
  return `https://twitter.com/intent/tweet?${query}`;
}
