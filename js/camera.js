// Camera Module - Handles photo capture using the Camera API

// Convert file to base64 string for storage
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }

    const reader = new FileReader();
    
    reader.onload = () => {
      resolve(reader.result);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
}

// Validate image file
function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected' };
  }

  if (!file.type.startsWith('image/')) {
    return { valid: false, error: 'File must be an image' };
  }

  // Check file size (max 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return { valid: false, error: 'Image size must be less than 5MB' };
  }

  return { valid: true };
}

// Create image preview
function createImagePreview(file, previewElement, imageElement) {
  return new Promise((resolve, reject) => {
    if (!file) {
      previewElement.classList.add('hidden');
      resolve(null);
      return;
    }

    const validation = validateImageFile(file);
    if (!validation.valid) {
      reject(new Error(validation.error));
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      imageElement.src = e.target.result;
      previewElement.classList.remove('hidden');
      resolve(e.target.result);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read image file'));
    };
    
    reader.readAsDataURL(file);
  });
}

// Remove image preview
function removeImagePreview(previewElement) {
  previewElement.classList.add('hidden');
  const imageElement = previewElement.querySelector('img');
  if (imageElement) {
    imageElement.src = '';
  }
}

// Capture photo using webcam (for desktop)
async function captureWebcamPhoto() {
  return new Promise((resolve, reject) => {
    // Check if getUserMedia is available
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      reject(new Error('Webcam not supported'));
      return;
    }

    // Request webcam access
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        // Create video element
        const video = document.createElement('video');
        video.srcObject = stream;
        video.autoplay = true;
        video.playsInline = true;
        video.style.width = '100%';
        video.style.maxWidth = '400px';
        video.style.borderRadius = '8px';

        // Create container
        const container = document.createElement('div');
        container.style.position = 'relative';
        container.style.display = 'inline-block';
        container.appendChild(video);

        // Create capture button
        const captureBtn = document.createElement('button');
        captureBtn.textContent = 'Fotoğraf Çek';
        captureBtn.className = 'btn btn-primary';
        captureBtn.style.marginTop = '12px';
        captureBtn.style.marginRight = '8px';

        // Create cancel button
        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = 'İptal';
        cancelBtn.className = 'btn btn-secondary';

        // Create canvas for capturing
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Capture photo
        captureBtn.onclick = () => {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          
          // Stop stream
          stream.getTracks().forEach(track => track.stop());
          
          // Convert to blob then to base64
          canvas.toBlob((blob) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve(reader.result);
            };
            reader.onerror = () => reject(new Error('Failed to read photo'));
            reader.readAsDataURL(blob);
          }, 'image/jpeg', 0.9);
          
          // Remove container
          container.remove();
        };

        // Cancel
        cancelBtn.onclick = () => {
          stream.getTracks().forEach(track => track.stop());
          container.remove();
          reject(new Error('Cancelled'));
        };

        // Append buttons
        const buttonContainer = document.createElement('div');
        buttonContainer.appendChild(captureBtn);
        buttonContainer.appendChild(cancelBtn);
        container.appendChild(buttonContainer);

        // Insert before photo input
        const photoInput = document.getElementById('session-photo');
        if (photoInput && photoInput.parentNode) {
          photoInput.parentNode.insertBefore(container, photoInput);
        } else {
          document.body.appendChild(container);
        }
      })
      .catch((error) => {
        console.error('Error accessing webcam:', error);
        reject(error);
      });
  });
}

