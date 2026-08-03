import { DiscussionResource, GitLabApiClient, MergeRequestResource } from "./gitlab-api-client";
import { NotifyParams, PluginLogger } from "reg-suit-interface";
import { createCommentBody, hasNoVisualDifference } from "./create-comment";

export type Context = {
  noEmit: boolean;
  client: GitLabApiClient;
  logger: PluginLogger;
  notifyParams: NotifyParams;
  projectId: string;
  shortDescription?: boolean;
};

export type DiscussionContext = Context & {
  autoResolve: boolean;
};

export const COMMENT_MARK = "<!-- reg-notify-gitlab-plugin posted -->";
export const DESC_BODY_START_MARK = COMMENT_MARK;
export const DESC_BODY_END_MARK = "<!-- reg-notify-gitlab-plugin posted end -->";

function createNoteBody(params: NotifyParams, shortDescription?: boolean) {
  return (
    COMMENT_MARK +
    "\n" +
    createCommentBody({
      failedItemsCount: params.comparisonResult.failedItems.length,
      newItemsCount: params.comparisonResult.newItems.length,
      deletedItemsCount: params.comparisonResult.deletedItems.length,
      passedItemsCount: params.comparisonResult.passedItems.length,
      reportUrl: params.reportUrl,
      shortDescription,
    })
  );
}

function modifyDescription(description: string, params: NotifyParams, shortDescription?: boolean) {
  if (description.indexOf(DESC_BODY_START_MARK) === -1) {
    return (
      description +
      "\n" +
      DESC_BODY_START_MARK +
      "\n" +
      createCommentBody({
        failedItemsCount: params.comparisonResult.failedItems.length,
        newItemsCount: params.comparisonResult.newItems.length,
        deletedItemsCount: params.comparisonResult.deletedItems.length,
        passedItemsCount: params.comparisonResult.passedItems.length,
        reportUrl: params.reportUrl,
        shortDescription,
      }) +
      "\n" +
      DESC_BODY_END_MARK
    );
  }
  const [pre, tmp] = description.split(DESC_BODY_START_MARK);
  const post = tmp.split(DESC_BODY_END_MARK)![1];
  return (
    pre +
    "\n" +
    DESC_BODY_START_MARK +
    "\n" +
    createCommentBody({
      failedItemsCount: params.comparisonResult.failedItems.length,
      newItemsCount: params.comparisonResult.newItems.length,
      deletedItemsCount: params.comparisonResult.deletedItems.length,
      passedItemsCount: params.comparisonResult.passedItems.length,
      reportUrl: params.reportUrl,
      shortDescription,
    }) +
    "\n" +
    DESC_BODY_END_MARK +
    "\n" +
    post
  );
}

export async function commentToMergeRequests({
  noEmit,
  logger,
  client,
  notifyParams,
  projectId,
  shortDescription,
}: Context) {
  try {
    const mrList = await client.getMergeRequests({ project_id: +projectId });
    if (!mrList.length) {
      logger.warn(
        "There's no opened merge requests. Retry open some merge request including the commit " +
          logger.colors.green(notifyParams.actualKey),
      );
      return;
    }
    const commitsList = await Promise.all(
      mrList.map(async mr => {
        const commits = await client.getMergeRequestCommits({ project_id: +projectId, merge_request_iid: mr.iid });
        return { mr, commits };
      }),
    );

    const targetMrs = commitsList.filter(({ commits }) => commits.some(c => c.id === notifyParams.actualKey));
    if (!targetMrs.length) {
      logger.warn(
        "There's no opened merge requests including the commit " + logger.colors.green(notifyParams.actualKey) + " ...",
      );
      return;
    }

    await Promise.all(
      targetMrs.map(async ({ mr }) => {
        const notes = await client.getMergeRequestNotes({ project_id: +projectId, merge_request_iid: mr.iid });
        const commentedNote = notes.find(note => note.body.startsWith(COMMENT_MARK));
        const spinner = logger.getSpinner("commenting merge request" + logger.colors.magenta(mr.web_url));
        spinner.start();
        try {
          if (!commentedNote) {
            if (!noEmit) {
              await client.postMergeRequestNote({
                project_id: +projectId,
                merge_request_iid: mr.iid,
                body: createNoteBody(notifyParams, shortDescription),
              });
            }
          } else {
            if (!noEmit) {
              await client.putMergeRequestNote({
                project_id: +projectId,
                merge_request_iid: mr.iid,
                note_id: commentedNote.id,
                body: createNoteBody(notifyParams, shortDescription),
              });
            }
          }
          spinner.stop();
        } catch (err) {
          spinner.stop();
          throw err;
        }
      }),
    );
  } catch (error) {
    throw error;
  }
}

function noVisualDifference(params: NotifyParams): boolean {
  return hasNoVisualDifference({
    failedItemsCount: params.comparisonResult.failedItems.length,
    newItemsCount: params.comparisonResult.newItems.length,
    deletedItemsCount: params.comparisonResult.deletedItems.length,
  });
}

