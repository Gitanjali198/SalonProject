import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const UploadPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraStatus, setCameraStatus] = useState<string>('');
  const [availableCams, setAvailableCams] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamId, setSelectedCamId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const photoKey = useMemo(() => `userProfileImage_${user?.id || 'guest'}`,[user?.id]);
  const photoDateKey = useMemo(() => `userPhotoUploadDate_${user?.id || 'guest'}`,[user?.id]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const startCamera = async () => {
    try {
      setCameraStatus('Requesting camera...');
      // Try facingMode=user first
      let mediaStream: MediaStream | null = null;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      } catch {
        // Fallback: enumerate devices and try the first available videoinput or the selectedCamId
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter(d => d.kind === 'videoinput');
        setAvailableCams(cams);
        const targetId = selectedCamId || (cams[0]?.deviceId ?? undefined);
        if (!targetId) throw new Error('No camera devices found');
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: targetId }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      }
      setStream(mediaStream);
      setIsCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        // Autoplay policies often require muted + explicit play
        try { (videoRef.current as any).muted = true; } catch {}
        const onLoaded = () => {
          try { videoRef.current?.play(); } catch {}
        };
        videoRef.current.onloadedmetadata = onLoaded;
        // Attempt an immediate play as well
        try { await videoRef.current.play(); } catch {}
        setCameraStatus('Camera ready');
        // After 1s, verify we have frames; otherwise hint at permissions
        setTimeout(() => {
          const w = videoRef.current?.videoWidth || 0;
          if (w === 0) {
            setCameraStatus('No video frames. Please allow camera permission, or close other apps using the camera, then click Retry.');
          }
        }, 1000);
      }
    } catch (error) {
      console.error('Camera access failed:', error);
      setCameraStatus('Camera access denied or unavailable. Allow permission for localhost, check Windows Camera privacy, or close other apps using the camera.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  // Note: we do not auto-start the camera on page load so users can choose between
  // file upload or live capture first. Camera starts only when the user clicks
  // the "Take Photo" option, and we stop it when leaving the camera view.

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      if (context) {
        context.drawImage(video, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], 'camera-photo.jpg', { type: 'image/jpeg' });
            setSelectedFile(file);
            const url = URL.createObjectURL(blob);
            setPreviewUrl(url);
            stopCamera();
            // Immediately use this captured photo for processing
            setTimeout(() => {
              handleUpload();
            }, 50);
          }
        }, 'image/jpeg', 0.9);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !previewUrl) return;
    
    setIsUploading(true);
    try {
      // Compress to <= 1024px max dimension and ~300KB target before saving
      const toCompressedDataURL = (file: File, maxDim = 1024, targetKB = 300): Promise<string> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              let { width, height } = img;
              const scale = Math.min(1, maxDim / Math.max(width, height));
              width = Math.round(width * scale);
              height = Math.round(height * scale);
              canvas.width = width; canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error('Canvas 2D context not available');
              ctx.drawImage(img, 0, 0, width, height);
              // Try a few qualities to hit target size
              const qualities = [0.75, 0.65, 0.55, 0.45, 0.35];
              let best = canvas.toDataURL('image/jpeg', qualities[0]);
              for (const q of qualities) {
                const dataUrl = canvas.toDataURL('image/jpeg', q);
                const sizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
                best = dataUrl;
                if (sizeKB <= targetKB) break;
              }
              resolve(best);
            } catch (e) { reject(e); }
          };
          img.onerror = reject;
          const fr = new FileReader();
          fr.onload = () => { img.src = String(fr.result); };
          fr.onerror = reject;
          fr.readAsDataURL(file);
        });
      };

      const base64Image = await toCompressedDataURL(selectedFile);

      // Clean up legacy global keys
      localStorage.removeItem('userProfileImage');
      localStorage.removeItem('userPhotoUploadDate');

      // Try to write compressed image to localStorage; handle quota safely
      const writeToStorage = () => {
        localStorage.setItem(photoKey, base64Image);
        localStorage.setItem(photoDateKey, new Date().toISOString());
        localStorage.setItem('userPhotoName', selectedFile.name);
      };

      try {
        writeToStorage();
      } catch (e1: any) {
        // Attempt to free space by trimming history keys
        try {
          Object.keys(localStorage)
            .filter(k => k.startsWith('hairstyleResults_'))
            .forEach(k => localStorage.removeItem(k));
        } catch {}
        try {
          writeToStorage();
        } catch (e2: any) {
          // Last resort: use sessionStorage (lifetime: this tab)
          try {
            sessionStorage.setItem(photoKey, base64Image);
            sessionStorage.setItem(photoDateKey, new Date().toISOString());
            sessionStorage.setItem('userPhotoName', selectedFile.name);
            alert('Stored your photo for this session only due to browser storage limits. You can proceed to styling.');
          } catch {
            alert('Your browser ran out of storage space. Please try a smaller image (under ~2MB).');
            throw e2;
          }
        }
      }

      // Simulate upload process delay
      await new Promise(resolve => setTimeout(resolve, 800));
      navigate('/dashboard');
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Upload Your Photo</h1>
            <p className="text-gray-600 mb-8">Upload a clear photo of yourself to try different hairstyles</p>

            {!isCameraActive && !previewUrl && (
              <div className="grid md:grid-cols-2 gap-6 mb-8">
                {/* File Upload Option */}
                <div 
                  className="border-2 border-dashed border-purple-300 rounded-xl p-6 text-center hover:border-purple-400 transition-colors cursor-pointer"
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="space-y-4">
                    <div className="text-5xl">📁</div>
                    <div>
                      <p className="text-lg font-medium text-gray-700 mb-2">
                        Browse Files
                      </p>
                      <p className="text-gray-500 text-sm">
                        Click to select or drag and drop
                      </p>
                    </div>
                  </div>
                </div>

                {/* Camera Option */}
                <div 
                  className="border-2 border-dashed border-green-300 rounded-xl p-6 text-center hover:border-green-400 transition-colors cursor-pointer"
                  onClick={startCamera}
                >
                  <div className="space-y-4">
                    <div className="text-5xl">📷</div>
                    <div>
                      <p className="text-lg font-medium text-gray-700 mb-2">
                        Take Photo
                      </p>
                      <p className="text-gray-500 text-sm">
                        Use your camera to capture
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Camera View */}
            {isCameraActive && (
              <div className="space-y-4 mb-8">
                <div className="relative bg-black rounded-xl overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full max-w-md mx-auto block h-[360px] object-contain bg-black"
                  />
                </div>
                {cameraStatus && (
                  <p className="text-center text-sm text-gray-600">{cameraStatus}</p>
                )}
                {availableCams.length > 1 && (
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <label className="text-gray-600">Camera:</label>
                    <select
                      className="border rounded px-2 py-1"
                      value={selectedCamId || ''}
                      onChange={(e) => setSelectedCamId(e.target.value || null)}
                    >
                      <option value="">Default</option>
                      {availableCams.map((c) => (
                        <option key={c.deviceId} value={c.deviceId}>{c.label || `Camera ${c.deviceId.slice(0,6)}`}</option>
                      ))}
                    </select>
                    <button onClick={startCamera} className="ml-2 text-purple-600 hover:text-purple-800 underline">Retry</button>
                  </div>
                )}
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={capturePhoto}
                    className="bg-green-600 text-white px-6 py-3 rounded-full hover:bg-green-700 transition-colors"
                  >
                    📸 Capture Photo
                  </button>
                  <button
                    onClick={stopCamera}
                    className="bg-gray-600 text-white px-6 py-3 rounded-full hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Preview */}
            {previewUrl && (
              <div className="space-y-4 mb-8">
                <div className="text-center">
                  <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="max-w-xs mx-auto rounded-lg shadow-md"
                  />
                  <p className="text-sm text-gray-600 mt-2">
                    {selectedFile?.name || 'Camera photo'}
                  </p>
                </div>
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-purple-600 hover:text-purple-800 underline"
                  >
                    Choose different photo
                  </button>
                  <button
                    onClick={startCamera}
                    className="text-green-600 hover:text-green-800 underline"
                  >
                    Take new photo
                  </button>
                </div>
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {selectedFile && (
              <div className="mt-8 flex gap-4">
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="flex-1 bg-purple-600 text-white py-3 px-6 rounded-full hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isUploading ? 'Processing...' : 'Start AI Styling'}
                </button>
                <button
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }}
                  className="px-6 py-3 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
