import assert from "assert";
import sinon from "sinon";
import { DefaultGitLabApiClient, DiscussionResource } from "./gitlab-api-client";

function discussion(id: string): DiscussionResource {
  return {
    id,
    individual_note: false,
    notes: [{ id: 1, body: "a comment", resolvable: true, resolved: false }],
  };
}

function jsonResponse(body: unknown, nextPage: string) {
  return {
    status: 200,
    headers: new Headers({ "x-next-page": nextPage }),
    json: async () => body,
  } as unknown as Response;
}

afterEach(() => {
  sinon.restore();
});

test("getMergeRequestDiscussions follows x-next-page until it is empty", async () => {
  const fetchStub = sinon.stub(globalThis, "fetch");
  fetchStub.onCall(0).resolves(jsonResponse([discussion("aaa")], "2"));
  fetchStub.onCall(1).resolves(jsonResponse([discussion("bbb")], ""));

  const client = new DefaultGitLabApiClient("https://gitlab.example.com", "TOKEN");
  const result = await client.getMergeRequestDiscussions({ project_id: 1234, merge_request_iid: 1 });

  assert.equal(fetchStub.callCount, 2);
  assert.deepStrictEqual(
    result.map(d => d.id),
    ["aaa", "bbb"],
  );
  assert.equal(String(fetchStub.firstCall.args[0]).includes("per_page=100"), true);
  assert.equal(String(fetchStub.firstCall.args[0]).includes("page=1"), true);
  assert.equal(String(fetchStub.secondCall.args[0]).includes("page=2"), true);
});

test("getMergeRequestDiscussions stops when the header is absent", async () => {
  const fetchStub = sinon.stub(globalThis, "fetch");
  fetchStub.onCall(0).resolves({
    status: 200,
    headers: new Headers({}),
    json: async () => [discussion("only")],
  } as unknown as Response);

  const client = new DefaultGitLabApiClient("https://gitlab.example.com", "TOKEN");
  const result = await client.getMergeRequestDiscussions({ project_id: 1234, merge_request_iid: 1 });

  assert.equal(fetchStub.callCount, 1);
  assert.equal(result.length, 1);
});

test("getMergeRequestDiscussions throws on an error status", async () => {
  const fetchStub = sinon.stub(globalThis, "fetch");
  fetchStub.resolves({ status: 403, headers: new Headers({}), json: async () => ({}) } as unknown as Response);

  const client = new DefaultGitLabApiClient("https://gitlab.example.com", "TOKEN");
  await assert.rejects(
    () => client.getMergeRequestDiscussions({ project_id: 1234, merge_request_iid: 1 }),
    /HTTP 403/,
  );
});

test("resolveMergeRequestDiscussion PUTs the resolved flag to the discussion endpoint", async () => {
  const fetchStub = sinon.stub(globalThis, "fetch");
  fetchStub.resolves(jsonResponse(discussion("aaa"), ""));

  const client = new DefaultGitLabApiClient("https://gitlab.example.com", "TOKEN");
  await client.resolveMergeRequestDiscussion({
    project_id: 1234,
    merge_request_iid: 7,
    discussion_id: "2301bd5907e55d703162ea8dd565ab51ca84781f",
    resolved: true,
  });

  const [url, init] = fetchStub.firstCall.args as [string, RequestInit];
  assert.equal(
    url,
    "https://gitlab.example.com/api/v4/projects/1234/merge_requests/7/discussions/2301bd5907e55d703162ea8dd565ab51ca84781f",
  );
  assert.equal(init.method, "PUT");
  assert.deepStrictEqual(JSON.parse(init.body as string), { resolved: true });
});

test("resolveMergeRequestDiscussion throws on an error status", async () => {
  const fetchStub = sinon.stub(globalThis, "fetch");
  fetchStub.resolves({ status: 403, headers: new Headers({}), json: async () => ({}) } as unknown as Response);

  const client = new DefaultGitLabApiClient("https://gitlab.example.com", "TOKEN");
  await assert.rejects(
    () =>
      client.resolveMergeRequestDiscussion({
        project_id: 1234,
        merge_request_iid: 7,
        discussion_id: "abc",
        resolved: false,
      }),
    /HTTP 403/,
  );
});
