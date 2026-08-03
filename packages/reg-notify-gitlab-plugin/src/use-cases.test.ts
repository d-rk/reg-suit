import assert from "assert";
import sinon from "sinon";
import { ComparisonResult } from "reg-suit-interface";
import { RegLogger } from "reg-suit-util";
import { GitLabFixtureClient } from "./testing/gitlab-fixture-client";
import {
  commentToMergeRequests,
  appendOrUpdateMergerequestsBody,
  DESC_BODY_START_MARK,
  DESC_BODY_END_MARK,
  addDiscussionToMergeRequests,
  COMMENT_MARK,
} from "./use-cases";
import { PutMergeRequestParams } from "./gitlab-api-client";

afterEach(() => {
  sinon.restore();
});

function createComparisonResult() {
  return {
    actualDir: "",
    diffDir: "",
    expectedDir: "",
    actualItems: [],
    deletedItems: [],
    diffItems: [],
    failedItems: [],
    expectedItems: [],
    newItems: [],
    passedItems: [],
  } as ComparisonResult;
}

function createFailedComparisonResult(counts: { failed?: number; new?: number; deleted?: number }) {
  const fill = (n: number) => new Array(n).fill({}) as any;
  return {
    ...createComparisonResult(),
    failedItems: fill(counts.failed ?? 0),
    newItems: fill(counts.new ?? 0),
    deletedItems: fill(counts.deleted ?? 0),
  } as ComparisonResult;
}

function markedDiscussion(overrides: { resolved?: boolean; resolvable?: boolean }) {
  return {
    id: "2301bd5907e55d703162ea8dd565ab51ca84781f",
    individual_note: false,
    notes: [
      {
        id: 86702361,
        body: COMMENT_MARK + "\nupdated",
        resolvable: overrides.resolvable ?? true,
        resolved: overrides.resolved ?? false,
      },
    ],
  };
}

test("nothing post when noEmit: true", async () => {
  const client = new GitLabFixtureClient("base-no-marked-comment");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const postMergeRequestNoteSpy = sinon.spy(client, "postMergeRequestNote");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await commentToMergeRequests({
    noEmit: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.equal(postMergeRequestNoteSpy.called, false);
  assert.equal(putMergeRequestNoteSpy.called, false);
});

test("add comment to MR when the MR does not have this notifiers comment", async () => {
  const client = new GitLabFixtureClient("base-no-marked-comment");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const getMergeRequestCommitsSpy = sinon.spy(client, "getMergeRequestCommits");
  const postMergeRequestNoteSpy = sinon.spy(client, "postMergeRequestNote");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await commentToMergeRequests({
    noEmit: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.deepStrictEqual(getMergeRequestCommitsSpy.firstCall.args[0], { project_id: 1234, merge_request_iid: 1 });
  assert.equal(postMergeRequestNoteSpy.called, true);
  assert.equal(putMergeRequestNoteSpy.called, false);
});

test("add comment to MR when the MR already has note this notifiers comment", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const getMergeRequestCommitsSpy = sinon.spy(client, "getMergeRequestCommits");
  const postMergeRequestNoteSpy = sinon.spy(client, "postMergeRequestNote");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await commentToMergeRequests({
    noEmit: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.deepStrictEqual(getMergeRequestCommitsSpy.firstCall.args[0], { project_id: 1234, merge_request_iid: 1 });
  assert.equal(postMergeRequestNoteSpy.called, false);
  assert.equal(putMergeRequestNoteSpy.called, true);
});

test("nothing discussion post when noEmit: true", async () => {
  const client = new GitLabFixtureClient("base-no-marked-comment");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const postMergeRequestDiscussionSpy = sinon.spy(client, "postMergeRequestDiscussion");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await addDiscussionToMergeRequests({
    noEmit: true,
    autoResolve: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.equal(postMergeRequestDiscussionSpy.called, false);
  assert.equal(putMergeRequestNoteSpy.called, false);
});

test("add discussion comment to MR when the MR does not have this notifiers comment", async () => {
  const client = new GitLabFixtureClient("base-no-marked-comment");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const getMergeRequestCommitsSpy = sinon.spy(client, "getMergeRequestCommits");
  const postMergeRequestDiscussionSpy = sinon.spy(client, "postMergeRequestDiscussion");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.deepStrictEqual(getMergeRequestCommitsSpy.firstCall.args[0], { project_id: 1234, merge_request_iid: 1 });
  assert.equal(postMergeRequestDiscussionSpy.called, true);
  assert.equal(putMergeRequestNoteSpy.called, false);
});

test("update discussion to MR when the MR already has note this notifiers comment", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const getMergeRequestCommitsSpy = sinon.spy(client, "getMergeRequestCommits");
  const postMergeRequestDiscussionSpy = sinon.spy(client, "postMergeRequestDiscussion");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.deepStrictEqual(getMergeRequestCommitsSpy.firstCall.args[0], { project_id: 1234, merge_request_iid: 1 });
  assert.equal(postMergeRequestDiscussionSpy.called, false);
  assert.equal(putMergeRequestNoteSpy.called, true);
});

test("modify description of MR", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const getMergeRequestsSpy = sinon.spy(client, "getMergeRequests");
  const putMergeRequestSpy = sinon.spy(client, "putMergeRequest");
  await appendOrUpdateMergerequestsBody({
    noEmit: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(getMergeRequestsSpy.called, true);
  assert.equal(putMergeRequestSpy.called, true);
  const { description } = putMergeRequestSpy.firstCall.args[0] as PutMergeRequestParams;
  if (!description) {
    throw new assert.AssertionError();
  }
  assert.equal(description.indexOf(DESC_BODY_START_MARK) !== -1, true);
  assert.equal(description.indexOf(DESC_BODY_END_MARK) !== -1, true);
});

test("resolves the discussion when there is no visual difference and it was unresolved", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(putMergeRequestNoteSpy.called, true);
  assert.equal(resolveSpy.called, true);
  assert.deepStrictEqual(resolveSpy.firstCall.args[0], {
    project_id: 1234,
    merge_request_iid: 1,
    discussion_id: "2301bd5907e55d703162ea8dd565ab51ca84781f",
    resolved: true,
  });
});

test("resolves a freshly created discussion when there is no visual difference", async () => {
  const client = new GitLabFixtureClient("base-no-marked-comment");
  const logger = new RegLogger();
  const postSpy = sinon.spy(client, "postMergeRequestDiscussion");
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(postSpy.called, true);
  assert.equal(resolveSpy.called, true);
  assert.equal(resolveSpy.firstCall.args[0].resolved, true);
});

test("un-resolves a resolved discussion when differences appear", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  sinon.stub(client, "getMergeRequestDiscussions").resolves([markedDiscussion({ resolved: true })]);
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createFailedComparisonResult({ failed: 2 }),
    },
  });
  assert.equal(resolveSpy.called, true);
  assert.equal(resolveSpy.firstCall.args[0].resolved, false);
});

test("does nothing when the discussion is already in the desired state", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  sinon.stub(client, "getMergeRequestDiscussions").resolves([markedDiscussion({ resolved: true })]);
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(resolveSpy.called, false);
});

test("leaves an unresolved discussion alone when differences exist", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createFailedComparisonResult({ failed: 2 }),
    },
  });
  assert.equal(resolveSpy.called, false);
});

