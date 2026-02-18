document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    // User will provide these. For now, placeholders or prompts can be used.
    // If you are testing, you must replace these with valid credentials.
    const CLOUDINARY_CLOUD_NAME = 'dzz5belph';
    const CLOUDINARY_UPLOAD_PRESET = 'sling123';
    const BACKEND_API_URL = 'https://three60-backend-jjsh.onrender.com/api/user';

    // --- Elements ---
    const photoContainer = document.getElementById('photo-container');
    const photoInput = document.getElementById('photo-input');
    const photoPreview = document.getElementById('photo-preview');
    const photoPlaceholder = document.getElementById('photo-placeholder');
    const photoActions = document.getElementById('photo-actions');
    const removePhotoBtn = document.getElementById('remove-photo');
    const reuploadPhotoBtn = document.getElementById('reupload-photo');
    const clearSignatureBtn = document.getElementById('clear-signature');
    const submitBtn = document.getElementById('submit-btn');
    const pledgeForm = document.getElementById('pledgeForm');
    const loader = document.querySelector('.loader');
    const btnText = document.querySelector('.btn-text');

    // --- Signature Pad Setup ---
    const canvas = document.getElementById('signature-pad');
    
    // Resize canvas to fit container
    function resizeCanvas() {
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        canvas.getContext("2d").scale(ratio, ratio);
    }
    
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    const signaturePad = new SignaturePad(canvas, {
        backgroundColor: 'rgba(255, 255, 255, 0)', // transparent
        penColor: 'rgb(0, 0, 0)'
    });

    clearSignatureBtn.addEventListener('click', () => {
        signaturePad.clear();
    });

    // --- Photo Upload Logic ---
    photoContainer.addEventListener('click', () => {
        if (!photoPreview.src || photoPreview.classList.contains('hidden')) {
            photoInput.click();
        }
    });

    reuploadPhotoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        photoInput.click();
    });

    removePhotoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetPhoto();
    });

    photoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                photoPreview.src = e.target.result;
                photoPreview.classList.remove('hidden');
                photoPlaceholder.classList.add('hidden');
                photoActions.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    function resetPhoto() {
        photoInput.value = '';
        photoPreview.src = '';
        photoPreview.classList.add('hidden');
        photoPlaceholder.classList.remove('hidden');
        photoActions.classList.add('hidden');
    }

    // --- Form Submission ---
    pledgeForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // 1. Validation
        if (signaturePad.isEmpty()) {
            showToast("Please provide your signature.", "error");
            return;
        }
        if (!photoInput.files[0]) {
            showToast("Please upload a photo.", "error");
            return;
        }

        const formData = new FormData(pledgeForm);
        const name = formData.get('name');
        const phone = formData.get('phone');
        const city = formData.get('city');

        // Note: 'message' is in the form but user said request body only needs name, phone, city, photo.
        // We will adhere to the request body spec: name, phone, city, photo (url).

        // Start Loading
        setLoading(true);

        try {
            // 2. Upload Photo to Cloudinary
            const photoFile = photoInput.files[0];
            const cloudinaryUrl = await uploadToCloudinary(photoFile);

            if (!cloudinaryUrl) {
                throw new Error("Image upload failed");
            }

            // 3. Send Data to Backend
            const payload = {
                name: name,
                phone: phone,
                city: city,
                photo: cloudinaryUrl
            };

            const response = await fetch(BACKEND_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                showToast("Pledge submitted successfully!", "success");
                // Reset form
                pledgeForm.reset();
                signaturePad.clear();
                resetPhoto();
            } else {
                const errData = await response.json();
                console.error("Backend Error:", errData);
                showToast("Failed to submit pledge. Please try again.", "error");
            }

        } catch (error) {
            console.error("Submission Error:", error);
            showToast(error.message || "An error occurred.", "error");
        } finally {
            setLoading(false);
        }
    });

    async function uploadToCloudinary(file) {
        // Double check config
        if (CLOUDINARY_CLOUD_NAME === 'YOUR_CLOUD_NAME' || CLOUDINARY_UPLOAD_PRESET === 'YOUR_UPLOAD_PRESET') {
             // Fallback or prompt if user hasn't edited code yet, but ideally they edit these constants.
             // For the purpose of this agent task, we might need to ask the user to input them.
             // However, let's try to upload.
             console.warn("Cloudinary credentials not set!");
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
        // formData.append('cloud_name', CLOUDINARY_CLOUD_NAME); // Often not needed in body if in URL, but harmless

        const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

        try {
            const res = await fetch(url, {
                method: 'POST',
                body: formData
            });

            if (!res.ok) {
                const err = await res.json();
                console.error("Cloudinary Error:", err);
                throw new Error("Failed to upload image to Cloudinary");
            }

            const data = await res.json();
            return data.secure_url; // Return the URL
        } catch (err) {
            throw err;
        }
    }

    function setLoading(isLoading) {
        if (isLoading) {
            submitBtn.disabled = true;
            loader.classList.remove('hidden');
            btnText.textContent = "Processing...";
        } else {
            submitBtn.disabled = false;
            loader.classList.add('hidden');
            btnText.textContent = "Submit Pledge";
        }
    }

    function showToast(message, type) {
        // Using Toastify for better UI feedback
        Toastify({
            text: message,
            duration: 3000,
            gravity: "top", 
            position: "center", 
            style: {
                background: type === "error" ? "#d32f2f" : "#00897b",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
            }
        }).showToast();
    }
});
