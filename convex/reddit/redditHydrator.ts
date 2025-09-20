/**
 * Reddit API Hydration Module
 * Handles Reddit API calls to fetch thread and comment data
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";

export interface RedditThreadData {
  threadId: string;
  url: string;
  title: string;
  selftext: string;
  selftextHtml: string;
  subreddit: string;
  subredditPrefixed: string;
  subredditSubscribers: number;
  author: string;
  authorFullname: string;
  score: number;
  upvoteRatio: number;
  numComments: number;
  created: number;
  isOver18: boolean;
  isLocked: boolean;
  isArchived: boolean;
  isRemoved: boolean;
  error?: string;
}

export interface RedditCommentData {
  redditId: string;
  parentId: string | null;
  linkId: string;
  body: string;
  bodyHtml: string;
  author: string;
  authorFullname: string;
  score: number;
  ups: number;
  downs: number;
  controversiality: number;
  depth: number;
  isSubmitter: boolean;
  isEdited: boolean;
  created: number;
}

export interface HydratedRedditThread {
  thread: RedditThreadData;
  comments: RedditCommentData[];
  totalComments: number;
  error?: string;
}

/**
 * Hydrate multiple Reddit threads with their comments
 */
export const hydrateRedditThreads = internalAction({
  args: {
    threadIds: v.array(v.string()),
    testMode: v.optional(v.boolean()),
  },
  handler: async (ctx, { threadIds, testMode = false }): Promise<HydratedRedditThread[]> => {
    const results: HydratedRedditThread[] = [];

    // Process threads in batches to respect Reddit API rate limits
    const batchSize = 5; // Conservative batch size for Reddit API

    for (let i = 0; i < threadIds.length; i += batchSize) {
      const batch = threadIds.slice(i, i + batchSize);

      // Process batch in parallel
      const batchPromises = batch.map(threadId =>
        hydrateSingleThread(threadId, testMode)
      );

      const batchResults = await Promise.allSettled(batchPromises);

      // Process batch results
      batchResults.forEach((result, index) => {
        const threadId = batch[index];
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({
            thread: createErrorThread(threadId, result.reason?.message || 'Unknown error'),
            comments: [],
            totalComments: 0,
            error: result.reason?.message || 'Unknown error during Reddit hydration'
          });
        }
      });

      // Add delay between batches to respect Reddit API rate limits (1 req/sec)
      if (i + batchSize < threadIds.length) {
        await new Promise(resolve => setTimeout(resolve, 1200));
      }
    }

    return results;
  },
});

/**
 * Hydrate a single Reddit thread with comments
 */
async function hydrateSingleThread(threadId: string, testMode: boolean): Promise<HydratedRedditThread> {
  if (testMode) {
    return generateTestThreadData(threadId);
  }

  try {
    const token = await getRedditAccessToken();
    const threadData = await fetchRedditThread(threadId, token);

    return threadData;
  } catch (error) {
    return {
      thread: createErrorThread(threadId, error instanceof Error ? error.message : 'Unknown error'),
      comments: [],
      totalComments: 0,
      error: error instanceof Error ? error.message : 'Unknown Reddit API error'
    };
  }
}

/**
 * Get Reddit API access token using client credentials
 */
async function getRedditAccessToken(): Promise<string> {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  if (!clientId || !clientSecret) {
    throw new Error('Reddit API credentials not configured');
  }

  const credentials = btoa(`${clientId}:${clientSecret}`);

  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'User-Agent': userAgent,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Reddit token request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.access_token) {
    throw new Error('No access token received from Reddit API');
  }

  return data.access_token;
}

/**
 * Fetch Reddit thread and comments using API
 */
