// ===== نظام الإشعارات =====
function updateCurrentTime() {
    const now = new Date();
    document.getElementById('currentTime').textContent = 
        now.toLocaleTimeString('ar-SA');
}

function showQuickNotification(message, duration = 3000) {
    const notificationBar = document.getElementById('notificationBar');
    const notificationMessage = document.getElementById('notificationMessage');
    
    notificationMessage.textContent = message;
    notificationBar.classList.add('show');
    
    setTimeout(() => {
        notificationBar.classList.remove('show');
    }, duration);
}

function updateNotificationCount() {
    unreadCount = notifications.filter(n => !n.read).length;
    document.getElementById('notificationCountTop').textContent = unreadCount;
}

function addNotification(notification) {
    notifications.unshift(notification);
    updateNotificationCount();
    renderNotifications();
    
    if (notification.type !== 'connection') {
        showQuickNotification(notification.message);
    }
}

function renderNotifications() {
    const notificationList = document.getElementById('notificationList');
    notificationList.innerHTML = '';

    if (notifications.length === 0) {
        notificationList.innerHTML = `
            <div class="notification-item">
                <div class="notification-title">لا توجد إشعارات</div>
                <div class="notification-message">سيظهر هنا الإشعارات الجديدة</div>
            </div>
        `;
        return;
    }

    notifications.forEach(notification => {
        const notificationElement = document.createElement('div');
        notificationElement.className = `notification-item ${notification.read ? '' : 'unread'}`;
        notificationElement.innerHTML = `
            <div class="notification-title">${notification.title}</div>
            <div class="notification-message">${notification.message}</div>
            <div class="notification-time">${formatTime(notification.timestamp)}</div>
        `;
        
        notificationElement.addEventListener('click', () => {
            notification.read = true;
            updateNotificationCount();
            renderNotifications();
        });
        
        notificationList.appendChild(notificationElement);
    });
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ar-SA');
}

function clearNotifications() {
    notifications = [];
    updateNotificationCount();
    renderNotifications();
    showQuickNotification('تم مسح جميع الإشعارات');
}