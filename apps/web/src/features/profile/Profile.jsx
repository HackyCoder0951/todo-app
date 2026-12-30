import { useEffect, useState } from 'react';
import { getUserProfile } from './services/userService';
import '../../styles/profile.css';

function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        setError('');
        const data = await getUserProfile();
        setProfile(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  if (loading) {
    return (
      <section className="profile-page">
        <p>Loading profile...</p>
      </section>
    );
  }

  if (error || !profile) {
    return (
      <section className="profile-page">
        <p role="alert">Unable to load profile: {error || 'User not found'}</p>
      </section>
    );
  }

  const accountCreated = new Date(profile.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="profile-page">
      <div className="profile-header">
        <div>
          <h2>My Profile</h2>
          <p>Manage your personal information and account details.</p>
        </div>
      </div>

      <div className="profile-card">
        <div className="profile-avatar">
          <span>{profile.name?.charAt(0).toUpperCase() || 'U'}</span>
        </div>

        <div className="profile-summary">
          <h3>{profile.name}</h3>
          <p>{profile.email}</p>
          <span className="profile-status">Account</span>
        </div>
      </div>

      <div className="profile-details">
        <div className="profile-section">
          <h3>Personal Information</h3>

          <div className="profile-fields">
            <div className="profile-field">
              <label>Full Name</label>
              <p>{profile.name || '—'}</p>
            </div>

            <div className="profile-field">
              <label>Email Address</label>
              <p>{profile.email || '—'}</p>
            </div>
          </div>
        </div>

        <div className="profile-section">
          <h3>Account Information</h3>

          <div className="profile-fields">
            <div className="profile-field">
              <label>User ID</label>
              <p>{profile.id || '—'}</p>
            </div>

            <div className="profile-field">
              <label>Account Created</label>
              <p>{accountCreated}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Profile;
