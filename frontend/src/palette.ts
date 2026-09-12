// Muted, scientific categorical palette. Families are colored by their index in
// the (bit-score-ordered) family list, so the pie chart and the family rows below
// it stay visually linked.
export const FAMILY_COLORS = [
  "#3b6ea5", // slate blue
  "#c26b51", // terracotta
  "#5a9367", // sage green
  "#8a6bab", // muted violet
  "#c9a227", // ochre
  "#4e8d9c", // teal
  "#a15c7f", // mauve
  "#7d8471", // olive gray
];

export function familyColor(index: number): string {
  return FAMILY_COLORS[index % FAMILY_COLORS.length];
}
