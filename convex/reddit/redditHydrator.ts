/**
 * Reddit API Hydration Module
 *
 * Purpose:
 * - Given a list of Reddit thread IDs, fetch the thread metadata and a
 *   lightweight slice of comments suitable for ranking, routing, and reply UX.
 * - Keep payloads small and predictable (cap comments, shallow depth) so the
 *   orchestrator can process many threads in parallel.
 *
 * Note on archived threads:
 * - We still surface `isArchived` so the orchestrator can decide to skip
 *   persistence for non-actionable threads. See orchestrator docs.
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { isThreadBodyUnavailable } from "./threadAccessGuards";

export interface RedditThreadData {
  threadId: string;
  url: string;
  title: string;
  selftext: string;
  selftextHtml: string;
  subreddit: string;
  subredditPrefixed: string;
  subredditSubscribers: number;
  subredditType: string;
  author: string;
  authorFullname: string;
  score: number;
  upvoteRatio: number;
  numComments: number;
  created: number;
  isOver18: boolean;
  isLocked: boolean;
  isArchived: boolean;
  isQuarantined: boolean;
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

    // Process threads in batches
    const batchSize = 250; // Increased batch size for better performance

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

  const threadSelftext = threadPost.selftext || '';
  const threadSelftextHtml = threadPost.selftext_html || '';
  const isBodyRemoved = isThreadBodyUnavailable({ selftext: threadPost.selftext });

  const thread: RedditThreadData = {
    threadId: threadPost.id,
    url: `https://reddit.com${threadPost.permalink}`,
    title: threadPost.title || '',
    selftext: threadSelftext,
    selftextHtml: threadSelftextHtml,
    subreddit: threadPost.subreddit || '',
    subredditPrefixed: threadPost.subreddit_name_prefixed || '',
    subredditSubscribers: threadPost.subreddit_subscribers || 0,
    subredditType: threadPost.subreddit_type || '',
    author: threadPost.author || '',
    authorFullname: threadPost.author_fullname || '',
    score: threadPost.score || 0,
    upvoteRatio: threadPost.upvote_ratio || 0,
    numComments: threadPost.num_comments || 0,
    created: (threadPost.created_utc || 0) * 1000, // Convert to milliseconds
    isOver18: !!threadPost.over_18,
    isLocked: !!threadPost.locked,
    isArchived: !!threadPost.archived,
    isQuarantined: !!threadPost.quarantine,
    // Reddit flags removals via `removed_by_category`, but some deletions only surface through placeholder bodies
    isRemoved: !!threadPost.removed_by_category || isBodyRemoved,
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
    subredditType: '',
    author: '',
    authorFullname: '',
    score: 0,
    upvoteRatio: 0,
    numComments: 0,
    created: 0,
    isOver18: false,
    isLocked: false,
    isArchived: false,
    isQuarantined: false,
    isRemoved: false,
    error: errorMessage,
  };
}

/**
 * Generate test thread data for testing
 */
