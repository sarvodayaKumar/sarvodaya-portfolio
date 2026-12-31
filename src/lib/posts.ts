import { GENERATED_POSTS } from "@/data/posts.generated";

export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  published: boolean;
  tags: string[];
};

export type Post = PostMeta & {
  content: string;
};

export function getAllPosts(includeDrafts = false): PostMeta[] {
  return GENERATED_POSTS
    .filter((post) => includeDrafts || post.published)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .map(({ content: _content, ...meta }) => meta);
}

export function getRelatedPosts(post: PostMeta, limit = 3): PostMeta[] {
  const others = getAllPosts().filter((p) => p.slug !== post.slug);
  const scored = others
    .map((p) => ({ post: p, shared: p.tags.filter((t) => post.tags.includes(t)).length }))
    .filter((entry) => entry.shared > 0)
    .sort((a, b) => b.shared - a.shared || (a.post.date < b.post.date ? 1 : -1));
  return scored.slice(0, limit).map((entry) => entry.post);
}

export function getPost(slug: string): Post | null {
  const post = GENERATED_POSTS.find((entry) => entry.slug === slug);
  if (!post || !post.published) return null;
  return post;
}
