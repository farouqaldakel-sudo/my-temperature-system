// ===== نظام الرسوم البيانية المتقدم =====

let chartData = {
    temperatures: [],
    timestamps: [],
    maxDataPoints: 20
};

// ===== الرسم البياني الأساسي =====
function updateTempChart() {
    const chartContainer = document.getElementById('tempChart');
    if (!chartContainer) return;
    
    chartContainer.innerHTML = '';
    
    if (temperatureReadings.length === 0) {
        // عرض رسالة عندما لا توجد بيانات
        const noDataMessage = document.createElement('div');
        noDataMessage.style.display = 'flex';
        noDataMessage.style.alignItems = 'center';
        noDataMessage.style.justifyContent = 'center';
        noDataMessage.style.height = '100%';
        noDataMessage.style.color = 'var(--gray-500)';
        noDataMessage.style.fontSize = '1.1rem';
        noDataMessage.innerHTML = `
            <div style="text-align: center;">
                <i class="fas fa-chart-line" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                <div>لا توجد بيانات للعرض</div>
                <div style="font-size: 0.9rem; margin-top: 5px;">ابدأ المراقبة لرؤية البيانات</div>
            </div>
        `;
        chartContainer.appendChild(noDataMessage);
        return;
    }
    
    // تحديث بيانات الرسم البياني
    updateChartData();
    
    // إعداد بيانات الرسم البياني
    const displayData = chartData.temperatures.slice(-chartData.maxDataPoints);
    const maxTemp = Math.max(...displayData);
    const minTemp = Math.min(...displayData);
    const range = Math.max(1, maxTemp - minTemp);
    
    // إنشاء أشرطة الرسم البياني
    displayData.forEach((temp, index) => {
        const barHeight = ((temp - minTemp) / range) * 100;
        const bar = document.createElement('div');
        bar.className = 'temp-bar';
        bar.style.height = `${barHeight}%`;
        bar.title = `${temp.toFixed(1)}°C - ${chartData.timestamps[index]}`;
        
        // تلوين الأشرطة بناءً على درجة الحرارة
        if (temp < 20) {
            bar.style.background = 'linear-gradient(to top, #4a76c4, #2c5aa0)';
        } else if (temp < 30) {
            bar.style.background = 'linear-gradient(to top, #34c759, #28a745)';
        } else {
            bar.style.background = 'linear-gradient(to top, #ff6b6b, #dc3545)';
        }
        
        // تأثير التلميح
        bar.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.1)';
            this.style.zIndex = '10';
        });
        
        bar.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1)';
            this.style.zIndex = '1';
        });
        
        chartContainer.appendChild(bar);
    });
    
    // إضافة التسميات
    addChartLabels(minTemp, maxTemp);
}

function updateChartData() {
    // تحديث بيانات الرسم البياني من temperatureReadings
    chartData.temperatures = [...temperatureReadings];
    chartData.timestamps = temperatureReadings.map((_, index) => {
        const now = new Date();
        now.setSeconds(now.getSeconds() - (temperatureReadings.length - index - 1));
        return now.toLocaleTimeString('ar-SA', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        });
    });
}

function addChartLabels(minTemp, maxTemp) {
    const chartContainer = document.getElementById('tempChart');
    
    // إضافة تسميات المحور Y
    const yAxisLabels = document.createElement('div');
    yAxisLabels.style.position = 'absolute';
    yAxisLabels.style.left = '0';
    yAxisLabels.style.top = '0';
    yAxisLabels.style.bottom = '0';
    yAxisLabels.style.width = '40px';
    yAxisLabels.style.display = 'flex';
    yAxisLabels.style.flexDirection = 'column';
    yAxisLabels.style.justifyContent = 'space-between';
    yAxisLabels.style.padding = '10px 5px';
    yAxisLabels.style.fontSize = '0.8rem';
    yAxisLabels.style.color = 'var(--gray-600)';
    
    const labels = [
        `${maxTemp.toFixed(1)}°C`,
        `${((maxTemp + minTemp) / 2).toFixed(1)}°C`,
        `${minTemp.toFixed(1)}°C`
    ];
    
    labels.forEach(label => {
        const labelElement = document.createElement('div');
        labelElement.textContent = label;
        labelElement.style.textAlign = 'center';
        yAxisLabels.appendChild(labelElement);
    });
    
    chartContainer.appendChild(yAxisLabels);
    
    // إضافة عنوان الرسم البياني
    const chartTitle = document.createElement('div');
    chartTitle.style.position = 'absolute';
    chartTitle.style.top = '10px';
    chartTitle.style.left = '50%';
    chartTitle.style.transform = 'translateX(-50%)';
    chartTitle.style.color = 'var(--primary)';
    chartTitle.style.fontWeight = '600';
    chartTitle.style.fontSize = '1rem';
    chartTitle.textContent = 'تغير درجة الحرارة مع الزمن';
    chartContainer.appendChild(chartTitle);
}

