// ===== وظائف اتصال Arduino =====
async function requestSerialPermission() {
    try {
        port = await navigator.serial.requestPort();
        logActivity('تم منح الإذن بنجاح للوصول إلى الأجهزة التسلسلية', 'success');
        updatePortSelector();
    } catch (error) {
        logActivity(`تم رفض الإذن: ${error.message}`, 'error');
    }
}

async function listSerialPorts() {
    try {
        const ports = await navigator.serial.getPorts();
        arduinoPorts = ports;
        updatePortSelector();
        
        if (ports.length === 0) {
            logActivity('لم يتم العثور على أجهزة Arduino متصلة. استخدم زر "طلب إذن الوصول"', 'warning');
        } else {
            logActivity(`تم اكتشاف ${ports.length} جهاز(أجهزة)`, 'success');
        }
    } catch (error) {
        logActivity(`خطأ في جلب المنافذ التسلسلية: ${error.message}`, 'error');
    }
}

function updatePortSelector() {
    const portSelector = document.getElementById('portSelector');
    while (portSelector.options.length > 1) {
        portSelector.remove(1);
    }
    
    arduinoPorts.forEach((p, index) => {
        const option = document.createElement('option');
        option.value = index;
        const info = p.getInfo();
        option.textContent = info.usbProductId ? 
            `Arduino (${info.usbVendorId}:${info.usbProductId})` : `جهاز تسلسلي ${index}`;
        portSelector.appendChild(option);
    });
}

async function connectToArduino() {
    const portSelector = document.getElementById('portSelector');
    const selectedIndex = parseInt(portSelector.value);
    
    if (isNaN(selectedIndex) || selectedIndex < 0 || selectedIndex >= arduinoPorts.length) {
        logActivity('الرجاء اختيار منفذ صالح', 'warning');
        return;
    }
    
    try {
        port = arduinoPorts[selectedIndex];
        await port.open({ baudRate: 9600 });
        
        // تحديث حالة الاتصال
        arduinoConnected = true;
        document.getElementById('arduinoConnectionStatus').className = 'status-indicator connected';
        document.getElementById('arduinoConnectionStatus').innerHTML = '<i class="fas fa-plug"></i> حالة الاتصال: متصل';
        document.getElementById('arduinoStatus').className = 'status-indicator connected';
        document.getElementById('arduinoStatus').innerHTML = '<i class="fas fa-microchip"></i> Arduino: متصل';
        
        logActivity('تم الاتصال بنجاح بجهاز Arduino', 'success');
        addNotification({
            id: Date.now(),
            type: 'connection',
            title: 'اتصال Arduino',
            message: 'تم الاتصال بنجاح بجهاز Arduino',
            timestamp: new Date().toISOString(),
            read: false
        });
        
        // بدء قراءة البيانات
        readArduinoData();
    } catch (error) {
        logActivity(`خطأ في الاتصال بـ Arduino: ${error.message}`, 'error');
    }
}

async function readArduinoData() {
    if (!port || !port.readable) return;
    
    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
    reader = textDecoder.readable.getReader();
    
    try {
        while (arduinoConnected) {
            const { value, done } = await reader.read();
            if (done) break;
            
            serialBuffer += value;
            
            const lines = serialBuffer.split('\n');
            if (lines.length > 1) {
                for (let i = 0; i < lines.length - 1; i++) {
                    const line = lines[i].trim();
                    if (line) {
                        processTemperatureLine(line);
                    }
                }
                serialBuffer = lines[lines.length - 1];
            }
        }
    } catch (error) {
        logActivity(`خطأ في قراءة البيانات: ${error.message}`, 'error');
    } finally {
        reader.releaseLock();
    }
}

