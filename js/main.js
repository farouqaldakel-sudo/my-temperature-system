// المتغيرات العامة
let port;
let reader;
let readingActive = false;
let temperatureReadings = [];
let blockchainConnected = false;
let arduinoConnected = false;
let arduinoPorts = [];
let simulationEnabled = false;
let simulationInterval;
let serialBuffer = '';
let socket = null;
let notifications = [];
let unreadCount = 0;
let isConnected = false;
let isDarkMode = false;

// ===== وظيفة التبديل بين الوضعين =====
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    const body = document.body;
    const darkModeBtn = document.getElementById('darkModeToggle');
    
    if (isDarkMode) {
        body.classList.add('dark-mode');
        darkModeBtn.innerHTML = '<i class="fas fa-sun"></i>';
        localStorage.setItem('darkMode', 'enabled');
        logActivity('تم تفعيل الوضع الليلي', 'success');
    } else {
        body.classList.remove('dark-mode');
        darkModeBtn.innerHTML = '<i class="fas fa-moon"></i>';
        localStorage.setItem('darkMode', 'disabled');
        logActivity('تم تفعيل الوضع النهاري', 'success');
    }
}

// ===== وظائف التبويبات =====
function showTab(tabName, element) {
    // إخفاء جميع محتويات التبويبات
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // إزالة النشاط من جميع أزرار التبويبات
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // إظهار محتوى التبويب المحدد وإضافة النشاط للزر
    document.getElementById(tabName).classList.add('active');
    element.classList.add('active');
    
    // تنفيذ إجراءات خاصة لكل تبويب
    if (tabName === 'arduino') {
        listSerialPorts();
    }
    
    // تفعيل تأثيرات الظهور عند الانتقال لتبويب البوابة الرئيسية
    if (tabName === 'gateway') {
        setTimeout(() => {
            const fadeElements = document.querySelectorAll('#gateway .fade-in');
            fadeElements.forEach(element => {
                element.classList.add('visible');
            });
        }, 300);
    }
    
    logActivity(`تم التبديل إلى تبويب: ${getTabName(tabName)}`, 'info');
}

function getTabName(tabId) {
    const tabNames = {
        'overview': 'النظرة العامة',
        'gateway': 'البوابة الرئيسية',
        'arduino': 'Arduino',
        'python': 'Python',
        'solidity': 'Solidity',
        'demo': 'التجربة الحية'
    };
    return tabNames[tabId] || tabId;
}

// ===== وظائف التحكم الرئيسية =====
function startLiveReading() {
    if (!arduinoConnected && !simulationEnabled) {
        logActivity('الرجاء الاتصال بجهاز Arduino أو تفعيل المحاكاة أولاً', 'warning');
        showQuickNotification('يرجى الاتصال بـ Arduino أو تفعيل المحاكاة أولاً');
        return;
    }
    
    readingActive = true;
    logActivity('بدء مراقبة بيانات الحرارة', 'success');
    addNotification({
        id: Date.now(),
        type: 'monitoring',
        title: 'بدء المراقبة',
        message: 'بدأ مراقبة بيانات الحرارة',
        timestamp: new Date().toISOString(),
        read: false
    });
    
    document.getElementById('liveReadings').textContent = temperatureReadings.length;
    updateLiveStats();
}

function stopLiveReading() {
    readingActive = false;
    logActivity('توقفت مراقبة بيانات الحرارة', 'info');
    addNotification({
        id: Date.now(),
        type: 'monitoring',
        title: 'إيقاف المراقبة',
        message: 'توقفت مراقبة بيانات الحرارة',
        timestamp: new Date().toISOString(),
        read: false
    });
}

function resetDemo() {
    stopLiveReading();
    temperatureReadings = [];
    document.getElementById('liveTemp').textContent = '--°C';
    document.getElementById('liveProgress').style.width = '0%';
    updateLiveStats();
    updateTempChart();
    logActivity('تم إعادة تعيين النظام - مسح جميع البيانات', 'info');
    addNotification({
        id: Date.now(),
        type: 'system',
        title: 'إعادة تعيين',
        message: 'تم إعادة تعيين النظام ومسح جميع البيانات',
        timestamp: new Date().toISOString(),
        read: false
    });
}

