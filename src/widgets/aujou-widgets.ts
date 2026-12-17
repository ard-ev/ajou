// Web preview: there are no home-screen widgets in a browser.
export const WIDGETS: { updateSnapshot: (props: object) => void }[] = [];
export async function readWidgetMoods(): Promise<{ mood: number; at: number }[]> {
  return [];
}
export function onWidgetPress(_cb: () => void): () => void {
  return () => {};
}
