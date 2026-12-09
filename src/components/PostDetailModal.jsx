import { useEffect, useMemo, useState } from 'react';
import { ArrowBigUp, CornerDownRight, Eye, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import Avatar from './Avatar';
import { resolveMediaUrl, timeAgo } from '../utils/time';

function buildCommentTree(flatComments) {
  const byId = new Map();
  const roots = [];

  for (const c of flatComments) {
    byId.set(c.id, { ...c, replies: [] });
  }
  for (const node of byId.values()) {
    if (node.parent && byId.has(node.parent)) {
      byId.get(node.parent).replies.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

function CommentNode({ comment, depth, currentUserId, onReply, onDelete }) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);

  const author = comment.author_username || `user_${comment.comment_by}`;
  const isOwner = comment.comment_by === currentUserId;

  const submitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setBusy(true);
    try {
      await onReply(replyText.trim(), comment.id);
      setReplyText('');
      setReplyOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`comment-node ${depth > 0 ? 'comment-nested' : ''}`}>
      <div className="comment-header">
        <Avatar username={author} avatarUrl={comment.author_avatar} size={22} />
        <strong className="comment-author">u/{author}</strong>
        <span className="dot">•</span>
        <span className="muted">{timeAgo(comment.created_at)}</span>
      </div>

      <p className="comment-text">{comment.comment_text}</p>

      <div className="comment-actions">
        <button
          type="button"
          className="footer-action"
          onClick={() => setReplyOpen((o) => !o)}
        >
          <CornerDownRight size={14} />
          <span>Reply</span>
        </button>
        {isOwner && (
          <button
            type="button"
            className="footer-action danger"
            onClick={() => onDelete(comment.id)}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        )}
      </div>

      {replyOpen && (
        <form onSubmit={submitReply} className="reply-form">
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={`Reply to u/${author}...`}
            maxLength={500}
            autoFocus
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            {busy ? '...' : 'Reply'}
          </button>
        </form>
      )}

      {comment.replies.length > 0 && (
        <div className="comment-children">
          {comment.replies.map((child) => (
            <CommentNode
              key={child.id}
              comment={child}
              depth={depth + 1}
              currentUserId={currentUserId}
              onReply={onReply}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function PostDetailModal({
  postId,
  initialPost,
  currentUserId,
  onClose,
  onToggleLike,
  onPostMutated,
}) {
  const [post, setPost] = useState(initialPost);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async () => {
    try {
      setError('');
      const data = await apiRequest(`/social/api/post/${postId}/`);
      const { comments: loadedComments = [], ...postFields } = data;
      setPost(postFields);
      setComments(loadedComments);
      onPostMutated?.(postFields);
    } catch (err) {
      setError(err.message || 'Failed to load post details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  const handleAddComment = async (text, parentId = null) => {
    const body = { comment_text: text };
    if (parentId) body.parent = parentId;
    await apiRequest(`/social/api/add-comment/${postId}/`, {
      method: 'POST',
      body,
    });
    await loadDetail();
  };

  const handleRootSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await handleAddComment(commentText.trim(), null);
      setCommentText('');
    } catch (err) {
      setError(err.message || 'Could not post comment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    setError('');
    try {
      await apiRequest(`/social/api/delete-comment/${commentId}/`, {
        method: 'DELETE',
      });
      await loadDetail();
    } catch (err) {
      setError(err.message || 'Could not delete comment.');
    }
  };

  const isLiked = Array.isArray(post?.liked_user_ids)
    ? post.liked_user_ids.includes(currentUserId)
    : false;
  const authorName = post?.author_username || `user_${post?.post_by}`;
  const imageUrl = resolveMediaUrl(post?.image);

  const handleVote = async () => {
    const updated = await onToggleLike(post, isLiked);
    if (updated) setPost(updated);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="post-meta">
            <Avatar username={authorName} avatarUrl={post?.author_avatar} size={24} />
            <strong>u/{authorName}</strong>
            <span className="dot">•</span>
            <span className="muted">{timeAgo(post?.created_at)}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="detail-scroll">
          <h2 className="detail-title">{post?.title}</h2>
          <p className="detail-content">{post?.content_text}</p>

          {imageUrl && (
            <div className="post-image-wrap detail-image">
              <img src={imageUrl} alt={post?.title} className="post-image" />
            </div>
          )}

          <div className="detail-stats">
            <button
              type="button"
              className={`btn btn-sm ${isLiked ? 'btn-primary' : 'btn-ghost'}`}
              onClick={handleVote}
            >
              <ArrowBigUp size={18} fill={isLiked ? 'currentColor' : 'none'} />
              <span>{post?.likes_count ?? 0} Upvotes</span>
            </button>
            <span className="footer-stat">
              <MessageSquare size={16} />
              <span>{comments.length} Comments</span>
            </span>
            <span className="footer-stat">
              <Eye size={16} />
              <span>{post?.views ?? 0} Views</span>
            </span>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleRootSubmit} className="comment-composer">
            <textarea
              rows={2}
              maxLength={500}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
            />
            <div className="comment-composer-bar">
              <span className="muted">{commentText.length}/500</span>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={submitting || !commentText.trim()}
              >
                <Send size={14} />
                <span>{submitting ? 'Posting...' : 'Comment'}</span>
              </button>
            </div>
          </form>

          <div className="comments-section">
            <h4>Discussion ({comments.length})</h4>
            {loading ? (
              <p className="muted">Loading comments...</p>
            ) : commentTree.length === 0 ? (
              <p className="muted empty-comments">No comments yet. Start the conversation!</p>
            ) : (
              <div className="comment-tree">
                {commentTree.map((c) => (
                  <CommentNode
                    key={c.id}
                    comment={c}
                    depth={0}
                    currentUserId={currentUserId}
                    onReply={handleAddComment}
                    onDelete={handleDeleteComment}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
