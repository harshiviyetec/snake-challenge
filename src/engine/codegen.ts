// Owner: Person A. AST → JavaScript source (resumable pc state machine). TODO(A)
// Loops compile to plain jumps and keep nothing on a runtime stack (a count loop's end value sits in a
// hidden variable), so `jump to` and `give back` can leave any loop with nothing to clean up.
// Snake relies on this: `jump to gameover` from inside count/forever, `give back` from inside count.

export {};
