export type NoteType = "read" | "watch" | "learned" | "liked" | "thought";

export interface Note {
  slug: string;
  title: string;
  date: string;
  type: NoteType;
  /** The source. Always there for `read` and `watch`. */
  url?: string;
  /** Sanitized HTML. Can be empty when there is a `url`, except for `learned` and `thought`. */
  html: string;
}