// ===== رسم بياني متقدم (خطي) =====
function createAdvancedChart() {
    const advancedChartContainer = document.createElement('div');
    advancedChartContainer.id = 'advancedChart';
    advancedChartContainer.style.height = '300px';
    advancedChartContainer.style.margin = '20px 0';
    advancedChartContainer.style.position = 'relative';
    advancedChartContainer.style.background = 'var(--gray-100)';
    advancedChartContainer.style.borderRadius = '8px';
    advancedChartContainer.style.border = '1px solid var(--gray-200)';
    advancedChartContainer.style.padding = '20px';
    
    document.querySelector('.interactive-demo').appendChild(advancedChartContainer);
    updateAdvancedChart();
}

function updateAdvancedChart() {
    const chartContainer = document.getElementById('advancedChart');
    if (!chartContainer || temperatureReadings.length < 2) return;
    
    chartContainer.innerHTML = '';
    
    const width = chartContainer.clientWidth - 40;
    const height = chartContainer.clientHeight - 40;
    const data = temperatureReadings.slice(-30); // آخر 30 نقطة
    
    const maxTemp = Math.max(...data);
    const minTemp = Math.min(...data);
    const range = Math.max(1, maxTemp - minTemp);
    
    // إنشاء عنصر SVG للرسم البياني الخطي
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    
    // رسم الخط
    const points = data.map((temp, index) => {
        const x = (index / (data.length - 1)) * (width - 40) + 20;
        const y = height - 20 - ((temp - minTemp) / range) * (height - 40);
        return `${x},${y}`;
    }).join(' ');
    
    const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    polyline.setAttribute('points', points);
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', 'var(--primary)');
    polyline.setAttribute('stroke-width', '3');
    polyline.setAttribute('stroke-linecap', 'round');
    polyline.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(polyline);
    
    // إضافة النقاط
    data.forEach((temp, index) => {
        const x = (index / (data.length - 1)) * (width - 40) + 20;
        const y = height - 20 - ((temp - minTemp) / range) * (height - 40);
        
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', x);
        circle.setAttribute('cy', y);
        circle.setAttribute('r', '4');
        circle.setAttribute('fill', 'var(--primary)');
        circle.setAttribute('stroke', 'white');
        circle.setAttribute('stroke-width', '2');
        
        // تأثير التلميح
        circle.addEventListener('mouseenter', function() {
            this.setAttribute('r', '6');
            showTooltip(temp, x, y);
        });
        
        circle.addEventListener('mouseleave', function() {
            this.setAttribute('r', '4');
            hideTooltip();
        });
        
        svg.appendChild(circle);
    });
    
    chartContainer.appendChild(svg);
    
    // إضافة الشبكة والتسميات
    addAdvancedChartLabels(chartContainer, width, height, minTemp, maxTemp);
}

function showTooltip(temp, x, y) {
    let tooltip = document.getElementById('chartTooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'chartTooltip';
        tooltip.style.position = 'absolute';
        tooltip.style.background = 'var(--gray-800)';
        tooltip.style.color = 'white';
        tooltip.style.padding = '8px 12px';
        tooltip.style.borderRadius = '4px';
        tooltip.style.fontSize = '0.9rem';
        tooltip.style.pointerEvents = 'none';
        tooltip.style.zIndex = '1000';
        tooltip.style.boxShadow = 'var(--shadow-lg)';
        document.body.appendChild(tooltip);
    }
    
    tooltip.innerHTML = `${temp.toFixed(1)}°C`;
    tooltip.style.left = `${x + 10}px`;
    tooltip.style.top = `${y - 30}px`;
    tooltip.style.display = 'block';
}

