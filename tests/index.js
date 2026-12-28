// Entry point so `node --test tests/` works on Node >= 22, where the
// test runner treats a directory argument as a module path rather than
// searching it. Loading the suite registers all of its tests.
import("./logic.test.mjs");
