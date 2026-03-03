document.addEventListener('DOMContentLoaded', function() {
    const analyzeBtn = document.getElementById('analyzeBtn');
    const textInput = document.getElementById('textInput');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const resultsSection = document.getElementById('resultsSection');
    const compareBtn = document.getElementById('compareBtn');
    
    // Sentiment colors mapping
    const sentimentColors = {
        'Positive': '#28a745',
        'Negative': '#dc3545',
        'Neutral': '#ffc107',
        'Sarcastic': '#17a2b8'
    };
    
    // Analyze button click
    analyzeBtn.addEventListener('click', analyzeSentiment);
    
    // Compare button click
    if (compareBtn) {
        compareBtn.addEventListener('click', function() {
            const currentModel = document.querySelector('input[name="modelVersion"]:checked').value;
            const otherModel = currentModel === 'simple' ? 'bidirectional' : 'simple';
            document.getElementById(otherModel).click();
            analyzeSentiment();
        });
    }
    
    // Example buttons
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            textInput.value = this.dataset.text;
            analyzeSentiment();
        });
    });
    
    // Enter key with Ctrl for submission
    textInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.ctrlKey) {
            analyzeSentiment();
        }
    });
    
    function analyzeSentiment() {
        const text = textInput.value.trim();
        if (!text) {
            alert('Please enter some text to analyze');
            return;
        }
        
        const modelVersion = document.querySelector('input[name="modelVersion"]:checked').value;
        
        // Show loading spinner
        loadingSpinner.classList.remove('d-none');
        resultsSection.classList.add('d-none');
        
        // Prepare form data
        const formData = new FormData();
        formData.append('text', text);
        formData.append('model_version', modelVersion);
        
        // Send request
        fetch('/analyze', {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            loadingSpinner.classList.add('d-none');
            
            if (data.success) {
                displayResults(data);
            } else {
                alert('Error: ' + data.error);
            }
        })
        .catch(error => {
            loadingSpinner.classList.add('d-none');
            alert('Error: ' + error);
        });
    }
    
    function displayResults(data) {
        // Update text
        document.getElementById('inputText').textContent = data.text;
        
        // Update sentiment box
        const sentimentBox = document.getElementById('sentimentBox');
        sentimentBox.className = `sentiment-result p-3 rounded mb-3 text-center ${data.sentiment}`;
        document.getElementById('sentimentLabel').textContent = data.sentiment;
        document.getElementById('confidenceLabel').textContent = `Confidence: ${data.confidence}`;
        
        // Update model info
        document.getElementById('modelInfo').innerHTML = `
            <i class="fas fa-robot me-2"></i>
            Analyzed using: <strong>${data.model_used}</strong>
        `;
        
        // Update probability bars
        displayProbabilityBars(data.probabilities);
        
        // Show results section with animation
        resultsSection.classList.remove('d-none');
        resultsSection.classList.add('fade-in');
    }
    
    function displayProbabilityBars(probabilities) {
        const container = document.getElementById('probabilityBars');
        container.innerHTML = '';
        
        // Sort by probability
        const sorted = Object.entries(probabilities)
            .sort((a, b) => b[1] - a[1]);
        
        sorted.forEach(([sentiment, probability]) => {
            const percentage = (probability * 100).toFixed(1);
            const bar = document.createElement('div');
            bar.className = 'probability-bar';
            bar.innerHTML = `
                <div class="label">
                    <span>${sentiment}</span>
                    <span class="fw-bold">${percentage}%</span>
                </div>
                <div class="bar-container">
                    <div class="bar" style="width: ${percentage}%; background-color: ${sentimentColors[sentiment] || '#007bff'}"></div>
                </div>
            `;
            container.appendChild(bar);
        });
    }
});