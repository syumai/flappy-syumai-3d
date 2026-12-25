export function shareUrl(score: number) {
  const query = new URLSearchParams({
    text: `Flappy syumai 3Dで${score}点を獲得しました！ #flappysyumai3d`,
    url: "https://flappy3d.syum.ai/",
  });
  return `https://twitter.com/intent/tweet?${query}`;
}