test("does not resolve when there are only new items", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createFailedComparisonResult({ new: 1 }),
    },
  });
  assert.equal(resolveSpy.called, false);
});

test("does not resolve when there are only deleted items", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createFailedComparisonResult({ deleted: 1 }),
    },
  });
  assert.equal(resolveSpy.called, false);
});

test("skips resolving and warns when the discussion is not resolvable", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const warnSpy = sinon.spy(logger, "warn");
  sinon.stub(client, "getMergeRequestDiscussions").resolves([markedDiscussion({ resolvable: false })]);
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(resolveSpy.called, false);
  assert.equal(warnSpy.called, true);
  assert.equal(String(warnSpy.firstCall.args[0]).includes("not resolvable"), true);
});

test("does not resolve when autoResolve is false", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: false,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(resolveSpy.called, false);
});

test("does not resolve when noEmit is true", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  const putMergeRequestNoteSpy = sinon.spy(client, "putMergeRequestNote");
  await addDiscussionToMergeRequests({
    noEmit: true,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(resolveSpy.called, false);
  assert.equal(putMergeRequestNoteSpy.called, false);
});

test("finds its own thread among unrelated discussions and never touches them", async () => {
  const client = new GitLabFixtureClient("base-fulfilled");
  const logger = new RegLogger();
  sinon.stub(client, "getMergeRequestDiscussions").resolves([
    {
      id: "unrelated-review-thread",
      individual_note: false,
      notes: [{ id: 1, body: "please rename this variable", resolvable: true, resolved: false }],
    },
    markedDiscussion({ resolved: false }),
  ]);
  const resolveSpy = sinon.spy(client, "resolveMergeRequestDiscussion");
  await addDiscussionToMergeRequests({
    noEmit: false,
    autoResolve: true,
    client,
    logger,
    projectId: "1234",
    notifyParams: {
      actualKey: "cbab9a085be8cbcbdbd498d5226479ee5a44c34b",
      expectedKey: "EXPECTED",
      comparisonResult: createComparisonResult(),
    },
  });
  assert.equal(resolveSpy.callCount, 1);
  assert.equal(resolveSpy.firstCall.args[0].discussion_id, "2301bd5907e55d703162ea8dd565ab51ca84781f");
});