// ===== وظائف الإحصائيات والعرض =====
function updateLiveStats() {
    if (temperatureReadings.length === 0) {
        document.getElementById('liveReadings').textContent = '0';
        document.getElementById('liveMin').textContent = '--°C';
        document.getElementById('liveAvg').textContent = '--°C';
        document.getElementById('liveMax').textContent = '--°C';
        document.getElementById('totalReadings').textContent = '0';
        document.getElementById('avgTemp').textContent = '--°C';
        document.getElementById('lastUpdate').textContent = '--';
        return;
    }
    
    const count = temperatureReadings.length;
    const min = Math.min(...temperatureReadings).toFixed(1);
    const max = Math.max(...temperatureReadings).toFixed(1);
    const avg = (temperatureReadings.reduce((a, b) => a + b, 0) / count).toFixed(1);
    
    document.getElementById('liveReadings').textContent = count;
    document.getElementById('liveMin').textContent = min + '°C';
    document.getElementById('liveAvg').textContent = avg + '°C';
    document.getElementById('liveMax').textContent = max + '°C';
    document.getElementById('totalReadings').textContent = count;
    document.getElementById('avgTemp').textContent = avg + '°C';
    document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString('ar-SA');
    
    // تحديث إحصائيات البلوك تشين إذا كانت متصلة
    if (blockchainConnected) {
        document.getElementById('blockCount').textContent = Math.floor(count / 3) + 5; // محاكاة لعدد الكتل
    }
}

function updateTemperatureDisplay(temp) {
    document.getElementById('liveTemp').textContent = temp.toFixed(1) + '°C';
    const progress = ((temp - 20) / 15) * 100;
    document.getElementById('liveProgress').style.width = Math.min(Math.max(progress, 0), 100) + '%';
    
    // تحديث الألوان بناءً على درجة الحرارة
    const tempElement = document.getElementById('liveTemp');
    if (temp < 20) {
        tempElement.style.color = 'var(--primary)'; // أزرق للبرودة
    } else if (temp < 30) {
        tempElement.style.color = 'var(--success)'; // أخضر للمعتدل
    } else {
        tempElement.style.color = 'var(--danger)'; // أحمر للسخونة
    }
}

// ===== نظام سجل النشاط =====
function logActivity(message, type = 'info') {
    const logContainer = document.getElementById('activityLog');
    const timestamp = new Date().toLocaleTimeString('ar-SA');
    const logEntry = document.createElement('div');
    
    let color = 'var(--gray-700)';
    let backgroundColor = 'transparent';
    let icon = '🔹';
    
    switch(type) {
        case 'success': 
            color = 'var(--success)'; 
            backgroundColor = 'rgba(40, 167, 69, 0.1)'; 
            icon = '✅';
            break;
        case 'warning': 
            color = 'var(--warning)'; 
            backgroundColor = 'rgba(255, 193, 7, 0.1)'; 
            icon = '⚠️';
            break;
        case 'error': 
            color = 'var(--danger)'; 
            backgroundColor = 'rgba(220, 53, 69, 0.1)'; 
            icon = '❌';
            break;
        case 'blockchain': 
            color = 'var(--primary)'; 
            backgroundColor = 'rgba(44, 90, 160, 0.1)'; 
            icon = '⛓️';
            break;
        case 'connection': 
            color = 'var(--primary-dark)'; 
            backgroundColor = 'rgba(26, 61, 122, 0.1)'; 
            icon = '🔗';
            break;
        case 'info':
        default:
            icon = '💡';
    }
    
    logEntry.innerHTML = `
        <span style="color: var(--gray-500); font-size: 12px;">[${timestamp}]</span> 
        <span style="color: ${color}; background: ${backgroundColor}; padding: 2px 8px; border-radius: 4px; margin-left: 8px; border-right: 3px solid ${color};">
            ${icon} ${message}
        </span>
    `;
    logEntry.style.marginBottom = '8px';
    logEntry.style.padding = '4px';
    logEntry.style.borderRadius = '4px';
    logEntry.style.transition = 'all 0.3s ease';
    logEntry.style.opacity = '0';
    logEntry.style.transform = 'translateX(-10px)';
    
    logContainer.appendChild(logEntry);
    
    setTimeout(() => {
        logEntry.style.opacity = '1';
        logEntry.style.transform = 'translateX(0)';
    }, 50);
    
    logContainer.scrollTop = logContainer.scrollHeight;
    
    // الحفاظ على عدد معقول من السجلات
    while (logContainer.children.length > 50) {
        logContainer.removeChild(logContainer.firstChild);
    }
}

