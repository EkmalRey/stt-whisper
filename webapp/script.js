// Configuration
const API_BASE_URL = '/api'

// DOM elements
const audioFileInput = document.getElementById('audioFile');
const fileLabel = document.querySelector('.file-label');
const fileInfo = document.getElementById('fileInfo');
const modelOptions = document.querySelectorAll('input[name="model"]');
const modelStatusBadges = document.querySelectorAll('.model-status-badge');
const taskTranscribe = document.getElementById('taskTranscribe');
const taskTranslate = document.getElementById('taskTranslate');
const outputOptions = document.querySelectorAll('input[name="output"]');
const transcribeBtn = document.getElementById('transcribeBtn');
const logsSection = document.getElementById('logsSection');
const logsContent = document.getElementById('logsContent');
const logsToggle = document.getElementById('logsToggle');
const resultsSection = document.getElementById('resultsSection');
const resultsText = document.getElementById('resultsText');
const resultsMeta = document.getElementById('resultsMeta');
const errorSection = document.getElementById('errorSection');
const errorMessage = document.getElementById('errorMessage');
const copyBtn = document.getElementById('copyBtn');
const downloadBtn = document.getElementById('downloadBtn');

// State
let currentResults = null;
let currentFilename = '';
let downloadedModels = new Set();
let processingStartTime = null;
let processingTimer = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Whisper AI interface loaded');
    checkBackendStatus();
    checkModelStatus();
    
    // Add initial ready message
    setTimeout(() => {
        addLog('info', 'Upload a file to begin transcription');
    }, 500);
    
    // Set up event listeners
    setupEventListeners();
});

function setupEventListeners() {
    // File input
    audioFileInput.addEventListener('change', handleFileChange);
    
    // Model selection
    modelOptions.forEach(option => {
        option.addEventListener('change', updateModelStatus);
    });
    
    // Transcribe button
    transcribeBtn.addEventListener('click', handleTranscribe);
    
    // Copy and download buttons
    copyBtn.addEventListener('click', handleCopy);
    downloadBtn.addEventListener('click', handleDownload);
    
    // Logs toggle
    logsToggle.addEventListener('click', toggleLogs);
    
    // Drag and drop
    fileLabel.addEventListener('dragover', handleDragOver);
    fileLabel.addEventListener('drop', handleDrop);
    fileLabel.addEventListener('dragleave', handleDragLeave);
}

// File handling
function handleFileChange(e) {
    const file = e.target.files[0];
    if (file) {
        updateFileDisplay(file);
    } else {
        resetFileInput();
    }
}

function updateFileDisplay(file) {
    const fileSize = (file.size / (1024 * 1024)).toFixed(2);
    const fileName = file.name;
    
    fileLabel.classList.add('has-file');
    fileLabel.querySelector('.file-title').textContent = fileName;
    fileLabel.querySelector('.file-subtitle').textContent = `${fileSize} MB`;
    
    fileInfo.innerHTML = `
        <strong>File:</strong> ${fileName}<br>
        <strong>Size:</strong> ${fileSize} MB<br>
        <strong>Type:</strong> ${file.type || 'Unknown'}
    `;
    fileInfo.style.display = 'block';
    
    transcribeBtn.disabled = false;
    currentFilename = fileName;
    
    addLog('info', `File selected: ${fileName} (${fileSize} MB)`);
}

function resetFileInput() {
    fileLabel.classList.remove('has-file');
    fileLabel.querySelector('.file-title').textContent = 'Choose audio or video file';
    fileLabel.querySelector('.file-subtitle').textContent = 'Drag & drop or click to browse';
    fileInfo.style.display = 'none';
    transcribeBtn.disabled = true;
    currentFilename = '';
}

// Drag and drop
function handleDragOver(e) {
    e.preventDefault();
    fileLabel.style.borderColor = 'var(--primary-color)';
    fileLabel.style.background = 'var(--bg-primary)';
}

function handleDragLeave(e) {
    e.preventDefault();
    fileLabel.style.borderColor = '';
    fileLabel.style.background = '';
}

function handleDrop(e) {
    e.preventDefault();
    fileLabel.style.borderColor = '';
    fileLabel.style.background = '';
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        audioFileInput.files = files;
        updateFileDisplay(files[0]);
    }
}

