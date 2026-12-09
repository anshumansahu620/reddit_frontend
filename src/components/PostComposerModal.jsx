import { useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { resolveMediaUrl } from '../utils/time';

export default function PostComposerModal({ post, onClose, onSave }) {
  const isEditing = Boolean(post);
  const [title, setTitle] = useState(post?.title || '');
  const [contentText, setContentText] = useState(post?.content_text || '');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(resolveMediaUrl(post?.image) || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreviewUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !contentText.trim()) {
      setError('Both title and content are required.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSave({
        id: post?.id,
        title: title.trim(),
        content_text: contentText.trim(),
        imageFile,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save post.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEditing ? 'Edit Post' : 'Create a Post'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="post-title">Title</label>
            <input
              id="post-title"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="An interesting title..."
            />
          </div>

          <div className="field">
            <label htmlFor="post-content">Body</label>
            <textarea
              id="post-content"
              required
              rows={6}
              maxLength={5000}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Share your thoughts with the community..."
            />
          </div>

          <div className="field">
            <label>
              Image <span className="muted">(optional)</span>
            </label>
            {previewUrl ? (
              <div className="upload-preview">
                <img src={previewUrl} alt="Upload preview" />
                {(!isEditing || imageFile) && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={clearImage}
                  >
                    <X size={14} /> Remove image
                  </button>
                )}
              </div>
            ) : (
              <label className="upload-dropzone">
                <ImagePlus size={20} />
                <span>Choose an image file (PNG, JPG, WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  hidden
                />
              </label>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