// ===== وظائف اتصال Arduino الأساسية =====
async function listSerialPorts() {
    try {
        if (!navigator.serial) {
            logActivity('Web Serial API غير مدعوم في هذا المتصفح', 'error');
            return;
        }
        
        const ports = await navigator.serial.getPorts();
        arduinoPorts = ports;
        updatePortSelector();
        
        if (ports.length === 0) {
            logActivity('لم يتم العثور على أجهزة Arduino متصلة', 'warning');
        } else {
            logActivity(`تم اكتشاف ${ports.length} جهاز(أجهزة) تسلسلي`, 'success');
        }
    } catch (error) {
        logActivity(`خطأ في جلب المنافذ التسلسلية: ${error.message}`, 'error');
    }
}

function updatePortSelector() {
    const portSelector = document.getElementById('portSelector');
    // الاحتفاظ بالخيار الأول فقط
    while (portSelector.options.length > 1) {
        portSelector.remove(1);
    }
    
    arduinoPorts.forEach((p, index) => {
        const option = document.createElement('option');
        option.value = index;
        const info = p.getInfo();
        option.textContent = info.usbProductId ? 
            `Arduino (${info.usbVendorId}:${info.usbProductId})` : `جهاز تسلسلي ${index + 1}`;
        portSelector.appendChild(option);
    });
}

// ===== وظائف المحاكاة =====
function toggleSimulation() {
    simulationEnabled = !simulationEnabled;
    const statusElement = document.getElementById('simulationStatus');
    const button = document.querySelector('button[onclick="toggleSimulation()"]');
    
    if (simulationEnabled) {
        statusElement.className = 'status-indicator connected';
        statusElement.innerHTML = '<i class="fas fa-play"></i> المحاكاة: نشطة';
        button.innerHTML = '<i class="fas fa-stop"></i> إيقاف المحاكاة';
        logActivity('تم تفعيل وضع المحاكاة', 'success');
        
        addNotification({
            id: Date.now(),
            type: 'simulation',
            title: 'بدء المحاكاة',
            message: 'تم تفعيل وضع محاكاة البيانات',
            timestamp: new Date().toISOString(),
            read: false
        });
        
        // بدء محاكاة قراءات الحرارة
        simulationInterval = setInterval(generateSimulatedTemperature, 2000);
        
    } else {
        statusElement.className = 'status-indicator disconnected';
        statusElement.innerHTML = '<i class="fas fa-play"></i> المحاكاة: غير نشطة';
        button.innerHTML = '<i class="fas fa-play"></i> تفعيل المحاكاة';
        logActivity('تم إيقاف وضع المحاكاة', 'info');
        
        addNotification({
            id: Date.now(),
            type: 'simulation',
            title: 'إيقاف المحاكاة',
            message: 'تم إيقاف وضع محاكاة البيانات',
            timestamp: new Date().toISOString(),
            read: false
        });
        
        clearInterval(simulationInterval);
    }
}