// Backend and model status
async function checkBackendStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/`);
        if (response.ok) {
            addLog('success', 'Backend service connected successfully');
        } else {
            addLog('error', `Backend service error: ${response.status}`);
        }
    } catch (err) {
        addLog('error', 'Backend service is not available. Please ensure it\'s running on port 5004.');
        showError('Cannot connect to the transcription service. Please ensure the backend is running.');
    }
}

async function checkModelStatus() {
    try {
        // Check available models (silent)
        const modelsResponse = await fetch(`${API_BASE_URL}/models`);
        
        // Check downloaded models
        const downloadedResponse = await fetch(`${API_BASE_URL}/models/downloaded`);
        if (downloadedResponse.ok) {
            const downloadedData = await downloadedResponse.json();
            
            // Update our set of downloaded models
            downloadedModels.clear();
            downloadedData.downloaded_models.forEach(model => {
                downloadedModels.add(model.name);
            });
            
            // Update UI (silent initial load)
            updateModelStatus();
        }
    } catch (err) {
        console.warn('Could not fetch model information');
        updateModelStatus();
    }
}

function updateModelStatus() {
    // Update all model status badges
    modelStatusBadges.forEach(badge => {
        const modelName = badge.getAttribute('data-model');
        const isDownloaded = downloadedModels.has(modelName);
        
        if (isDownloaded) {
            badge.textContent = '✅';
            badge.className = 'model-status-badge downloaded';
            badge.title = 'Downloaded and ready to use';
        } else {
            badge.textContent = '⬇️';
            badge.className = 'model-status-badge not-downloaded';
            badge.title = 'Will download on first use';
        }
    });
}

// Logging system
function addLog(type, message) {
    const time = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    
    logEntry.innerHTML = `
        <span class="log-time">${time}</span>
        <span class="log-message">${message}</span>
    `;
    
    logsContent.appendChild(logEntry);
    
    // Show logs section
    logsSection.classList.add('show');
    
    // Auto scroll to bottom
    logsContent.scrollTop = logsContent.scrollHeight;
    
    // Limit log entries
    const logEntries = logsContent.querySelectorAll('.log-entry');
    if (logEntries.length > 20) {
        logEntries[0].remove();
    }
}

function toggleLogs() {
    const content = logsContent;
    if (content.style.display === 'none') {
        content.style.display = 'block';
        logsToggle.textContent = '📋';
    } else {
        content.style.display = 'none';
        logsToggle.textContent = '📋';
    }
}

// Helper function to get selected model
function getSelectedModel() {
    const selectedModel = document.querySelector('input[name="model"]:checked');
    return selectedModel ? selectedModel.value : 'base';
}

// Main transcription function
async function handleTranscribe() {
    const file = audioFileInput.files[0];
    if (!file) {
        showError('Please select an audio file');
        return;
    }

    const modelSize = getSelectedModel();
    const task = getSelectedTask();
    const output = getSelectedOutput();

    try {
        // Reset UI
        hideError();
        hideResults();
        
        // Log consolidated starting information
        addLog('info', `Starting ${task} with ${modelSize} model | Output: ${output}`);
        
        // Start timer
        processingStartTime = Date.now();
        startProcessingTimer();
        
        // Update button state
        transcribeBtn.disabled = true;
        transcribeBtn.querySelector('.btn-text').textContent = 'Processing... (0s)';
        
        await transcribeAudio(file, modelSize, task, output);
    } catch (err) {
        console.error('Transcription error:', err);
        addLog('error', `Transcription failed: ${err.message}`);
        showError(err.message || 'An error occurred during transcription');
    } finally {
        // Stop timer and reset button
        stopProcessingTimer();
        transcribeBtn.disabled = false;
        transcribeBtn.querySelector('.btn-text').textContent = 'Start Processing';
    }
}

async function transcribeAudio(file, modelSize, task, output) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_size', modelSize);
    formData.append('task', task);
    formData.append('output', output);

    try {
        if (!downloadedModels.has(modelSize)) {
            addLog('warning', `Downloading ${modelSize} model... This may take a while.`);
        }
        
        const response = await fetch(`${API_BASE_URL}/transcribe`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
        }

        // Refresh model status from server (in case model was just downloaded)
        await checkModelStatus();
        
        const data = await response.json();
        currentResults = data;
        
        showResults(data, output);
        
    } catch (err) {
        if (err.name === 'TypeError' && err.message.includes('fetch')) {
            throw new Error('Cannot connect to the transcription service. Please ensure the backend is running on port 5004.');
        } else {
            throw err;
        }
    }
}

// Helper functions
function getSelectedTask() {
    return taskTranscribe.checked ? 'transcribe' : 'translate';
}

function getSelectedOutput() {
    const selectedOutput = document.querySelector('input[name="output"]:checked');
    return selectedOutput ? selectedOutput.value : 'text';
}

// Display functions
function showResults(data, outputFormat) {
    resultsSection.classList.add('show');
    
    // Set metadata
    const meta = [];
    if (data.language) meta.push(`Language: ${data.language}`);
    if (data.model_size) meta.push(`Model: ${data.model_size}`);
    if (data.task) meta.push(`Task: ${data.task}`);
    if (data.filename) meta.push(`File: ${data.filename}`);
    if (data.segment_count) meta.push(`Segments: ${data.segment_count}`);
    
    resultsMeta.textContent = meta.join(' • ');
    
    // Format and display results
    let displayText = '';
    
    switch (outputFormat) {
        case 'text':
            displayText = data.text || '';
            break;
            
        case 'json':
            displayText = JSON.stringify(data, null, 2);
            break;
            
        case 'srt':
            displayText = data.srt || '';
            break;
            
        case 'detailed':
            if (data.segments && Array.isArray(data.segments)) {
                displayText = data.segments.map((segment, index) => {
                    const start = formatTime(segment.start);
                    const end = formatTime(segment.end);
                    const duration = (segment.duration || 0).toFixed(2);
                    const confidence = segment.avg_logprob ? Math.exp(segment.avg_logprob).toFixed(3) : 'N/A';
                    
                    return `[${index + 1}] ${start} - ${end} (${duration}s, confidence: ${confidence})