async function fetchRedditThread(threadId: string, token: string): Promise<HydratedRedditThread> {
  const userAgent = process.env.REDDIT_USER_AGENT || 'TrackingsAI/1.0';

  const response = await fetch(`https://oauth.reddit.com/comments/${threadId}.json`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': userAgent,
    },
  });

  if (!response.ok) {
    throw new Error(`Reddit API request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length < 2) {
    throw new Error('Invalid Reddit API response structure');
  }

  // Parse thread data (first element)
  const threadListing = data[0];
  const threadPost = threadListing?.data?.children?.[0]?.data;

  if (!threadPost) {
    throw new Error('No thread data found in Reddit response');
  }

  const thread: RedditThreadData = {
    threadId: threadPost.id,
    url: `https://reddit.com${threadPost.permalink}`,
    title: threadPost.title || '',
    selftext: threadPost.selftext || '',
    selftextHtml: threadPost.selftext_html || '',
    subreddit: threadPost.subreddit || '',
    subredditPrefixed: threadPost.subreddit_name_prefixed || '',
    subredditSubscribers: threadPost.subreddit_subscribers || 0,
    author: threadPost.author || '',
    authorFullname: threadPost.author_fullname || '',
    score: threadPost.score || 0,
    upvoteRatio: threadPost.upvote_ratio || 0,
    numComments: threadPost.num_comments || 0,
    created: (threadPost.created_utc || 0) * 1000, // Convert to milliseconds
    isOver18: threadPost.over_18 || false,
    isLocked: threadPost.locked || false,
    isArchived: threadPost.archived || false,
    isRemoved: threadPost.removed || false,
  };

  // Parse comments (second element)
  const commentsListing = data[1];
  const commentChildren = commentsListing?.data?.children || [];

  const comments: RedditCommentData[] = [];

  // Process top 10 comments and their direct replies
  const topComments = commentChildren.slice(0, 10);

  topComments.forEach((commentItem: any) => {
    if (commentItem.kind === 't1' && commentItem.data) {
      const comment = parseComment(commentItem.data, 0);
      if (comment) {
        comments.push(comment);

        // Add direct replies (depth 1)
        const replies = commentItem.data.replies?.data?.children || [];
        replies.forEach((replyItem: any) => {
          if (replyItem.kind === 't1' && replyItem.data) {
            const reply = parseComment(replyItem.data, 1);
            if (reply) {
              comments.push(reply);
            }
          }
        });
      }
    }
  });

  return {
    thread,
    comments,
    totalComments: thread.numComments,
  };
}

/**
 * Parse a Reddit comment object
 */
function parseComment(commentData: any, depth: number): RedditCommentData | null {
  if (!commentData || commentData.body === '[deleted]' || commentData.body === '[removed]') {
    return null;
  }

  return {
    redditId: commentData.id,
    parentId: commentData.parent_id || null,
    linkId: commentData.link_id || '',
    body: commentData.body || '',
    bodyHtml: commentData.body_html || '',
    author: commentData.author || '',
    authorFullname: commentData.author_fullname || '',
    score: commentData.score || 0,
    ups: commentData.ups || 0,
    downs: commentData.downs || 0,
    controversiality: commentData.controversiality || 0,
    depth: depth,
    isSubmitter: commentData.is_submitter || false,
    isEdited: !!commentData.edited,
    created: (commentData.created_utc || 0) * 1000, // Convert to milliseconds
  };
}

/**
 * Create error thread object
 */
function createErrorThread(threadId: string, errorMessage: string): RedditThreadData {
  return {
    threadId,
    url: '',
    title: '',
    selftext: '',
    selftextHtml: '',
    subreddit: '',
    subredditPrefixed: '',
    subredditSubscribers: 0,
    author: '',
    authorFullname: '',
    score: 0,
    upvoteRatio: 0,
    numComments: 0,
    created: 0,
    isOver18: false,
    isLocked: false,
    isArchived: false,
    isRemoved: false,
    error: errorMessage,
  };
}

/**
 * Generate test thread data for testing
 */
function generateTestThreadData(threadId: string): HydratedRedditThread {
  return {
    thread: {
      threadId,
      url: `https://reddit.com/r/test/comments/${threadId}/test_thread/`,
      title: `Test thread for ${threadId}`,
      selftext: 'This is a test thread body for development purposes.',
      selftextHtml: '<p>This is a test thread body for development purposes.</p>',
      subreddit: 'test',
      subredditPrefixed: 'r/test',
      subredditSubscribers: 50000,
      author: 'testuser',
      authorFullname: 't2_testuser',
      score: 25,
      upvoteRatio: 0.85,
      numComments: 15,
      created: Date.now() - 86400000, // 1 day ago
      isOver18: false,
      isLocked: false,
      isArchived: false,
      isRemoved: false,
    },
    comments: [
      {
        redditId: 'comment1',
        parentId: null,
        linkId: `t3_${threadId}`,
        body: 'This is a test comment for development.',
        bodyHtml: '<p>This is a test comment for development.</p>',
        author: 'commenter1',
        authorFullname: 't2_commenter1',
        score: 10,
        ups: 12,
        downs: 2,
        controversiality: 0,
        depth: 0,
        isSubmitter: false,
        isEdited: false,
        created: Date.now() - 43200000, // 12 hours ago
      },
      {
        redditId: 'reply1',
        parentId: 'comment1',
        linkId: `t3_${threadId}`,
        body: 'This is a test reply to the comment.',
        bodyHtml: '<p>This is a test reply to the comment.</p>',
        author: 'replyer1',
        authorFullname: 't2_replyer1',
        score: 5,
        ups: 7,
        downs: 2,
        controversiality: 0,
        depth: 1,
        isSubmitter: false,
        isEdited: false,
        created: Date.now() - 21600000, // 6 hours ago
      }
    ],
    totalComments: 15,
  };
}