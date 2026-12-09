import { ArrowBigUp, Eye, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import Avatar from './Avatar';
import { resolveMediaUrl, timeAgo } from '../utils/time';

export default function PostCard({
  post,
  currentUserId,
  onToggleLike,
  onOpenDetail,
  onEdit,
  onDelete,
  onFilterByAuthor,
}) {
  const isOwner = post.post_by === currentUserId;
  const isLiked = Array.isArray(post.liked_user_ids)
    ? post.liked_user_ids.includes(currentUserId)
    : false;
  const imageUrl = resolveMediaUrl(post.image);
  const authorName = post.author_username || `user_${post.post_by}`;

  return (
    <article className="post-card card">
      <div className="vote-rail">
        <button
          type="button"
          className={`vote-btn ${isLiked ? 'liked' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(post, isLiked);
          }}
          title={isLiked ? 'Unlike post' : 'Upvote post'}
          aria-label={isLiked ? 'Unlike post' : 'Upvote post'}
        >
          <ArrowBigUp size={22} fill={isLiked ? 'currentColor' : 'none'} />
        </button>
        <span className={`vote-count ${isLiked ? 'liked' : ''}`}>{post.likes_count ?? 0}</span>
      </div>

      <div className="post-body" onClick={() => onOpenDetail(post)}>
        <div className="post-meta">
          <button
            type="button"
            className="author-chip"
            onClick={(e) => {
              e.stopPropagation();
              onFilterByAuthor(post.post_by, authorName);
            }}
            title={`View posts by u/${authorName}`}
          >
            <Avatar username={authorName} avatarUrl={post.author_avatar} size={22} />
            <span>u/{authorName}</span>
          </button>
          <span className="dot">•</span>
          <span className="muted" title={post.created_at}>
            {timeAgo(post.created_at)}
          </span>
          {post.updated_at && post.updated_at !== post.created_at && (
            <span className="edited-tag">(edited)</span>
          )}
        </div>

        <h2 className="post-title">{post.title}</h2>

        {post.content_text && <p className="post-excerpt">{post.content_text}</p>}

        {imageUrl && (
          <div className="post-image-wrap">
            <img src={imageUrl} alt={post.title} className="post-image" loading="lazy" />
          </div>
        )}

        <div className="post-footer">
          <button
            type="button"
            className="footer-action"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(post);
            }}
          >
            <MessageSquare size={16} />
            <span>{post.comments_count ?? 0} Comments</span>
          </button>

          <span className="footer-stat">
            <Eye size={16} />
            <span>{post.views ?? 0} Views</span>
          </span>

          {isOwner && (
            <div className="owner-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="footer-action"
                onClick={() => onEdit(post)}
                title="Edit post"
              >
                <Pencil size={15} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="footer-action danger"
                onClick={() => onDelete(post)}
                title="Delete post"
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