${segment.text.trim()}
`;
                }).join('\n');
            } else {
                displayText = JSON.stringify(data, null, 2);
            }
            break;
            
        default:
            displayText = JSON.stringify(data, null, 2);
    }
    
    resultsText.textContent = displayText;
}

function showError(message) {
    errorSection.classList.add('show');
    errorMessage.textContent = message;
}

function hideError() {
    errorSection.classList.remove('show');
}

function hideResults() {
    resultsSection.classList.remove('show');
}

// Utility functions
function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}

function getFileExtension(outputFormat) {
    const extensions = {
        'text': 'txt',
        'json': 'json',
        'srt': 'srt',
        'detailed': 'txt'
    };
    return extensions[outputFormat] || 'txt';
}

function generateFilename(originalName, outputFormat) {
    const baseName = originalName.replace(/\.[^/.]+$/, '');
    const extension = getFileExtension(outputFormat);
    const task = getSelectedTask();
    return `${baseName}_${task}_${outputFormat}.${extension}`;
}

// Copy functionality
async function handleCopy() {
    const text = resultsText.textContent;
    
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            showToast('✅ Copied to clipboard!');
            addLog('info', 'Results copied to clipboard');
        } else {
            fallbackCopy(text);
        }
    } catch (err) {
        console.error('Failed to copy:', err);
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
        showToast('✅ Copied to clipboard!');
        addLog('info', 'Results copied to clipboard');
    } catch (err) {
        console.error('Fallback copy failed:', err);
        showToast('❌ Copy failed. Please select and copy manually.');
        addLog('error', 'Copy operation failed');
    }
    
    document.body.removeChild(textArea);
}

// Download functionality
function handleDownload() {
    if (!currentResults) return;
    
    const text = resultsText.textContent;
    const outputFormat = getSelectedOutput();
    const filename = generateFilename(currentFilename, outputFormat);
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast(`💾 Downloaded ${filename}`);
    addLog('info', `File downloaded: ${filename}`);
}

// Timer functions
let processingLogEntry = null;

function startProcessingTimer() {
    // Add initial processing log entry
    processingLogEntry = addProcessingLog('Processing...');
    
    processingTimer = setInterval(() => {
        if (processingStartTime) {
            const elapsed = Math.floor((Date.now() - processingStartTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            const timeStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
            
            // Update button text
            const btnText = transcribeBtn.querySelector('.btn-text');
            if (btnText) {
                btnText.textContent = `Processing... (${timeStr})`;
            }
            
            // Update processing log entry
            if (processingLogEntry) {
                const messageSpan = processingLogEntry.querySelector('.log-message');
                if (messageSpan) {
                    messageSpan.textContent = `Processing (${timeStr})`;
                }
            }
        }
    }, 1000);
}

function stopProcessingTimer() {
    if (processingTimer) {
        clearInterval(processingTimer);
        processingTimer = null;
    }
    
    if (processingStartTime) {
        const elapsed = Math.floor((Date.now() - processingStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        const timeStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
        
        // Mark processing log as completed
        if (processingLogEntry) {
            processingLogEntry.className = 'log-entry success';
            const messageSpan = processingLogEntry.querySelector('.log-message');
            if (messageSpan) {
                messageSpan.textContent = `Processing completed in ${timeStr}`;
            }
            processingLogEntry = null;
        }
        
        processingStartTime = null;
    }
}

// Special function for processing logs that can be updated
function addProcessingLog(message) {
    const time = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry info';
    
    logEntry.innerHTML = `
        <span class="log-time">${time}</span>
        <span class="log-message">${message}</span>
    `;
    
    logsContent.appendChild(logEntry);
    
    // Auto scroll to bottom
    logsContent.scrollTop = logsContent.scrollHeight;
    
    return logEntry;
}

// Toast notifications
function showToast(message) {
    // Remove existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--primary-color);
        color: white;
        padding: 12px 24px;
        border-radius: var(--radius-md);
        font-size: 14px;
        font-weight: 500;
        box-shadow: var(--shadow-lg);
        z-index: 1000;
        animation: slideInToast 0.3s ease-out;
    `;
    
    // Add animation styles if not already added
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            @keyframes slideInToast {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOutToast {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOutToast 0.3s ease-in';
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// Main transcription function
async function transcribeAudio(file, modelSize, task, output) {
    showLoading();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_size', modelSize);
    formData.append('task', task);
    formData.append('output', output);

    try {
        const response = await fetch(`${API_BASE_URL}/transcribe`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        currentResults = data;
        
        showResults(data, output);
    } catch (err) {
        if (err.name === 'TypeError' && err.message.includes('fetch')) {
            showError('Cannot connect to the transcription service. Please ensure the backend is running on http://localhost:8000');
        } else {
            showError(err.message);
        }
    }
}

// Display functions
function showLoading() {
    resultsSection.classList.add('show');
    errorSection.classList.remove('show');
    
    transcribeBtn.disabled = true;
    transcribeBtn.querySelector('.btn-text').textContent = 'Processing...';
}

function showResults(data, outputFormat) {
    errorSection.classList.remove('show');
    resultsSection.classList.add('show');
    
    // Reset button
    transcribeBtn.disabled = false;
    transcribeBtn.querySelector('.btn-text').textContent = 'Start Processing';
    
    // Set metadata
    const meta = [];
    if (data.language) meta.push(`Language: ${data.language}`);
    if (data.model_size) meta.push(`Model: ${data.model_size}`);
    if (data.task) meta.push(`Task: ${data.task}`);
    if (data.filename) meta.push(`File: ${data.filename}`);
    if (data.segment_count) meta.push(`Segments: ${data.segment_count}`);
    
    resultsMeta.textContent = meta.join(' | ');
    
    // Format and display results based on output type
    let displayText = '';
    
    switch (outputFormat) {
        case 'text':
            displayText = data.text || '';
            break;
            
        case 'json':
            displayText = JSON.stringify(data, null, 2);
            break;
            
        case 'srt':
            displayText = data.srt || '';
            break;
            
        case 'detailed':
            if (data.segments && Array.isArray(data.segments)) {
                displayText = data.segments.map((segment, index) => {
                    const start = formatTime(segment.start);
                    const end = formatTime(segment.end);
                    const duration = (segment.duration || 0).toFixed(2);
                    const confidence = segment.avg_logprob ? Math.exp(segment.avg_logprob).toFixed(3) : 'N/A';
                    
                    return `[${index + 1}] ${start} - ${end} (${duration}s, confidence: ${confidence})\n${segment.text.trim()}\n`;
                }).join('\n');
            } else {
                displayText = JSON.stringify(data, null, 2);
            }
            break;
            
        default:
            displayText = JSON.stringify(data, null, 2);
    }
    
    resultsText.textContent = displayText;
}

function showError(message) {
    resultsSection.classList.remove('show');
    errorSection.classList.add('show');
    
    errorMessage.textContent = message;
    
    // Reset button
    transcribeBtn.disabled = false;
    transcribeBtn.querySelector('.btn-text').textContent = 'Start Processing';
}

// Utility functions
function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}

function getFileExtension(outputFormat) {
    const extensions = {
        'text': 'txt',
        'json': 'json',
        'srt': 'srt',
        'detailed': 'txt'
    };
    return extensions[outputFormat] || 'txt';
}

function generateFilename(originalName, outputFormat) {
    const baseName = originalName.replace(/\.[^/.]+$/, '');
    const extension = getFileExtension(outputFormat);
    return `${baseName}_transcription.${extension}`;
}

// Copy button functionality
copyBtn.addEventListener('click', function() {
    const text = resultsText.textContent;
    
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy:', err);
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
});

function fallbackCopy(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
        showToast('Copied to clipboard!');
    } catch (err) {
        console.error('Fallback copy failed:', err);
        showToast('Copy failed. Please select and copy manually.');
    }
    
    document.body.removeChild(textArea);
}

// Download button functionality
downloadBtn.addEventListener('click', function() {
    if (!currentResults) return;
    
    const text = resultsText.textContent;
    const outputFormat = outputSelect.value;
    const filename = generateFilename(currentFilename, outputFormat);
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast(`Downloaded ${filename}`);
});

// Toast notification
function showToast(message) {
    // Create toast element
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 12px 24px;
        border-radius: 6px;
        font-size: 14px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Add animation styles if not already added
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Whisper Transcription Service loaded');
    
    // Check if backend is available
    fetch(`${API_BASE_URL}/`)
        .then(response => {
            if (response.ok) {
                console.log('Backend service is available');
            } else {
                console.warn('Backend service responded with error:', response.status);
            }
        })
        .catch(err => {
            console.warn('Backend service is not available:', err.message);
            showToast('⚠️ Backend service is not available. Please start the backend service.');
        });
});
