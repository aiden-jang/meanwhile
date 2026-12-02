export const loadTongaPassage = () =>
  import("./TongaPassage").then(({ TongaPassage }) => ({ default: TongaPassage }));

export async function warmTongaPassage() {
  try {
    await Promise.all([
      loadTongaPassage(),
      import("./passageSurface").then(({ preparePassage }) => preparePassage()),
    ]);
  } catch {
    // Opening the story retries both resources if a speculative request failed.
  }
}
