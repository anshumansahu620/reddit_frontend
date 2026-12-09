import { useState } from 'react';
import { AlertTriangle, Key, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function AccountModal({ onClose }) {
  const { user, resetPassword, deleteAccount } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await resetPassword({ password: currentPassword, new_password: newPassword });
      setMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!window.confirm('Are you sure you want to permanently delete your account?')) {
      return;
    }
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await deleteAccount(deletePassword);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not delete account.');
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Account Settings</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="account-profile">
          <Avatar username={user.username} avatarUrl={user.avatar} size={48} />
          <div>
            <h4>u/{user.username}</h4>
            <p className="muted">{user.email}</p>
            <span className="badge">AppUser #{user.id}</span>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handlePasswordReset} className="form-stack account-section">
          <h5>
            <Key size={15} /> Change Password
          </h5>
          <div className="field">
            <label htmlFor="cur-pw">Current Password</label>
            <input
              id="cur-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="new-pw">New Password</label>
            <input
              id="new-pw"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            Update Password
          </button>
        </form>

        <form onSubmit={handleDeleteAccount} className="form-stack account-section danger-zone">
          <h5>
            <AlertTriangle size={15} /> Danger Zone — Delete Account
          </h5>
          <p className="muted">
            Deleting your account permanently removes your profile, posts, and comments.
          </p>
          <div className="field">
            <label htmlFor="del-pw">
              <User size={13} /> Confirm Password
            </label>
            <input
              id="del-pw"
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter password to confirm"
            />
          </div>
          <button type="submit" className="btn btn-danger btn-sm" disabled={busy}>
            Delete My Account
          </button>
        </form>
      </div>
    </div>
  );
}