function hideTooltip() {
    const tooltip = document.getElementById('chartTooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
}

function addAdvancedChartLabels(container, width, height, minTemp, maxTemp) {
    // إضافة تسميات المحور Y
    const yAxis = document.createElement('div');
    yAxis.style.position = 'absolute';
    yAxis.style.left = '10px';
    yAxis.style.top = '20px';
    yAxis.style.bottom = '20px';
    yAxis.style.width = '40px';
    yAxis.style.display = 'flex';
    yAxis.style.flexDirection = 'column';
    yAxis.style.justifyContent = 'space-between';
    yAxis.style.fontSize = '0.8rem';
    yAxis.style.color = 'var(--gray-600)';
    
    [maxTemp, (maxTemp + minTemp) / 2, minTemp].forEach(temp => {
        const label = document.createElement('div');
        label.textContent = `${temp.toFixed(1)}°C`;
        label.style.textAlign = 'center';
        yAxis.appendChild(label);
    });
    
    container.appendChild(yAxis);
    
    // إضافة تسميات المحور X
    const xAxis = document.createElement('div');
    xAxis.style.position = 'absolute';
    xAxis.style.left = '60px';
    xAxis.style.right = '20px';
    xAxis.style.bottom = '0';
    xAxis.style.height = '20px';
    xAxis.style.display = 'flex';
    xAxis.style.justifyContent = 'space-between';
    xAxis.style.fontSize = '0.7rem';
    xAxis.style.color = 'var(--gray-600)';
    
    const now = new Date();
    const labels = [
        new Date(now.getTime() - 240000).toLocaleTimeString('ar-SA', { minute: '2-digit', second: '2-digit' }),
        new Date(now.getTime() - 160000).toLocaleTimeString('ar-SA', { minute: '2-digit', second: '2-digit' }),
        new Date(now.getTime() - 80000).toLocaleTimeString('ar-SA', { minute: '2-digit', second: '2-digit' }),
        now.toLocaleTimeString('ar-SA', { minute: '2-digit', second: '2-digit' })
    ];
    
    labels.forEach(label => {
        const labelElement = document.createElement('div');
        labelElement.textContent = label;
        xAxis.appendChild(labelElement);
    });
    
    container.appendChild(xAxis);
}

// ===== تحليلات إحصائية =====
function generateStatistics() {
    if (temperatureReadings.length === 0) {
        return {
            count: 0,
            average: 0,
            median: 0,
            mode: 0,
            range: 0,
            standardDeviation: 0,
            trend: 'stable'
        };
    }
    
    const sorted = [...temperatureReadings].sort((a, b) => a - b);
    const average = temperatureReadings.reduce((a, b) => a + b, 0) / temperatureReadings.length;
    
    // الوسيط
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    
    // المنوال (القيمة الأكثر تكراراً)
    const frequency = {};
    let maxFreq = 0;
    let mode = sorted[0];
    
    sorted.forEach(temp => {
        frequency[temp] = (frequency[temp] || 0) + 1;
        if (frequency[temp] > maxFreq) {
            maxFreq = frequency[temp];
            mode = temp;
        }
    });
    
    // الانحراف المعياري
    const squareDiffs = temperatureReadings.map(temp => Math.pow(temp - average, 2));
    const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / temperatureReadings.length;
    const standardDeviation = Math.sqrt(avgSquareDiff);
    
    // اتجاه البيانات
    let trend = 'stable';
    if (temperatureReadings.length > 1) {
        const firstHalf = temperatureReadings.slice(0, Math.floor(temperatureReadings.length / 2));
        const secondHalf = temperatureReadings.slice(Math.floor(temperatureReadings.length / 2));
        const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
        
        if (secondAvg > firstAvg + 0.5) trend = 'rising';
        else if (secondAvg < firstAvg - 0.5) trend = 'falling';
    }
    
    return {
        count: temperatureReadings.length,
        average: Number(average.toFixed(2)),
        median: Number(median.toFixed(2)),
        mode: Number(mode.toFixed(2)),
        range: Number((Math.max(...temperatureReadings) - Math.min(...temperatureReadings)).toFixed(2)),
        standardDeviation: Number(standardDeviation.toFixed(2)),
        trend: trend
    };
}

function displayStatistics() {
    const stats = generateStatistics();
    const statsHtml = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0;">
            <div class="data-card">
                <div class="data-value">${stats.count}</div>
                <div class="data-label">عدد القراءات</div>
            </div>
            <div class="data-card">
                <div class="data-value">${stats.average}°C</div>
                <div class="data-label">المتوسط الحسابي</div>
            </div>
            <div class="data-card">
                <div class="data-value">${stats.median}°C</div>
                <div class="data-label">الوسيط</div>
            </div>
            <div class="data-card">
                <div class="data-value">${stats.mode}°C</div>
                <div class="data-label">القيمة الأكثر تكراراً</div>
            </div>
            <div class="data-card">
                <div class="data-value">${stats.range}°C</div>
                <div class="data-label">مدى التغير</div>
            </div>
            <div class="data-card">
                <div class="data-value">${stats.standardDeviation}</div>
                <div class="data-label">الانحراف المعياري</div>
            </div>
        </div>
        <div style="text-align: center; margin: 15px 0;">
            <span class="status-indicator ${stats.trend === 'rising' ? 'connected' : stats.trend === 'falling' ? 'disconnected' : ''}">
                <i class="fas fa-${stats.trend === 'rising' ? 'arrow-up' : stats.trend === 'falling' ? 'arrow-down' : 'minus'}"></i>
                اتجاه البيانات: ${stats.trend === 'rising' ? 'تصاعدي' : stats.trend === 'falling' ? 'تنازلي' : 'مستقر'}
            </span>
        </div>
    `;
    
    return statsHtml;
}

// جعل الدوال متاحة globally
window.updateTempChart = updateTempChart;
window.createAdvancedChart = createAdvancedChart;
window.updateAdvancedChart = updateAdvancedChart;
window.displayStatistics = displayStatistics;

// التهيئة التلقائية
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        // إنشاء الرسم البياني المتقدم إذا كان في وضع العرض التوضيحي
        if (document.getElementById('demo') && document.querySelector('.interactive-demo')) {
            createAdvancedChart();
        }
    }, 2000);
});