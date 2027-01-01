declare module 'virtual:reader-texts' {
  /** Only the texts the reader can say, by language. */
  const all: Record<string, Record<string, string>>;
  export default all;
}
