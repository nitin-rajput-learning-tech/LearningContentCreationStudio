// Permission handler for Microphone access
{
    const enableBtn = document.getElementById('enable-btn');
    const statusText = document.getElementById('status');

    if (enableBtn) {
        enableBtn.onclick = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                stream.getTracks().forEach(track => track.stop()); // Immediately stop it
                statusText!.innerText = '✅ Permission Granted!';
                statusText!.style.color = '#4CAF50';
                
                // Notify background or extension that permission is ready
                setTimeout(() => {
                    window.close();
                }, 1000);
            } catch (err) {
                statusText!.innerText = '❌ Permission Denied: ' + (err as Error).message;
                statusText!.style.color = '#F44336';
            }
        };
    }

    // Check if we already have permission
    navigator.permissions.query({ name: 'microphone' as PermissionName }).then((result) => {
        if (result.state === 'granted') {
            statusText!.innerText = '✅ Already Enabled';
            setTimeout(() => window.close(), 1000);
        }
    });
}