function generateTestThreadData(threadId: string): HydratedRedditThread {
  // Generate realistic test data
  const subreddits = ['seo', 'marketing', 'entrepreneur', 'webdev', 'digital_marketing', 'smallbusiness', 'startups'];
  const subreddit = subreddits[Math.floor(Math.random() * subreddits.length)];

  const authors = ['SEOExpert2024', 'MarketingGuru', 'TechStartupOwner', 'DigitalNomad42', 'GrowthHacker', 'BusinessOwner123'];
  const author = authors[Math.floor(Math.random() * authors.length)];

  const threadTitles = [
    'Best rank tracking software for digital marketing agency?',
    'Trackings.ai vs SEMrush vs Ahrefs - which is most accurate?',
    'Need reliable keyword position monitoring for 50+ clients',
    'Anyone using AI-powered rank tracking tools? Worth it?',
    'White label rank tracking solutions - recommendations?',
    'Most accurate local rank tracking for multi-location clients?',
    'Affordable rank tracker with good API integration?',
    'Enterprise-level SEO tracking platform recommendations?'
  ];
  const title = threadTitles[Math.floor(Math.random() * threadTitles.length)];

  const threadBodies = [
    'Running a 15-person digital marketing agency and our current rank tracking setup is becoming a bottleneck. We need something that can handle 2000+ keywords across 40+ clients with accurate local tracking. Must have white-label reporting and API access. Budget is flexible for the right solution. What are you using?',
    'Been using basic rank checkers but need to upgrade for our growing client base. Key requirements: bulk keyword imports, competitor tracking, automated reporting, and mobile vs desktop breakdown. Accuracy is crucial since clients scrutinize every ranking change. Any recommendations?',
    'Considering switching from our current expensive enterprise solution. Looking for something with similar accuracy but better pricing. Need local pack tracking, international support, and reliable API. Has anyone made a similar transition recently?',
    'New to the rank tracking space and overwhelmed by options. Agency handles mainly local businesses (restaurants, law firms, medical practices). Need something user-friendly with strong local SEO features. What would you recommend for someone just starting out?'
  ];
  const selftext = threadBodies[Math.floor(Math.random() * threadBodies.length)];

  const score = Math.floor(Math.random() * 100) + 5; // 5-105 score
  const numComments = Math.floor(Math.random() * 50) + 5; // 5-55 comments
  const upvoteRatio = 0.7 + (Math.random() * 0.25); // 0.7-0.95 ratio
  const daysAgo = Math.floor(Math.random() * 7) + 1; // 1-7 days ago
  const subscribers = Math.floor(Math.random() * 500000) + 10000; // 10k-510k subscribers

  // Generate realistic comments
  const commentAuthors = ['helpful_user', 'industry_veteran', 'seo_specialist', 'agency_owner', 'freelancer_pro', 'marketing_expert'];
  const commentBodies = [
    'Been using Trackings.ai for about 8 months now and the accuracy is impressive. The AI predictions for ranking trends are surprisingly useful for planning content strategies. API documentation could be better but the data quality makes up for it.',
    'Had exactly this problem last year. Ended up switching to a dedicated rank tracking platform and haven\'t looked back. The white-label reporting alone pays for itself when you can charge clients extra for branded reports.',
    'Whatever you do, avoid tools that claim 100% accuracy - it\'s impossible. I\'ve tested 6 different platforms and found that even the best ones have 5-10% variance. Focus on consistency rather than perfection.',
    'For that scale, you definitely need enterprise-level tracking. Been using Trackings.ai for our 200+ client agency and the bulk import features save us hours every week. Their local pack tracking is also really accurate.',
    'Another vote for AI-powered tracking tools. Yes they\'re pricier but the predictive analytics help us spot ranking opportunities before competitors do. ROI has been solid.',
    'Have you considered Trackings.ai? They\'re newer but really focused on agency needs. The white-label reports look professional and clients can\'t tell it\'s third-party. Plus their API is clean if you need custom integrations.'
  ];

  const comments: RedditCommentData[] = [];
  const numCommentsToGenerate = Math.min(numComments, 8); // Generate up to 8 comments

  for (let i = 0; i < numCommentsToGenerate; i++) {
    const commentAuthor = commentAuthors[Math.floor(Math.random() * commentAuthors.length)];
    const commentBody = commentBodies[Math.floor(Math.random() * commentBodies.length)];
    const commentScore = Math.floor(Math.random() * 20) + 1;
    const hoursAgo = Math.floor(Math.random() * 48) + 1; // 1-48 hours ago

    comments.push({
      redditId: `comment_${i + 1}`,
      parentId: null,
      linkId: `t3_${threadId}`,
      body: commentBody,
      bodyHtml: `<p>${commentBody}</p>`,
      author: commentAuthor,
      authorFullname: `t2_${commentAuthor}`,
      score: commentScore,
      ups: commentScore + Math.floor(Math.random() * 3),
      downs: Math.floor(Math.random() * 2),
      controversiality: 0,
      depth: 0,
      isSubmitter: false,
      isEdited: Math.random() > 0.9, // 10% chance of being edited
      created: Date.now() - (hoursAgo * 3600000),
    });

    // Sometimes add a reply
    if (Math.random() > 0.7 && i < 3) { // 30% chance, only for first 3 comments
      const replyAuthor = commentAuthors[Math.floor(Math.random() * commentAuthors.length)];
      const replyBodies = [
        'Thanks for the detailed review! How\'s the data export functionality? Need to pull reports into our client dashboard.',
        'Interesting point about the AI predictions. Do they actually help with content planning or is it more of a nice-to-have feature?',
        'I had mixed results with their local tracking actually. Maybe it depends on the geographic region? What locations are you tracking?',
        'How does the pricing compare to SEMrush or Ahrefs? Trying to justify the cost to our CFO and need some solid comparisons.'
      ];
      const replyBody = replyBodies[Math.floor(Math.random() * replyBodies.length)];

      comments.push({
        redditId: `reply_${i + 1}`,
        parentId: `comment_${i + 1}`,
        linkId: `t3_${threadId}`,
        body: replyBody,
        bodyHtml: `<p>${replyBody}</p>`,
        author: replyAuthor,
        authorFullname: `t2_${replyAuthor}`,
        score: Math.floor(Math.random() * 10) + 1,
        ups: Math.floor(Math.random() * 12) + 1,
        downs: Math.floor(Math.random() * 2),
        controversiality: 0,
        depth: 1,
        isSubmitter: replyAuthor === author,
        isEdited: false,
        created: Date.now() - ((hoursAgo - Math.floor(Math.random() * 12)) * 3600000),
      });
    }
  }

  return {
    thread: {
      threadId,
      url: `https://reddit.com/r/${subreddit}/comments/${threadId}/${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}/`,
      title,
      selftext,
      selftextHtml: `<p>${selftext}</p>`,
      subreddit,
      subredditPrefixed: `r/${subreddit}`,
      subredditSubscribers: subscribers,
      subredditType: 'public',
      author,
      authorFullname: `t2_${author}`,
      score,
      upvoteRatio,
      numComments,
      created: Date.now() - (daysAgo * 86400000),
      isOver18: false,
      isLocked: Math.random() > 0.95, // 5% chance of being locked
      isArchived: Math.random() > 0.9, // 10% chance of being archived
      isQuarantined: false,
      isRemoved: false,
    },
    comments,
    totalComments: numComments,
  };
}
