function Notifications({ notifications, loading, error, onMarkRead, onMarkAllRead }) {
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return (
    <section className="notifications-page">
      <header className="notifications-heading">
        <div>
          <p className="eyebrow">Updates</p>
          <h1>Notifications</h1>
          <p>Assignment activity and task completion updates.</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="assignment-secondary-button" onClick={onMarkAllRead}>
            Mark all as read
          </button>
        )}
      </header>

      {error && <p className="assignment-error" role="alert">{error}</p>}
      {loading ? (
        <p className="assignment-empty">Loading notifications…</p>
      ) : notifications.length === 0 ? (
        <div className="assignment-empty">You’re all caught up.</div>
      ) : (
        <div className="notification-list">
          {notifications.map((notification) => (
            <article className={`notification-card ${notification.readAt ? 'read' : 'unread'}`} key={notification.id}>
              <div>
                <div className="notification-title-row">
                  <h2>{notification.title}</h2>
                  {!notification.readAt && <span className="notification-unread-dot" aria-label="Unread" />}
                </div>
                <p>{notification.message}</p>
                <time dateTime={notification.createdAt}>
                  {new Date(notification.createdAt).toLocaleString()}
                </time>
              </div>
              {!notification.readAt && (
                <button
                  type="button"
                  className="notification-mark-read"
                  onClick={() => onMarkRead(notification.id)}
                >
                  Mark read
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Notifications;
