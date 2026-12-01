// Owner: Person A. Runs compiled code in slices per animation frame; WAIT ends a slice. TODO(A)
// Agreed with Person B and Person C (BASIC Language Contract §6, §8):
// - Errors only go out through onError, once; the engine never prints them (the page does).
// - After `await host.input()` returns, check the stop flag first: Stop during `ask` makes the page
//   answer "", and the program must end quietly without storing it.
// - Keys from host.inkey() are lower-cased, and " " becomes "space".

export {};
