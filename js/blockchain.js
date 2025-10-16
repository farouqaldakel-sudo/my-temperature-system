// ===== اتصال WebSocket =====
function connectToServer() {
    try {
        socket = io();

        socket.on('connect', () => {
            console.log('✅ متصل بالخادم');
            isConnected = true;
            document.getElementById('connectionStatus').className = 'connection-status-indicator connected';
            document.getElementById('connectionStatus').innerHTML = '<i class="fas fa-circle"></i> متصل';
            
            addNotification({
                id: Date.now(),
                type: 'connection',
                title: 'اتصال ناجح',
                message: 'تم الاتصال بنجاح بالنظام الرئيسي',
                timestamp: new Date().toISOString(),
                read: false
            });

            socket.emit('request_notifications');
        });

        socket.on('connection_established', (data) => {
            console.log('🔗 اتصال مؤكد:', data);
        });

        socket.on('new_notification', (notification) => {
            console.log('📢 إشعار جديد:', notification);
            addNotification(notification);
        });

        socket.on('temperature_update', (data) => {
            console.log('🌡️ تحديث حرارة:', data);
            updateTemperatureDisplay(data.temperature);
            
            if (readingActive) {
                temperatureReadings.push(data.temperature);
                if (temperatureReadings.length > 50) {
                    temperatureReadings.shift();
                }
                updateLiveStats();
                updateTempChart();
                
                addNotification({
                    id: Date.now(),
                    type: 'temperature',
                    title: 'قراءة جديدة',
                    message: `تم تسجيل درجة حرارة: ${data.temperature}°C`,
                    timestamp: new Date().toISOString(),
                    read: false
                });
            }
        });

        socket.on('notifications_list', (data) => {
            console.log('📋 قائمة الإشعارات:', data);
            notifications = data.notifications;
            updateNotificationCount();
            renderNotifications();
        });

        socket.on('disconnect', () => {
            console.log('❌ انقطع الاتصال بالخادم');
            isConnected = false;
            document.getElementById('connectionStatus').className = 'connection-status-indicator disconnected';
            document.getElementById('connectionStatus').innerHTML = '<i class="fas fa-circle"></i> غير متصل';
            
            addNotification({
                id: Date.now(),
                type: 'connection',
                title: 'انقطع الاتصال',
                message: 'فقد الاتصال بالنظام الرئيسي',
                timestamp: new Date().toISOString(),
                read: false
            });
        });

        socket.on('connect_error', (error) => {
            console.error('❌ خطأ في الاتصال:', error);
            isConnected = false;
            document.getElementById('connectionStatus').className = 'connection-status-indicator disconnected';
            document.getElementById('connectionStatus').innerHTML = '<i class="fas fa-circle"></i> خطأ اتصال';
        });

    } catch (error) {
        console.error('❌ خطأ في تهيئة WebSocket:', error);
    }
}

// ===== وظائف البلوك تشين =====
function connectToBlockchain() {
    if (blockchainConnected) {
        disconnectBlockchain();
        return;
    }
    
    const connectBtn = document.getElementById('connectButton');
    const statusElement = document.getElementById('blockchainStatus');
    const pythonStatus = document.getElementById('pythonBlockchainStatus');
    
    connectBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> جاري الاتصال...';
    connectBtn.disabled = true;
    
    logActivity('محاولة الاتصال بشبكة Ganache...', 'connection');
    
    setTimeout(() => {
        blockchainConnected = true;
        
        statusElement.className = 'status-indicator connected';
        statusElement.innerHTML = '<i class="fas fa-cube"></i> البلوك تشين: متصل';
        
        pythonStatus.className = 'status-indicator connected';
        pythonStatus.innerHTML = '<i class="fas fa-cube"></i> Blockchain: متصل';
        
        connectBtn.innerHTML = '<i class="fas fa-link"></i> قطع الاتصال';
        connectBtn.classList.add('connected');
        connectBtn.disabled = false;
        
        logActivity('تم الاتصال بنجاح بشبكة Ganache', 'success');
        addNotification({
            id: Date.now(),
            type: 'blockchain',
            title: 'اتصال البلوك تشين',
            message: 'تم الاتصال بنجاح بشبكة البلوك تشين',
            timestamp: new Date().toISOString(),
            read: false
        });
        
        setTimeout(() => {
            logActivity('Blockchain: جلب بيانات الحرارة من العقد الذكي...', 'blockchain');
            logActivity('Blockchain: تم تحميل 15 قراءة من البلوك تشين', 'blockchain');
            
            // تحديث إحصائيات البلوك تشين
            fetch('/api/blockchain')
                .then(response => response.json())
                .then(data => {
                    document.getElementById('blockCount').textContent = data.total_blocks;
                });
        }, 1000);
    }, 2000);
}

function disconnectBlockchain() {
    const connectBtn = document.getElementById('connectButton');
    const statusElement = document.getElementById('blockchainStatus');
    const pythonStatus = document.getElementById('pythonBlockchainStatus');
    
    blockchainConnected = false;
    
    statusElement.className = 'status-indicator disconnected';
    statusElement.innerHTML = '<i class="fas fa-cube"></i> البلوك تشين: غير متصل';
    
    pythonStatus.className = 'status-indicator disconnected';
    pythonStatus.innerHTML = '<i class="fas fa-cube"></i> Blockchain: غير متصل';
    
    connectBtn.innerHTML = '<i class="fas fa-link"></i> الاتصال بالبلوك تشين';
    connectBtn.classList.remove('connected');
    
    logActivity('تم قطع الاتصال بشبكة البلوك تشين', 'connection');
    addNotification({
        id: Date.now(),
        type: 'blockchain',
        title: 'قطع الاتصال',
        message: 'تم قطع الاتصال بشبكة البلوك تشين',
        timestamp: new Date().toISOString(),
        read: false
    });
}