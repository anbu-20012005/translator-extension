document.addEventListener('DOMContentLoaded', () => {
    const langSelect = document.getElementById('targetLang');
    const colorInput = document.getElementById('themeColor');
    const saveButton = document.getElementById('saveButton');
    const statusDiv = document.getElementById('status');
    const colorModal = document.getElementById('colorModal');
    const colorPreview = document.getElementById('colorPreview');
    const confirmColorBtn = document.getElementById('confirmColor');
    const cancelColorBtn = document.getElementById('cancelColor');

    let selectedColor = '#007bff';
    let tempColor = '';

    // Load saved settings
    chrome.storage.sync.get(['targetLang', 'themeColor'], (data) => {
        langSelect.value = data.targetLang || 'English'; 
        selectedColor = data.themeColor || '#007bff';
        colorInput.value = selectedColor;
    });

    // Add hover effect to form groups
    const formGroups = document.querySelectorAll('.form-group');
    formGroups.forEach(group => {
        group.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.02)';
        });
        
        group.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1)';
        });
    });

    // Color input change - show modal
    colorInput.addEventListener('change', (e) => {
        tempColor = e.target.value;
        colorPreview.style.backgroundColor = tempColor;
        colorModal.classList.add('active');
    });

    // Confirm color selection
    confirmColorBtn.addEventListener('click', () => {
        selectedColor = tempColor;
        colorModal.classList.remove('active');
        
        // Add a subtle success animation to the color input
        const colorWrapper = colorInput.parentElement;
        colorWrapper.style.transform = 'scale(1.05)';
        setTimeout(() => {
            colorWrapper.style.transform = 'scale(1)';
        }, 300);
    });

    // Cancel color selection
    cancelColorBtn.addEventListener('click', () => {
        colorInput.value = selectedColor; // Revert to previous color
        colorModal.classList.remove('active');
    });

    // Close modal when clicking outside
    colorModal.addEventListener('click', (e) => {
        if (e.target === colorModal) {
            colorInput.value = selectedColor; // Revert to previous color
            colorModal.classList.remove('active');
        }
    });

    // Save settings and close popup
    saveButton.addEventListener('click', () => {
        const targetLang = langSelect.value;
        const themeColor = selectedColor;

        chrome.storage.sync.set({ targetLang, themeColor }, () => {
            // Show success message
            statusDiv.style.display = 'block';
            
            // Add pulse animation to save button
            saveButton.style.transform = 'scale(0.95)';
            setTimeout(() => {
                saveButton.style.transform = 'scale(1)';
            }, 100);
            
            // Close popup after 800ms
            setTimeout(() => {
                window.close();
            }, 800);
        });
    });

    // Add floating animation on select focus
    langSelect.addEventListener('focus', () => {
        langSelect.style.transform = 'translateY(-3px) scale(1.02)';
    });

    langSelect.addEventListener('blur', () => {
        langSelect.style.transform = 'translateY(0) scale(1)';
    });

    // Add ripple effect on button click
    saveButton.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.classList.add('ripple');
        
        this.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    });
});