async function syncDiscussionResolveState({
  noEmit,
  logger,
  client,
  notifyParams,
  projectId,
  autoResolve,
  mr,
  discussion,
}: {
  noEmit: boolean;
  logger: PluginLogger;
  client: GitLabApiClient;
  notifyParams: NotifyParams;
  projectId: string;
  autoResolve: boolean;
  mr: MergeRequestResource;
  discussion: DiscussionResource | undefined;
}) {
  if (!autoResolve) {
    logger.verbose("Auto-resolve disabled");
    return;
  }
  if (noEmit) {
    logger.info("Skipped resolving discussion (noEmit)");
    return;
  }
  if (!discussion) return;

  const firstNote = discussion.notes[0];
  if (firstNote && firstNote.resolvable === false) {
    logger.warn(
      "Discussion is not resolvable — skipping auto-resolve for " + logger.colors.magenta(mr.web_url),
    );
    return;
  }

  const desired = noVisualDifference(notifyParams);
  const current = firstNote ? firstNote.resolved === true : false;
  if (current === desired) {
    logger.verbose(`Discussion already ${current ? "resolved" : "unresolved"} — nothing to do`);
    return;
  }

  await client.resolveMergeRequestDiscussion({
    project_id: +projectId,
    merge_request_iid: mr.iid,
    discussion_id: discussion.id,
    resolved: desired,
  });

  if (desired) {
    logger.info("No visual difference — resolved discussion on " + logger.colors.magenta(mr.web_url));
  } else {
    logger.info(
      "Visual differences detected — reopened discussion on " + logger.colors.magenta(mr.web_url),
    );
  }
}

export async function addDiscussionToMergeRequests({
  noEmit,
  logger,
  client,
  notifyParams,
  projectId,
  shortDescription,
  autoResolve,
}: DiscussionContext) {
  try {
    const mrList = await client.getMergeRequests({ project_id: +projectId });
    if (!mrList.length) {
      logger.warn(
        "There's no opened merge requests. Retry open some merge request including the commit " +
          logger.colors.green(notifyParams.actualKey),
      );
      return;
    }
    const commitsList = await Promise.all(
      mrList.map(async mr => {
        const commits = await client.getMergeRequestCommits({ project_id: +projectId, merge_request_iid: mr.iid });
        return { mr, commits };
      }),
    );

    const targetMrs = commitsList.filter(({ commits }) => commits.some(c => c.id === notifyParams.actualKey));
    if (!targetMrs.length) {
      logger.warn(
        "There's no opened merge requests including the commit " + logger.colors.green(notifyParams.actualKey) + " ...",
      );
      return;
    }

    await Promise.all(
      targetMrs.map(async ({ mr }) => {
        const discussions = await client.getMergeRequestDiscussions({
          project_id: +projectId,
          merge_request_iid: mr.iid,
        });
        const commentedDiscussion = discussions.find(d => {
          const firstNote = d.notes[0];
          return firstNote ? firstNote.body.startsWith(COMMENT_MARK) : false;
        });

        let discussion = commentedDiscussion;
        const spinner = logger.getSpinner("commenting merge request" + logger.colors.magenta(mr.web_url));
        spinner.start();
        try {
          if (!commentedDiscussion) {
            if (!noEmit) {
              discussion = await client.postMergeRequestDiscussion({
                project_id: +projectId,
                merge_request_iid: mr.iid,
                body: createNoteBody(notifyParams, shortDescription),
              });
            }
          } else {
            if (!noEmit) {
              await client.putMergeRequestNote({
                project_id: +projectId,
                merge_request_iid: mr.iid,
                note_id: commentedDiscussion.notes[0].id,
                body: createNoteBody(notifyParams, shortDescription),
              });
            }
          }
        } finally {
          spinner.stop();
        }

        if (!noEmit) {
          logger.info(
            (commentedDiscussion ? "Updated discussion on " : "Posted discussion to ") +
              logger.colors.magenta(mr.web_url),
          );
        }

        await syncDiscussionResolveState({
          noEmit,
          logger,
          client,
          notifyParams,
          projectId,
          autoResolve,
          mr,
          discussion,
        });
      }),
    );
  } catch (error) {
    throw error;
  }
}

export async function appendOrUpdateMergerequestsBody({
  noEmit,
  logger,
  client,
  notifyParams,
  projectId,
  shortDescription,
}: Context) {
  try {
    const mrList = await client.getMergeRequests({ project_id: +projectId });
    if (!mrList.length) {
      logger.warn(
        "There's no opened merge requests. Retry open some merge request including the commit " +
          logger.colors.green(notifyParams.actualKey),
      );
      return;
    }
    const commitsList = await Promise.all(
      mrList.map(async mr => {
        const commits = await client.getMergeRequestCommits({ project_id: +projectId, merge_request_iid: mr.iid });
        return { mr, commits };
      }),
    );

    const targetMrs = commitsList.filter(({ commits }) => commits.some(c => c.id === notifyParams.actualKey));
    if (!targetMrs.length) {
      logger.warn(
        "There's no opened merge requests including the commit " + logger.colors.green(notifyParams.actualKey) + " ...",
      );
      return;
    }

    await Promise.all(
      targetMrs.map(async ({ mr }) => {
        const newDescription = modifyDescription(mr.description, notifyParams, shortDescription);
        const spinner = logger.getSpinner("commenting merge request" + logger.colors.magenta(mr.web_url));
        spinner.start();
        try {
          if (!noEmit) {
            await client.putMergeRequest({
              project_id: +projectId,
              iid: mr.iid,
              description: newDescription,
            });
          }
          spinner.stop();
        } catch (err) {
          spinner.stop();
          throw err;
        }
      }),
    );
  } catch (error) {
    throw error;
  }
}
