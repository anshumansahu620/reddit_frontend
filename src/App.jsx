import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Flame,
  MessageSquareText,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
  User as UserIcon,
  X,
} from 'lucide-react';
import { API_BASE, apiRequest } from './api/client';
import { AuthProvider, useAuth } from './context/AuthContext';
import AccountModal from './components/AccountModal';
import AuthView from './components/AuthView';
import Navbar from './components/Navbar';
import PostCard from './components/PostCard';
import PostComposerModal from './components/PostComposerModal';
import PostDetailModal from './components/PostDetailModal';

function FeedShell({ theme, onToggleTheme }) {
  const { user, loading: authLoading, logout } = useAuth();
  const [feedTab, setFeedTab] = useState('latest'); // 'latest' | 'recent' | 'mine' | 'author'
  const [authorFilter, setAuthorFilter] = useState(null); // { id, username }
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'top' | 'discussed'
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [error, setError] = useState('');

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [detailPost, setDetailPost] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);

  const fetchPosts = useCallback(async () => {
    if (!user) return;
    setLoadingPosts(true);
    setError('');
    try {
      let endpoint = '/social/api/latest-posts/?limit=50';
      if (feedTab === 'recent') {
        endpoint = '/social/api/recent-posts/';
      } else if (feedTab === 'mine') {
        endpoint = `/social/api/user-posts/${user.id}/?limit=50`;
      } else if (feedTab === 'author' && authorFilter) {
        endpoint = `/social/api/user-posts/${authorFilter.id}/?limit=50`;
      }
      const data = await apiRequest(endpoint);
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch posts.');
    } finally {
      setLoadingPosts(false);
    }
  }, [user, feedTab, authorFilter]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = posts;
    if (q) {
      list = list.filter((p) => {
        const title = (p.title || '').toLowerCase();
        const body = (p.content_text || '').toLowerCase();
        const author = (p.author_username || '').toLowerCase();
        return title.includes(q) || body.includes(q) || author.includes(q);
      });
    }
    const sorted = [...list];
    if (sortBy === 'top') {
      sorted.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    } else if (sortBy === 'discussed') {
      sorted.sort((a, b) => (b.comments_count || 0) - (a.comments_count || 0));
    } else {
      sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return sorted;
  }, [posts, searchQuery, sortBy]);

  const handleToggleLike = async (post, currentlyLiked) => {
    const endpoint = currentlyLiked
      ? `/social/api/unlike-post/${post.id}/`
      : `/social/api/like-post/${post.id}/`;

    const optimisticIds = Array.isArray(post.liked_user_ids) ? [...post.liked_user_ids] : [];
    const nextIds = currentlyLiked
      ? optimisticIds.filter((id) => id !== user.id)
      : [...new Set([...optimisticIds, user.id])];

    const optimisticPost = {
      ...post,
      liked_user_ids: nextIds,
      likes_count: Math.max(0, (post.likes_count || 0) + (currentlyLiked ? -1 : 1)),
    };

    setPosts((prev) => prev.map((p) => (p.id === post.id ? optimisticPost : p)));

    try {
      const res = await apiRequest(endpoint, { method: 'POST', body: {} });
      const syncedPost = {
        ...optimisticPost,
        likes_count: typeof res.likes_count === 'number' ? res.likes_count : optimisticPost.likes_count,
      };
      setPosts((prev) => prev.map((p) => (p.id === post.id ? syncedPost : p)));
      return syncedPost;
    } catch (err) {
      setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
      setError(err.message || 'Could not update vote.');
      return null;
    }
  };

  const handleSavePost = async ({ id, title, content_text, imageFile }) => {
    const useFormData = Boolean(imageFile);
    let body;
    if (useFormData) {
      body = new FormData();
      body.append('title', title);
      body.append('content_text', content_text);
      body.append('image', imageFile);
    } else {
      body = { title, content_text };
    }

    if (id) {
      await apiRequest(`/social/api/edit-post/${id}/`, {
        method: 'PATCH',
        body,
        isFormData: useFormData,
      });
    } else {
      await apiRequest('/social/api/create-post/', {
        method: 'POST',
        body,
        isFormData: useFormData,
      });
    }
    await fetchPosts();
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    setError('');
    try {
      await apiRequest(`/social/api/delete-post/${post.id}/`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch (err) {
      setError(err.message || 'Could not delete post.');
    }
  };

  const handleFilterByAuthor = (authorId, authorUsername) => {
    setAuthorFilter({ id: authorId, username: authorUsername });
    setFeedTab('author');
  };

  const handleSelectHome = () => {
    setAuthorFilter(null);
    setFeedTab('latest');
    setSearchQuery('');
  };

  if (authLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p className="muted">Loading Threadit...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthView theme={theme} onToggleTheme={onToggleTheme} />;
  }

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCreate={() => {
          setEditingPost(null);
          setComposerOpen(true);
        }}
        onOpenAccount={() => setAccountOpen(true)}
        onLogout={logout}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onSelectHome={handleSelectHome}
      />

      <main className="main-grid">
        <aside className="left-sidebar">
          <nav className="side-nav card">
            <span className="side-label">FEEDS</span>
            <button
              type="button"
              className={`side-item ${feedTab === 'latest' ? 'active' : ''}`}
              onClick={() => {
                setAuthorFilter(null);
                setFeedTab('latest');
              }}
            >
              <Sparkles size={18} />
              <span>Latest Posts</span>
            </button>
            <button
              type="button"
              className={`side-item ${feedTab === 'recent' ? 'active' : ''}`}
              onClick={() => {
                setAuthorFilter(null);
                setFeedTab('recent');
              }}
            >
              <Clock size={18} />
              <span>Last Hour (Cached)</span>
            </button>
            <button
              type="button"
              className={`side-item ${feedTab === 'mine' ? 'active' : ''}`}
              onClick={() => {
                setAuthorFilter(null);
                setFeedTab('mine');
              }}
            >
              <UserIcon size={18} />
              <span>My Posts</span>
            </button>
          </nav>

          <div className="side-card card">
            <span className="side-label">DEVELOPER</span>
            <a
              href={`${API_BASE || 'http://localhost:8000'}/swagger/`}
              target="_blank"
              rel="noreferrer"
              className="side-link"
            >
              <span>Swagger API Docs</span>
              <ExternalLink size={14} />
            </a>
            <a
              href={`${API_BASE || 'http://localhost:8000'}/redoc/`}
              target="_blank"
              rel="noreferrer"
              className="side-link"
            >
              <span>ReDoc Reference</span>
              <ExternalLink size={14} />
            </a>
          </div>
        </aside>

        <section className="feed-column">
          <div className="create-strip card">
            <button
              type="button"
              className="create-strip-input"
              onClick={() => {
                setEditingPost(null);
                setComposerOpen(true);
              }}
            >
              Create a post as u/{user.username}...
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingPost(null);
                setComposerOpen(true);
              }}
            >
              <Plus size={16} />
              <span>Post</span>
            </button>
          </div>

          <div className="feed-toolbar card">
            <div className="sort-pills">
              <button
                type="button"
                className={`sort-pill ${sortBy === 'newest' ? 'active' : ''}`}
                onClick={() => setSortBy('newest')}
              >
                <Sparkles size={14} /> New
              </button>
              <button
                type="button"
                className={`sort-pill ${sortBy === 'top' ? 'active' : ''}`}
                onClick={() => setSortBy('top')}
              >
                <TrendingUp size={14} /> Top
              </button>
              <button
                type="button"
                className={`sort-pill ${sortBy === 'discussed' ? 'active' : ''}`}
                onClick={() => setSortBy('discussed')}
              >
                <MessageSquareText size={14} /> Most Discussed
              </button>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={fetchPosts}
              disabled={loadingPosts}
              title="Refresh feed"
            >
              <RefreshCw size={14} className={loadingPosts ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {feedTab === 'author' && authorFilter && (
            <div className="filter-banner card">
              <span>
                Showing posts by <strong>u/{authorFilter.username}</strong>
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setAuthorFilter(null);
                  setFeedTab('latest');
                }}
              >
                <X size={14} /> Clear filter
              </button>
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          {loadingPosts && posts.length === 0 ? (
            <div className="empty-state card">
              <div className="spinner" />
              <p className="muted">Loading posts...</p>
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="empty-state card">
              <Flame size={36} className="muted-icon" />
              <h3>No posts here yet</h3>
              <p className="muted">
                {searchQuery
                  ? 'Try clearing your search filter.'
                  : feedTab === 'recent'
                  ? 'No posts have been created in the last hour.'
                  : 'Be the first to share something with the community!'}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEditingPost(null);
                  setComposerOpen(true);
                }}
              >
                <Plus size={16} /> Create Post
              </button>
            </div>
          ) : (
            <div className="posts-list">
              {visiblePosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={user.id}
                  onToggleLike={handleToggleLike}
                  onOpenDetail={(p) => setDetailPost(p)}
                  onEdit={(p) => {
                    setEditingPost(p);
                    setComposerOpen(true);
                  }}
                  onDelete={handleDeletePost}
                  onFilterByAuthor={handleFilterByAuthor}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="right-sidebar">
          <div className="community-card card">
            <div className="community-banner">
              <Flame size={22} />
              <span>r/threadit</span>
            </div>
            <div className="community-body">
              <p>
                Welcome to <strong>Threadit</strong>, a full-stack Reddit clone powered by Django REST
                Framework, PostgreSQL, Redis caching, and React.
              </p>
              <div className="community-stats">
                <div>
                  <strong>{posts.length}</strong>
                  <span className="muted">Loaded Posts</span>
                </div>
                <div>
                  <strong>
                    {posts.reduce((acc, p) => acc + (p.comments_count || 0), 0)}
                  </strong>
                  <span className="muted">Comments</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => {
                  setEditingPost(null);
                  setComposerOpen(true);
                }}
              >
                <Plus size={16} /> Create Post
              </button>
            </div>
          </div>
        </aside>
      </main>

      {composerOpen && (
        <PostComposerModal
          post={editingPost}
          onClose={() => {
            setComposerOpen(false);
            setEditingPost(null);
          }}
          onSave={handleSavePost}
        />
      )}

      {detailPost && (
        <PostDetailModal
          postId={detailPost.id}
          initialPost={detailPost}
          currentUserId={user.id}
          onClose={() => setDetailPost(null)}
          onToggleLike={handleToggleLike}
          onPostMutated={(updatedPost) => {
            setPosts((prev) =>
              prev.map((p) => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p))
            );
          }}
        />
      )}

      {accountOpen && <AccountModal onClose={() => setAccountOpen(false)} />}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('threadit_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('threadit_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <AuthProvider>
      <FeedShell theme={theme} onToggleTheme={toggleTheme} />
    </AuthProvider>
  );
}
