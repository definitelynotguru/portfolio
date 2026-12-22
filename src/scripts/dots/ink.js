/** Brightness of a figure's dots, from 0 to 1, as a fill colour. */
export const ink = (level) => {
  const v = Math.round(level * 255);
  return `rgb(${v} ${v} ${v})`;
};
