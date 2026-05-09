// Popup script - Extension popup'ını kontrol eder

let isActive = false;
let settings = {
    showOriginal: true,
    fontSize: 'normal',
    highContrast: false,
    sourceLang: 'en',
    targetLang: 'tr'
};

// DOM elements
const micButton = document.getElementById('micButton');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const sourceLang = document.getElementById('sourceLang');
const targetLang = document.getElementById('targetLang');
const swapBtn = document.getElementById('swapBtn');
const showOriginalToggle = document.getElementById('showOriginalToggle');
const largeTextToggle = document.getElementById('largeTextToggle');
const highContrastToggle = document.getElementById('highContrastToggle');
const warning = document.getElementById('warning');

// Ayarları yükle
chrome.storage.local.get(['settings', 'isActive'], (result) => {
    if (result.settings) {
        settings = result.settings;
        applySettingsToUI();
    }
    if (result.isActive) {
        isActive = result.isActive;
        updateUI();
    }
});

// UI'dan ayarları uygula
function applySettingsToUI() {
    sourceLang.value = settings.sourceLang;
    targetLang.value = settings.targetLang;
    
    if (settings.showOriginal) {
        showOriginalToggle.classList.add('active');
    }
    
    if (settings.fontSize === 'large') {
        largeTextToggle.classList.add('active');
    }
    
    if (settings.highContrast) {
        highContrastToggle.classList.add('active');
    }
}

// Ayarları kaydet
function saveSettings() {
    chrome.storage.local.set({ settings: settings });
}

// UI'ı güncelle
function updateUI() {
    if (isActive) {
        micButton.classList.remove('inactive');
        micButton.classList.add('active');
        statusDot.classList.add('active');
        statusText.textContent = 'Dinleniyor...';
    } else {
        micButton.classList.remove('active');
        micButton.classList.add('inactive');
        statusDot.classList.remove('active');
        statusText.textContent = 'Durduruldu';
    }
}

// Aktif sekmeye mesaj gönder
async function sendMessageToActiveTab(message) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
        try {
            const response = await chrome.tabs.sendMessage(tab.id, message);
            return response;
        } catch (error) {
            console.error('Mesaj gönderilemedi:', error);
            warning.style.display = 'block';
            warning.textContent = '⚠️ Sayfayı yenileyip tekrar deneyin!';
            return null;
        }
    }
}

// Mikrofon toggle
micButton.addEventListener('click', async () => {
    if (isActive) {
        // Durdur
        await sendMessageToActiveTab({ action: 'stop' });
        isActive = false;
        chrome.storage.local.set({ isActive: false });
        updateUI();
    } else {
        // Başlat
        await sendMessageToActiveTab({ 
            action: 'start',
            settings: settings
        });
        isActive = true;
        chrome.storage.local.set({ isActive: true });
        updateUI();
        warning.style.display = 'none';
    }
});

// Dil değiştir
swapBtn.addEventListener('click', () => {
    const temp = sourceLang.value;
    sourceLang.value = targetLang.value;
    targetLang.value = temp;
    
    settings.sourceLang = sourceLang.value;
    settings.targetLang = targetLang.value;
    saveSettings();
    
    if (isActive) {
        sendMessageToActiveTab({ 
            action: 'updateSettings',
            settings: settings
        });
    }
});

// Dil seçimi değiştiğinde
sourceLang.addEventListener('change', () => {
    settings.sourceLang = sourceLang.value;
    saveSettings();
    if (isActive) {
        sendMessageToActiveTab({ 
            action: 'updateSettings',
            settings: settings
        });
    }
});

targetLang.addEventListener('change', () => {
    settings.targetLang = targetLang.value;
    saveSettings();
    if (isActive) {
        sendMessageToActiveTab({ 
            action: 'updateSettings',
            settings: settings
        });
    }
});

// Orijinal göster toggle
showOriginalToggle.addEventListener('click', () => {
    showOriginalToggle.classList.toggle('active');
    settings.showOriginal = showOriginalToggle.classList.contains('active');
    saveSettings();
    if (isActive) {
        sendMessageToActiveTab({ 
            action: 'updateSettings',
            settings: settings
        });
    }
});

// Büyük yazı toggle
largeTextToggle.addEventListener('click', () => {
    largeTextToggle.classList.toggle('active');
    settings.fontSize = largeTextToggle.classList.contains('active') ? 'large' : 'normal';
    saveSettings();
    if (isActive) {
        sendMessageToActiveTab({ 
            action: 'updateSettings',
            settings: settings
        });
    }
});

// Yüksek kontrast toggle
highContrastToggle.addEventListener('click', () => {
    highContrastToggle.classList.toggle('active');
    settings.highContrast = highContrastToggle.classList.contains('active');
    saveSettings();
    if (isActive) {
        sendMessageToActiveTab({ 
            action: 'updateSettings',
            settings: settings
        });
    }
});

console.log('✅ Popup yüklendi');
