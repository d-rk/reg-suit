export type ProjectIdType = number;
export type MergeResuestIidType = number;
export type NoteIdType = number;
// NOTE: GitLab discussion ids are SHA1 strings, not numbers. This was previously declared as
// `number`, which was harmless while the id went unused, but auto-resolve interpolates it into
// the resolve URL.
export type DiscussionIdType = string;

export type MergeRequestResource = {
  iid: MergeResuestIidType;
  description: string;
  web_url: string;
};

export type CommitResource = {
  id: string; // SHA1 string
};

export type NoteResouce = {
  id: NoteIdType;
  body: string;
  resolvable?: boolean;
  resolved?: boolean;
};

export type DiscussionResource = {
  id: DiscussionIdType;
  individual_note: boolean;
  notes: NoteResouce[];
};

export type GetMergeRequestsParams = {
  project_id: ProjectIdType;
};

export type PutMergeRequestParams = {
  project_id: ProjectIdType;
  iid: MergeResuestIidType;
  description?: string;
};

export type GetMergeRequestCommitsParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
};

export type GetMergeRequestNotesParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
};

export type PostMergeRequestNoteParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
  body: string;
};

export type PutMergeRequestNoteParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
  note_id: NoteIdType;
  body: string;
};

export type PostMergeRequestDiscussionParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
  body: string;
};

export type GetMergeRequestDiscussionsParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
};

export type ResolveMergeRequestDiscussionParams = {
  project_id: ProjectIdType;
  merge_request_iid: MergeResuestIidType;
  discussion_id: DiscussionIdType;
  resolved: boolean;
};

export interface GitLabApiClient {
  getMergeRequests(params: GetMergeRequestsParams): Promise<MergeRequestResource[]>;
  putMergeRequest(params: PutMergeRequestParams): Promise<MergeRequestResource>;
  getMergeRequestCommits(params: GetMergeRequestCommitsParams): Promise<CommitResource[]>;
  getMergeRequestNotes(params: GetMergeRequestNotesParams): Promise<NoteResouce[]>;
  postMergeRequestNote(params: PostMergeRequestNoteParams): Promise<NoteResouce>;
  putMergeRequestNote(params: PutMergeRequestNoteParams): Promise<NoteResouce>;
  postMergeRequestDiscussion(params: PostMergeRequestDiscussionParams): Promise<DiscussionResource>;
  getMergeRequestDiscussions(params: GetMergeRequestDiscussionsParams): Promise<DiscussionResource[]>;
  resolveMergeRequestDiscussion(params: ResolveMergeRequestDiscussionParams): Promise<DiscussionResource>;
}

export class DefaultGitLabApiClient implements GitLabApiClient {
  constructor(private _urlPrefix: string, private _token: string) {}

  async getMergeRequests(params: GetMergeRequestsParams): Promise<MergeRequestResource[]> {
    const res = await fetch(`${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests?state=opened`, {
      headers: {
        "Private-Token": this._token,
      },
    });
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<MergeRequestResource[]>;
  }

  async putMergeRequest(params: PutMergeRequestParams): Promise<MergeRequestResource> {
    const res = await fetch(`${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.iid}`, {
      method: "PUT",
      headers: {
        "Private-Token": this._token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<MergeRequestResource>;
  }

  async getMergeRequestCommits(params: GetMergeRequestCommitsParams): Promise<CommitResource[]> {
    const res = await fetch(
      `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/commits`,
      {
        headers: {
          "Private-Token": this._token,
        },
      },
    );
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }
    return res.json() as any as Promise<CommitResource[]>;
  }

  async getMergeRequestNotes(params: GetMergeRequestNotesParams): Promise<NoteResouce[]> {
    const res = await fetch(
      `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/notes`,
      {
        headers: {
          "Private-Token": this._token,
        },
      },
    );
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<NoteResouce[]>;
  }

  async postMergeRequestNote(params: PostMergeRequestNoteParams): Promise<NoteResouce> {
    const res = await fetch(
      `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/notes`,
      {
        method: "POST",
        headers: {
          "Private-Token": this._token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body: params.body,
        }),
      },
    );
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<NoteResouce>;
  }

  async putMergeRequestNote(params: PutMergeRequestNoteParams): Promise<NoteResouce> {
    const res = await fetch(
      `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/notes/${params.note_id}`,
      {
        method: "PUT",
        headers: {
          "Private-Token": this._token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body: params.body,
        }),
      },
    );
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<NoteResouce>;
  }

  async postMergeRequestDiscussion(params: PostMergeRequestDiscussionParams): Promise<DiscussionResource> {
    const res = await fetch(
      `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/discussions`,
      {
        method: "POST",
        headers: {
          "Private-Token": this._token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body: params.body,
        }),
      },
    );
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<DiscussionResource>;
  }

  async getMergeRequestDiscussions(params: GetMergeRequestDiscussionsParams): Promise<DiscussionResource[]> {
    const discussions: DiscussionResource[] = [];
    let page = "1";
    while (page !== "") {
      const res = await fetch(
        `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/discussions?per_page=100&page=${page}`,
        {
          headers: {
            "Private-Token": this._token,
          },
        },
      );
      if (400 <= res.status) {
        throw new Error(`HTTP ${res.status}: Failed to request.`);
      }
      discussions.push(...((await res.json()) as any as DiscussionResource[]));
      page = res.headers.get("x-next-page") ?? "";
    }
    return discussions;
  }

  async resolveMergeRequestDiscussion(
    params: ResolveMergeRequestDiscussionParams,
  ): Promise<DiscussionResource> {
    const res = await fetch(
      `${this._urlPrefix}/api/v4/projects/${params.project_id}/merge_requests/${params.merge_request_iid}/discussions/${params.discussion_id}`,
      {
        method: "PUT",
        headers: {
          "Private-Token": this._token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resolved: params.resolved,
        }),
      },
    );
    if (400 <= res.status) {
      throw new Error(`HTTP ${res.status}: Failed to request.`);
    }

    return res.json() as any as Promise<DiscussionResource>;
  }
}