function generateSimulatedTemperature() {
    if (!simulationEnabled) return;
    
    // توليد درجة حرارة عشوائية بين 22 و 28
    const baseTemp = 25;
    const variation = (Math.random() - 0.5) * 6; // ±3 درجات
    const simulatedTemp = baseTemp + variation;
    
    updateTemperatureDisplay(simulatedTemp);
    
    if (readingActive) {
        temperatureReadings.push(simulatedTemp);
        if (temperatureReadings.length > 50) {
            temperatureReadings.shift();
        }
        updateLiveStats();
        updateTempChart();
        
        logActivity(`المحاكاة: قراءة جديدة ${simulatedTemp.toFixed(1)}°C`, 'info');
        
        if (blockchainConnected) {
            const txHash = `0x${Math.random().toString(16).substr(2, 16)}`;
            logActivity(`Blockchain: حفظ ${simulatedTemp.toFixed(1)}°C - TX: ${txHash}`, 'blockchain');
        }
    }
}

// ===== التهيئة عند تحميل الصفحة =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 بدء تحميل نظام تسجيل الحرارة على البلوك تشين');
    
    // تهيئة القيم الافتراضية
    updateLiveStats();
    updateTempChart();
    updateCurrentTime();
    
    // تحديث الوقت كل ثانية
    setInterval(updateCurrentTime, 1000);
    
    // إدارة لوحة الإشعارات
    const notificationBtn = document.getElementById('notificationBtn');
    const notificationPanel = document.getElementById('notificationPanel');
    
    notificationBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        notificationPanel.classList.toggle('show');
    });
    
    document.addEventListener('click', (e) => {
        if (!notificationPanel.contains(e.target) && !notificationBtn.contains(e.target)) {
            notificationPanel.classList.remove('show');
        }
    });
    
    // التحقق من دعم Web Serial API
    if (!navigator.serial) {
        logActivity('المتصفح الحالي لا يدعم Web Serial API', 'error');
        logActivity('الرجاء استخدام Chrome أو Edge 89+ للاتصال بـ Arduino', 'warning');
    } else {
        logActivity('Web Serial API مدعوم في هذا المتصفح', 'success');
    }
    
    // تهيئة وضع الظلام
    const savedDarkMode = localStorage.getItem('darkMode');
    if (savedDarkMode === 'enabled') {
        isDarkMode = true;
        document.body.classList.add('dark-mode');
        document.getElementById('darkModeToggle').innerHTML = '<i class="fas fa-sun"></i>';
    }
    
    // إضافة حدث النقر لزر وضع الظلام
    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);
    
    // رسائل ترحيب تفصيلية
    setTimeout(() => {
        logActivity('🌡️ نظام تسجيل الحرارة على البلوك تشين - الإصدار المحسّن', 'success');
        logActivity('🔍 جارٍ التحقق من أجهزة Arduino المتصلة...', 'info');
        logActivity('⚡ النظام جاهز للتشغيل', 'success');
        
        addNotification({
            id: Date.now(),
            type: 'welcome',
            title: 'مرحباً بك في نظام IoT البلوك تشين',
            message: 'النظام المتكامل لمراقبة البيانات جاهز للتشغيل',
            timestamp: new Date().toISOString(),
            read: false
        });
    }, 1000);
    
    // جلب المنافذ المتاحة
    setTimeout(listSerialPorts, 1500);
    
    // الاتصال بالخادم (إذا كان موجوداً)
    setTimeout(connectToServer, 2000);
    
    // بدء المحاكاة التلقائية للعرض التوضيحي
    setTimeout(() => {
        if (!arduinoConnected) {
            logActivity('بدء المحاكاة التلقائية للعرض التوضيحي', 'info');
            toggleSimulation();
            setTimeout(startLiveReading, 1000);
        }
    }, 3000);
});

// ===== وظائف مساعدة =====
function formatNumber(num) {
    return new Intl.NumberFormat('ar-SA').format(num);
}

function getCurrentDateTime() {
    return new Date().toLocaleString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// جعل الدوال متاحة globally للاستدعاء من HTML
window.toggleDarkMode = toggleDarkMode;
window.showTab = showTab;
window.startLiveReading = startLiveReading;
window.stopLiveReading = stopLiveReading;
window.resetDemo = resetDemo;
window.toggleSimulation = toggleSimulation;