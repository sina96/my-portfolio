/**
 * Every type a note can have: the name in the note's frontmatter, then the label visitors see. The CMS offers the same
 * list. Don't rename one that is in use.
 */
export const NOTE_LABELS = {
  read: "Read",
  watch: "Watch",
  learned: "Learned",
  liked: "Liked",
  thought: "Thought",
  tool: "Tool",
  wish: "Wishlist",
} as const;

export type NoteType = keyof typeof NOTE_LABELS;
