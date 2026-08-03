import assert from "assert";
import { createCommentBody, hasNoVisualDifference } from "./create-comment";

test("hasNoVisualDifference is true only when failed, new and deleted are all zero", () => {
  assert.equal(hasNoVisualDifference({ failedItemsCount: 0, newItemsCount: 0, deletedItemsCount: 0 }), true);
  assert.equal(hasNoVisualDifference({ failedItemsCount: 1, newItemsCount: 0, deletedItemsCount: 0 }), false);
  assert.equal(hasNoVisualDifference({ failedItemsCount: 0, newItemsCount: 1, deletedItemsCount: 0 }), false);
  assert.equal(hasNoVisualDifference({ failedItemsCount: 0, newItemsCount: 0, deletedItemsCount: 1 }), false);
});

test("createCommentBody still reports no visual difference for a clean result", () => {
  const body = createCommentBody({
    failedItemsCount: 0,
    newItemsCount: 0,
    deletedItemsCount: 0,
    passedItemsCount: 234,
    reportUrl: "http://example.com/report",
  });
  assert.equal(body.includes("there is no visual difference"), true);
  assert.equal(body.includes("reg-suit detected visual differences"), false);
});

test("createCommentBody still reports differences when items failed", () => {
  const body = createCommentBody({
    failedItemsCount: 2,
    newItemsCount: 0,
    deletedItemsCount: 0,
    passedItemsCount: 234,
    reportUrl: "http://example.com/report",
    shortDescription: true,
  });
  assert.equal(body.includes("reg-suit detected visual differences"), true);
  assert.equal(body.includes("there is no visual difference"), false);
});