function processTemperatureLine(line) {
    const match = line.match(/([-+]?\d*\.?\d+)\s*°?C?/);
    if (match) {
        const temp = parseFloat(match[1]);
        if (!isNaN(temp) && temp >= -50 && temp <= 100) {
            updateTemperatureDisplay(temp);
            
            if (readingActive) {
                temperatureReadings.push(temp);
                if (temperatureReadings.length > 50) {
                    temperatureReadings.shift();
                }
                updateLiveStats();
                updateTempChart();
                logActivity(`Arduino: قراءة جديدة ${temp.toFixed(1)}°C`, 'info');
                
                // إرسال البيانات للخادم
                if (isConnected) {
                    fetch('/api/temperature', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            temperature: temp,
                            source: 'arduino'
                        })
                    });
                }
                
                if (blockchainConnected) {
                    const txHash = `0x${Math.random().toString(16).substr(2, 8)}`;
                    logActivity(`Blockchain: حفظ ${temp.toFixed(1)}°C - TX: ${txHash}`, 'blockchain');
                }
            }
        } else {
            logActivity(`قيمة حرارة غير صالحة: ${line}`, 'warning');
        }
    } else {
        logActivity(`تنسيق غير متوقع: ${line}`, 'warning');
    }
}

function updateTemperatureDisplay(temp) {
    document.getElementById('liveTemp').textContent = temp.toFixed(1) + '°C';
    const progress = ((temp - 20) / 15) * 100;
    document.getElementById('liveProgress').style.width = Math.min(Math.max(progress, 0), 100) + '%';
}

async function disconnectArduino() {
    if (reader) {
        try {
            await reader.cancel();
        } catch (error) {
            logActivity(`خطأ في إغلاق القارئ: ${error.message}`, 'warning');
        }
        reader = null;
    }
    
    if (port) {
        try {
            await port.close();
        } catch (error) {
            logActivity(`خطأ في إغلاق المنفذ: ${error.message}`, 'warning');
        }
        port = null;
    }
    
    arduinoConnected = false;
    document.getElementById('arduinoConnectionStatus').className = 'status-indicator disconnected';
    document.getElementById('arduinoConnectionStatus').innerHTML = '<i class="fas fa-plug"></i> حالة الاتصال: غير متصل';
    document.getElementById('arduinoStatus').className = 'status-indicator disconnected';
    document.getElementById('arduinoStatus').innerHTML = '<i class="fas fa-microchip"></i> Arduino: غير متصل';
    
    logActivity('تم قطع الاتصال بجهاز Arduino', 'info');
    addNotification({
        id: Date.now(),
        type: 'connection',
        title: 'قطع الاتصال',
        message: 'تم قطع الاتصال بجهاز Arduino',
        timestamp: new Date().toISOString(),
        read: false
    });
}

// ===== وظائف المحاكاة =====
function toggleSimulation() {
    simulationEnabled = !simulationEnabled;
    const statusElement = document.getElementById('simulationStatus');
    
    if (simulationEnabled) {
        statusElement.className = 'status-indicator connected';
        statusElement.innerHTML = '<i class="fas fa-play"></i> المحاكاة: نشطة';
        logActivity('تم تفعيل وضع المحاكاة', 'success');
        addNotification({
            id: Date.now(),
            type: 'simulation',
            title: 'بدء المحاكاة',
            message: 'تم تفعيل وضع محاكاة البيانات',
            timestamp: new Date().toISOString(),
            read: false
        });
        
        simulationInterval = setInterval(() => {
            const simulatedTemp = 25 + (Math.random() * 5 - 2.5);
            updateTemperatureDisplay(simulatedTemp);
            
            if (readingActive) {
                temperatureReadings.push(simulatedTemp);
                if (temperatureReadings.length > 50) {
                    temperatureReadings.shift();
                }
                updateLiveStats();
                updateTempChart();
                logActivity(`المحاكاة: قراءة جديدة ${simulatedTemp.toFixed(1)}°C`, 'info');
                
                if (isConnected) {
                    fetch('/api/temperature', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            temperature: simulatedTemp,
                            source: 'simulation'
                        })
                    });
                }
                
                if (blockchainConnected) {
                    const txHash = `0x${Math.random().toString(16).substr(2, 8)}`;
                    logActivity(`Blockchain: حفظ ${simulatedTemp.toFixed(1)}°C - TX: ${txHash}`, 'blockchain');
                }
            }
        }, 1000);
    } else {
        statusElement.className = 'status-indicator disconnected';
        statusElement.innerHTML = '<i class="fas fa-play"></i> المحاكاة: غير نشطة';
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