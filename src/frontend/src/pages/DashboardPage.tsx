import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface HairstyleResult {
  id: string;
  // Single-view fields (legacy)
  originalImage?: string;
  styledImage?: string;
  // Multi-view fields (optional)
  originalImages?: Partial<Record<'front' | 'left' | 'right' | 'back', string>>;
  styledImages?: Partial<Record<'front' | 'left' | 'right' | 'back', string>>;
  styleName: string;
  createdAt: string;
}

interface UserPhoto {
  url: string;
  uploadedAt: string;
}

const DashboardPage: React.FC = () => {
  // Only hold the CURRENT run's result(s) for display
  const [results, setResults] = useState<HairstyleResult[]>([]);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  // Initialize without referencing 'user' (fixes "Cannot access 'user' before initialization")
  const [selectedGender, setSelectedGender] = useState<'female' | 'male' | 'all'>('all');
  const [description, setDescription] = useState<string>('');
  const [selectedPreference, setSelectedPreference] = useState<'classic' | 'modern' | 'trendy' | ''>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [userPhoto, setUserPhoto] = useState<UserPhoto | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const resultsKey = useMemo(() => `hairstyleResults_${user?.id || 'guest'}`,[user?.id]);
  const photoKey = useMemo(() => `userProfileImage_${user?.id || 'guest'}`,[user?.id]);
  const photoDateKey = useMemo(() => `userPhotoUploadDate_${user?.id || 'guest'}`,[user?.id]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Viewer state for enlarged preview
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerSrc, setViewerSrc] = useState<string | null>(null);

  // Respect ?tab=try|recolor|groom|search to open specific panel
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (!tab) return;
    const map: Record<string,'none'|'try'|'recolor'|'groom'|'search'> = {
      'try':'try', 'color':'recolor', 'recolor':'recolor', 'groom':'groom', 'search':'search'
    } as any;
    const val = map[tab];
    if (val) {
      setSelectedAction(val);
    }
  // eslint-disable-next-line
  }, [location.search]);
  const [viewerTitle, setViewerTitle] = useState<string>('');
  // Multi-view modal state
  const [viewerMultiOpen, setViewerMultiOpen] = useState(false);
  const [viewerMultiTitle, setViewerMultiTitle] = useState<string>('');
  const [viewerMultiImages, setViewerMultiImages] = useState<Partial<Record<'front'|'left'|'right'|'back', string>>>({});
  const [viewerMultiCurrent, setViewerMultiCurrent] = useState<'front'|'left'|'right'|'back'>('front');
  // Style picker modal
  const [stylePickerOpen, setStylePickerOpen] = useState(false);
  const [availableStyles, setAvailableStyles] = useState<string[]>([]);
  const [isStylesLoading, setIsStylesLoading] = useState(false);
  const [stylesError, setStylesError] = useState<string | null>(null);
  // Hair Color Studio state
  const [recolorColor, setRecolorColor] = useState<string>('natural_black');
  const [recolorStrength, setRecolorStrength] = useState<number>(60);
  const [isRecoloring, setIsRecoloring] = useState<boolean>(false);
  // Advanced Hair Color options
  const [recolorMode, setRecolorMode] = useState<'solid'|'highlights'|'ombre'>('highlights');
  const [recolorMultiView, setRecolorMultiView] = useState<boolean>(true);
  const [recolorCustomHex, setRecolorCustomHex] = useState<string>('');
  // UI state for Hair Color Studio
  const [recolorPanelOpen, setRecolorPanelOpen] = useState<boolean>(false);
  const [recolorSelectedName, setRecolorSelectedName] = useState<string>('');
  // Local preview swatch
  const recolorSwatchRef = useRef<HTMLCanvasElement | null>(null);
  // Pattern controls
  const [hlDensity, setHlDensity] = useState<number>(60); // 0..100 (higher = more streaks)
  const [hlWidth, setHlWidth] = useState<number>(6);       // px (thicker so it shows clearly)
  const [ombreStart, setOmbreStart] = useState<number>(55);   // percent from top
  const [ombreSoftness, setOmbreSoftness] = useState<number>(25); // percent

  const colorHexMap: Record<string, string> = {
    natural_black: '#1b1b1b',
    ash_brown: '#6b5f53',
    honey_blonde: '#d6a85a',
    copper: '#c1693c',
    platinum: '#e7e7e7',
    burgundy: '#6a1b3f',
    straight: '#1b1b1b', // fallback
  };

  // Downscale and normalize a base64 image to reduce processing time and upload size
  const downscaleDataUrl = (dataUrl: string, maxDim: number = 640, quality: number = 0.85): Promise<string> => new Promise((resolve, reject) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.width;
          const h = img.height;
          let nw = w, nh = h;
          if (w > h && w > maxDim) { nw = maxDim; nh = Math.round((maxDim / w) * h); }
          else if (h >= w && h > maxDim) { nh = maxDim; nw = Math.round((maxDim / h) * w); }
          const c = document.createElement('canvas');
          c.width = nw; c.height = nh;
          const ctx = c.getContext('2d');
          if (!ctx) { resolve(dataUrl); return; }
          ctx.drawImage(img, 0, 0, nw, nh);
          const out = c.toDataURL('image/jpeg', quality);
          resolve(out);
        } catch (e) { resolve(dataUrl); }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    } catch (e) {
      resolve(dataUrl);
    }
  });

  // Reset UI state after a new photo is provided (but KEEP history)
  const resetForNewPhoto = () => {
    setResults([]);                 // clear on-screen results only
    setSelectedStyle('');
    setSelectedPreference('');
    setDescription('');
    setErrorMsg(null);
    setSelectedAction('try');
    setRecolorPanelOpen(false);
    setSearchRefImage(null);
    setSearchMatches([]);
    setViewerOpen(false);
    setViewerSrc(null);
    setViewerMultiOpen(false);
    setViewerMultiImages({});
  };

  // Fetch available styles from AI service
  const loadAvailableStyles = async () => {
    try {
      setStylesError(null);
      setIsStylesLoading(true);
      const g = selectedGender === 'all' ? '' : selectedGender;
      const resp = await fetch(`http://localhost:5001/api/available-styles${g?`?gender=${g}`:''}`);
      if (!resp.ok) throw new Error(await resp.text());
      const data = await resp.json();
      const styles: string[] = data?.data?.styles || [];
      setAvailableStyles(styles);
    } catch (e:any) {
      console.error('Failed to load styles', e);
      setStylesError('Failed to load styles');
    } finally {
      setIsStylesLoading(false);
    }
  };

  const openStylePicker = async () => {
    setStylePickerOpen(true);
    if (!availableStyles || availableStyles.length === 0) {
      await loadAvailableStyles();
    }
  };

  // Generate hairstyle (multi-view capable) using selectedStyle + description prompt
  const handleGenerateHairstyle = async () => {
    setErrorMsg(null);
    if (!selectedStyle) { setErrorMsg('Please select a hairstyle.'); return; }
    setIsProcessing(true);
    try {
      // Collect multiviews; require front
      let multiViews: Partial<Record<'front'|'left'|'right'|'back', string>> = {
        front: localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || undefined,
        left: localStorage.getItem(`${photoKey}_left`) || sessionStorage.getItem(`${photoKey}_left`) || undefined,
        right: localStorage.getItem(`${photoKey}_right`) || sessionStorage.getItem(`${photoKey}_right`) || undefined,
        back: localStorage.getItem(`${photoKey}_back`) || sessionStorage.getItem(`${photoKey}_back`) || undefined,
      };
      if (!multiViews.front) {
        const imgData = await getCurrentPhotoDataUrl();
        if (!imgData) { setErrorMsg('Please upload or capture a photo first.'); return; }
        multiViews.front = imgData;
      }

      // Single-view: send only front image to the single-view endpoint for faster generation
      const payload: any = {
        hairstyle_id: selectedStyle,
        user_image: multiViews.front,
        gender: selectedGender==='all' ? undefined : selectedGender,
        method: 'auto',
        description: description?.trim() || undefined,
      };
      const res = await fetch('http://localhost:5001/api/generate-hairstyle', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Generation failed');
      const ts = Date.now();
      // Use single-view fields (front) only
      const frontUrl = data.result_image ? `http://localhost:5001${data.result_image}?t=${ts}` : '';
      const origUrl = data.original_image ? `http://localhost:5001${data.original_image}?t=${ts}` : undefined;
      const newResult: HairstyleResult = {
        id: String(ts),
        originalImage: origUrl,
        styledImage: frontUrl,
        styleName: selectedStyle,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setResults([newResult]);
      addToHistory(newResult);
    } catch (e:any) {
      console.error('Generate hairstyle error:', e);
      setErrorMsg('Failed to generate hairstyle.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Apply a style from search-by-photo result
  const applyStyleFromMatch = async (styleId: string) => {
    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const multiViews: Partial<Record<'front'|'left'|'right'|'back', string>> = {
        front: localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || undefined,
        left: localStorage.getItem(`${photoKey}_left`) || sessionStorage.getItem(`${photoKey}_left`) || undefined,
        right: localStorage.getItem(`${photoKey}_right`) || sessionStorage.getItem(`${photoKey}_right`) || undefined,
        back: localStorage.getItem(`${photoKey}_back`) || sessionStorage.getItem(`${photoKey}_back`) || undefined,
      };
      if (!multiViews.front) {
        const imgData = await getCurrentPhotoDataUrl();
        if (!imgData) { setErrorMsg('Please upload or capture a photo first.'); return; }
        multiViews.front = imgData;
      }
      const payload: any = {
        hairstyle_id: styleId,
        user_images: multiViews,
        gender: selectedGender==='all' ? undefined : selectedGender,
        method: 'auto',
        description: description?.trim() || undefined,
      };
      const res = await fetch('http://localhost:5001/api/generate-hairstyle-multiview', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Generation failed');
      const ts = Date.now();
      const mapped = Object.fromEntries(Object.entries(data.result_images || {}).map(([k, v]) => [k, `http://localhost:5001${v}?t=${ts}`]));
      const newResult: HairstyleResult = {
        id: String(ts),
        originalImages: Object.fromEntries(Object.entries(data.original_images || {}).map(([k,v]) => [k, `http://localhost:5001${v}?t=${ts}`])),
        styledImages: mapped,
        styleName: styleId,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setResults([newResult]);
      addToHistory(newResult);
    } catch (e:any) {
      console.error('Apply style error:', e);
      setErrorMsg('Failed to apply selected style.');
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    // Draw a simple non-AI hair-like swatch with tint and gloss
    const canvas = recolorSwatchRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width = 96;
    const H = canvas.height = 64;

    // base hair luminance gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2b2b2b');
    grad.addColorStop(0.6, '#1e1e1e');
    grad.addColorStop(1, '#0f0f0f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // subtle strand lines
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let x = 2; x < W; x += 3) {
      ctx.beginPath();
      const wobble = Math.sin(x * 0.25) * 2;
      ctx.moveTo(x, 0);
      ctx.lineTo(x + wobble, H);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // tint overlay based on selected color and strength
    const hex = (recolorCustomHex && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(recolorCustomHex))
      ? recolorCustomHex
      : (colorHexMap[recolorColor] || '#444444');
    // convert hex to RGBA
    const h = hex.replace('#', '');
    const normalize = (s: string) => s.length === 3 ? s.split('').map(c=>c+c).join('') : s;
    const hh = normalize(h);
    const r = parseInt(hh.slice(0,2), 16);
    const g = parseInt(hh.slice(2,4), 16);
    const b = parseInt(hh.slice(4,6), 16);
    const a = Math.min(0.9, Math.max(0.05, recolorStrength / 120));
    ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
    ctx.fillRect(0, 0, W, H);

    // gloss highlights (top arc)
    const gloss = Math.max(0.05, Math.min(0.35, 0.15 + recolorStrength / 800));
    const glossGrad = ctx.createLinearGradient(0, 0, 0, H);
    glossGrad.addColorStop(0, `rgba(255,255,255,${gloss})`);
    glossGrad.addColorStop(0.35, 'rgba(255,255,255,0.06)');
    glossGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glossGrad;
    ctx.fillRect(0, 0, W, H);
  }, [recolorColor, recolorCustomHex, recolorStrength]);

  // (moved below selectedAction declaration)
  // Grooming (beard/brows)
  const [groomTrim, setGroomTrim] = useState<number>(0);
  const [groomSoften, setGroomSoften] = useState<number>(0);
  const [browDarken, setBrowDarken] = useState<number>(0);
  const [browShape, setBrowShape] = useState<number>(0); // -100..100
  const [isGrooming, setIsGrooming] = useState<boolean>(false);
  // Search by Photo
  const [searchRefImage, setSearchRefImage] = useState<string | null>(null);
  const [searchMatches, setSearchMatches] = useState<Array<{styleId:string; score:number}>>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  // Style Recommendations
  const [recommendedStyles, setRecommendedStyles] = useState<string[]>([]);
  const [recoFaceShape, setRecoFaceShape] = useState<string>('');
  const [isRecoLoading, setIsRecoLoading] = useState<boolean>(false);
  // Action Picker: user must choose what to do
  type ActionType = 'none' | 'try' | 'recolor' | 'groom' | 'search';
  const [selectedAction, setSelectedAction] = useState<ActionType>('none');

  // Open Advanced Hair Color panel when user switches to Hair Color Studio
  useEffect(() => {
    if (selectedAction === 'recolor') {
      setRecolorPanelOpen(true);
    }
  }, [selectedAction]);

  // Webcam modal state
  const [webcamOpen, setWebcamOpen] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  // Helper to safely persist history (prepend a single result)
  const saveResultsSafe = (list: HairstyleResult[]) => {
    try {
      localStorage.setItem(resultsKey, JSON.stringify(list));
    } catch (e: any) {
      // Try trimming older entries to stay within quota
      let trimmed = [...list];
      let warned = false;
      while (trimmed.length > 0) {
        try {
          localStorage.setItem(resultsKey, JSON.stringify(trimmed));
          if (warned) {
            setErrorMsg('Storage is full. Kept the most recent style results and removed older ones.');
          }
          return;
        } catch {
          trimmed.pop();
          warned = true;
        }
      }
      // If even empty cannot be saved, clear the key
      try { localStorage.removeItem(resultsKey); } catch {}
      setErrorMsg('Storage is full and could not save results. Displaying them temporarily.');
    }
  };

  // Advanced recolor (multiview by default)
  const handleRecolorAdvanced = async () => {
    setErrorMsg(null);
    setIsRecoloring(true);
    try {
      // Build multiview payload like hairstyle generate
      let multiViews: Partial<Record<'front'|'left'|'right'|'back', string>> = {
        front: localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || undefined,
        left: localStorage.getItem(`${photoKey}_left`) || sessionStorage.getItem(`${photoKey}_left`) || undefined,
        right: localStorage.getItem(`${photoKey}_right`) || sessionStorage.getItem(`${photoKey}_right`) || undefined,
        back: localStorage.getItem(`${photoKey}_back`) || sessionStorage.getItem(`${photoKey}_back`) || undefined,
      };
      // Ensure we have at least front as base64
      if (!multiViews.front) {
        const imgData = await getCurrentPhotoDataUrl();
        if (!imgData) {
          setErrorMsg('Please upload or capture a photo first.');
          return;
        }
        multiViews.front = imgData;
      }

      const colorToSend = recolorCustomHex?.trim() ? recolorCustomHex.trim() : recolorColor;
      const payload: any = {
        user_images: multiViews,
        options: {
          color: colorToSend,
          strength: recolorStrength/100,
          mode: recolorMode,
          multi_view: recolorMultiView,
        }
      };
      if (recolorMode==='highlights') {
        payload.options.density = hlDensity/100;
        payload.options.width = hlWidth;
      } else if (recolorMode==='ombre') {
        payload.options.start = ombreStart/100;
        payload.options.softness = ombreSoftness/100;
      }

      const res = await fetch('http://localhost:5001/api/recolor-hair-advanced', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`HTTP ${res.status}: ${txt}`);
      }
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Advanced recolor failed');

      const ts = Date.now();
      // Map result_images to absolute URLs
      const mapped = Object.fromEntries(Object.entries(data.result_images || {}).map(([k, v]) => [k, `http://localhost:5001${v}?t=${ts}`]));
      const styledValues = Object.values(mapped || {}).filter(Boolean);
      let newResult: HairstyleResult;
      if (styledValues.length > 0) {
        newResult = {
          id: String(ts),
          originalImages: Object.fromEntries(Object.entries(data.original_images || {}).map(([k,v]) => [k, `http://localhost:5001${v}?t=${ts}`])),
          styledImages: mapped,
          styleName: `Recolor (Advanced): ${String(colorToSend).replace('_',' ')}`,
          createdAt: new Date().toISOString().split('T')[0],
        };
      } else {
        // fallback single preview on front
        const front = mapped.front || '';
        newResult = {
          id: String(ts),
          originalImage: userPhoto?.url || undefined,
          styledImage: front,
          styleName: `Recolor (Advanced): ${String(colorToSend).replace('_',' ')}`,
          createdAt: new Date().toISOString().split('T')[0],
        };
      }
      setResults([newResult]);
      addToHistory(newResult);
    } catch (e:any) {
      console.error('Advanced recolor error:', e);
      // Client-side fallback: approximate recolor on the front view so user sees something
      try {
        const base = userPhoto?.url || (await getCurrentPhotoDataUrl());
        if (base) {
          const hex = (recolorCustomHex?.trim()) || colorHexMap[recolorColor] || '#444444';
          const strength = Math.min(0.9, Math.max(0.05, recolorStrength/120));
          const dataUrl = await approximateTint(base, hex, strength);
          const ts = Date.now();
          const fallback: HairstyleResult = {
            id: String(ts),
            originalImage: base,
            styledImage: dataUrl,
            styleName: `Recolor (Preview Fallback): ${String((recolorCustomHex||recolorColor)).replace('_',' ')}`,
            createdAt: new Date().toISOString().split('T')[0],
          };
          setResults([fallback]);
        }
      } catch {}
      setErrorMsg(`Advanced recolor failed. ${e?.message || ''}`.trim());
    } finally {
      setIsRecoloring(false);
    }
  };

  // Quick client-side tint approximation for fallback display
  const approximateTint = (baseDataUrl: string, hex: string, alpha: number): Promise<string> => new Promise((resolve, reject) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const c = document.createElement('canvas');
        const W = c.width = img.width;
        const H = c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) { reject(new Error('no ctx')); return; }
        // draw base
        ctx.drawImage(img, 0, 0, W, H);
        // multiply tint
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = hex;
        ctx.globalAlpha = alpha;
        ctx.fillRect(0,0,W,H);
        // restore
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        // slight gloss
        const g = ctx.createLinearGradient(0,0,0,H);
        g.addColorStop(0, 'rgba(255,255,255,0.05)');
        g.addColorStop(0.35, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0,0,W,H);
        resolve(c.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = reject;
      img.src = baseDataUrl;
    } catch (err) {
      reject(err);
    }
  });

  const downloadAllViews = async (images: Partial<Record<'front'|'left'|'right'|'back', string>>, baseName: string) => {
    const order: Array<'front'|'left'|'right'|'back'> = ['front','left','right','back'];
    for (const v of order) {
      const url = images[v];
      if (url) {
        await downloadImage(url, `${baseName}-${v}.jpg`);
      }
    }
  };

  const openMultiViewer = (title: string, images: Partial<Record<'front'|'left'|'right'|'back', string>>) => {
    setViewerMultiTitle(title);
    setViewerMultiImages(images);
    setViewerMultiCurrent('front');
    setViewerMultiOpen(true);
  };

  useEffect(() => {
    if (!viewerMultiOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const order: Array<'front'|'left'|'right'|'back'> = ['front','left','right','back'];
      const idx = order.indexOf(viewerMultiCurrent);
      if (e.key === 'ArrowRight') {
        setViewerMultiCurrent(order[(idx + 1) % order.length]);
      } else if (e.key === 'ArrowLeft') {
        setViewerMultiCurrent(order[(idx - 1 + order.length) % order.length]);
      } else if (e.key === 'Escape') {
        setViewerMultiOpen(false);
      }
    };
    window.addEventListener('keydown', onKey as any);
    return () => window.removeEventListener('keydown', onKey as any);
  }, [viewerMultiOpen, viewerMultiCurrent]);

  const getFourViews = (r: HairstyleResult): Partial<Record<'front'|'left'|'right'|'back', string>> => {
    const map = r.styledImages || {};
    const front = map.front || r.styledImage || r.originalImage || '';
    return {
      front: front as string,
      left: map.left || (front as string),
      right: map.right || (front as string),
      back: map.back || (front as string),
    };
  };

  // Ensure we have a data URL for the current user's photo
  const getCurrentPhotoDataUrl = async (): Promise<string | null> => {
    let imgData = localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || null;
    if (!imgData && userPhoto?.url) {
      try {
        const resp = await fetch(userPhoto.url, { mode: 'cors' });
        const blob = await resp.blob();
        imgData = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result));
          reader.readAsDataURL(blob);
        });
        localStorage.setItem(photoKey, imgData);
        localStorage.setItem(photoDateKey, new Date().toISOString());
      } catch {
        return null;
      }
    }
    return imgData;
  };

  // Grooming: beard/brows
  const handleGrooming = async () => {
    setErrorMsg(null);
    setIsGrooming(true);
    try {
      const imgData = await getCurrentPhotoDataUrl();
      if (!imgData) {
        setErrorMsg('Please upload or capture a photo first.');
        return;
      }
      const payload = {
        user_image: imgData,
        options: {
          beard_trim: groomTrim/100,
          beard_soften: groomSoften/100,
          brow_darken: browDarken/100,
          brow_shape: Math.max(-1, Math.min(1, browShape/100)),
        }
      };
      const res = await fetch('http://localhost:5001/api/face-grooming', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Grooming failed');
      const ts = Date.now();
      const url = `http://localhost:5001${data.result_image}?t=${ts}`;
      const newResult: HairstyleResult = {
        id: String(ts),
        originalImage: userPhoto?.url || undefined,
        styledImage: url,
        styleName: 'Grooming (Beard/Brows)',
        createdAt: new Date().toISOString().split('T')[0],
      };
      setResults([newResult]);
      addToHistory(newResult);
    } catch (e:any) {
      console.error('Grooming error:', e);
      setErrorMsg('Face grooming failed. Please try again.');
    } finally {
      setIsGrooming(false);
    }
  };

  // Search by Photo
  const onPickSearchRef = async (file: File | null) => {
    if (!file) { setSearchRefImage(null); return; }
    const reader = new FileReader();
    const dataUrl: string = await new Promise((resolve) => {
      reader.onloadend = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    setSearchRefImage(dataUrl);
  };

  const onPickUserPhoto = async (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    const dataUrl: string = await new Promise((resolve) => {
      reader.onloadend = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    const scaled = await downscaleDataUrl(dataUrl, 640, 0.85);
    try {
      localStorage.setItem(photoKey, scaled);
      localStorage.setItem(photoDateKey, new Date().toISOString());
      setUserPhoto({ url: scaled, uploadedAt: new Date().toISOString() });
      resetForNewPhoto();
    } catch (e) {
      setErrorMsg('Failed to save uploaded photo.');
    }
  };

  const handleSearchByPhoto = async () => {
    setErrorMsg(null);
    setIsSearching(true);
    setSearchMatches([]);
    try {
      if (!searchRefImage) {
        setErrorMsg('Please choose a reference hairstyle photo.');
        return;
      }
      const payload = { reference_image: searchRefImage, gender: selectedGender==='all'? undefined : selectedGender };
      const res = await fetch('http://localhost:5001/api/search-hairstyle-by-photo', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Search failed');
      setSearchMatches(data.matches || []);
    } catch (e:any) {
      console.error('Search by photo error:', e);
      setErrorMsg('Search by photo failed.');
    } finally {
      setIsSearching(false);
    }
  };

  // Hair Color Studio: call backend recolor endpoint
  const handleRecolor = async () => {
    setErrorMsg(null);
    setIsRecoloring(true);
    try {
      let imgData = localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || null;
      if (!imgData && userPhoto?.url) {
        const resp = await fetch(userPhoto.url, { mode: 'cors' });
        const blob = await resp.blob();
        imgData = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result));
          reader.readAsDataURL(blob);
        });
        localStorage.setItem(photoKey, imgData);
        localStorage.setItem(photoDateKey, new Date().toISOString());
      }
      if (!imgData) {
        setErrorMsg('Please upload or capture a photo first.');
        return;
      }

      const res = await fetch('http://localhost:5001/api/recolor-hair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_image: imgData,
          color: recolorColor,
          strength: recolorStrength / 100,
        }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt);
      }
      const data = await res.json();
      if (!data.success || !data.result_image) {
        throw new Error(data.error || 'Recolor failed');
      }
      const ts = Date.now();
      const resultUrl = `http://localhost:5001${data.result_image}?t=${ts}`;
      const newResult: HairstyleResult = {
        id: Date.now().toString(),
        originalImage: userPhoto?.url || undefined,
        styledImage: resultUrl,
        styleName: `Recolor: ${recolorColor.replace('_',' ')}`,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setResults([newResult]);
      addToHistory(newResult);
    } catch (e: any) {
      console.error('Hair recolor error:', e);
      setErrorMsg('Hair recolor failed. Please try again.');
    } finally {
      setIsRecoloring(false);
    }
  };

  // Webcam helpers
  const stopWebcam = () => {
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    streamRef.current = null;
  };

  const openWebcam = async () => {
    setWebcamError(null);
    setWebcamOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 720 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e: any) {
      setWebcamError('Unable to access camera. Please allow camera permission or use a supported browser.');
    }
  };

  const closeWebcam = () => {
    stopWebcam();
    setWebcamOpen(false);
  };

  const captureFromWebcam = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const raw = canvas.toDataURL('image/jpeg', 0.9);
    (async () => {
      const dataUrl = await downscaleDataUrl(raw, 640, 0.85);
      try {
        localStorage.setItem(photoKey, dataUrl);
        localStorage.setItem(photoDateKey, new Date().toISOString());
        setUserPhoto({ url: dataUrl, uploadedAt: new Date().toISOString() });
        // Also ensure multiview front will use this new image on next submit
        resetForNewPhoto();
      } catch (e) {
        setErrorMsg('Failed to save captured image.');
      }
      closeWebcam();
    })();
  };

  const openViewer = (src: string, title: string) => {
    setViewerSrc(src);
    setViewerTitle(title);
    setViewerOpen(true);
  };

  const downloadImage = async (src: string, filename: string) => {
    try {
      const resp = await fetch(src, { mode: 'cors' });
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Download failed', e);
      setErrorMsg('Failed to download image.');
    }
  };

  // Load user photo whenever the logged-in user changes
  useEffect(() => {
    // Wait until we know the user ID to avoid wiping legacy data too early
    if (!user?.id) {
      return;
    }

    // Migrate legacy global keys and 'guest' namespaced keys to the real user keys
    try {
      const legacyPhoto = localStorage.getItem('userProfileImage');
      const legacyDate = localStorage.getItem('userPhotoUploadDate');
      const legacyResults = localStorage.getItem('hairstyleResults');

      const guestPhoto = localStorage.getItem('userProfileImage_guest');
      const guestDate = localStorage.getItem('userPhotoUploadDate_guest');
      const guestResults = localStorage.getItem('hairstyleResults_guest');

      if (!localStorage.getItem(photoKey) && (legacyPhoto || guestPhoto)) {
        localStorage.setItem(photoKey, legacyPhoto || guestPhoto!);
      }
      if (!localStorage.getItem(photoDateKey) && (legacyDate || guestDate)) {
        localStorage.setItem(photoDateKey, legacyDate || guestDate!);
      }
      if (!localStorage.getItem(resultsKey) && (legacyResults || guestResults)) {
        localStorage.setItem(resultsKey, legacyResults || guestResults!);
      }

      // Clean up legacy and guest keys
      localStorage.removeItem('userProfileImage');
      localStorage.removeItem('userPhotoUploadDate');
      localStorage.removeItem('hairstyleResults');
      localStorage.removeItem('userProfileImage_guest');
      localStorage.removeItem('userPhotoUploadDate_guest');
      localStorage.removeItem('hairstyleResults_guest');
    } catch {}

    // Load user photo from per-user storage or use default
    const savedPhoto = localStorage.getItem(photoKey);
    if (savedPhoto) {
      setUserPhoto({
        url: savedPhoto,
        uploadedAt: localStorage.getItem(photoDateKey) || new Date().toISOString()
      });
    }

    // Do NOT load past results here; Dashboard only shows current output.
  }, [resultsKey, photoKey, photoDateKey, user?.id]);

  // Whether we currently have a user photo available
  const hasUserPhoto = useMemo(() => {
    try {
      return Boolean(localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || userPhoto?.url);
    } catch {
      return Boolean(userPhoto?.url);
    }
  }, [photoKey, userPhoto?.url]);

  // Append a new result to History storage without altering current display list
  // Also attempt to persist on the server if the user is logged in
  const persistLookServer = async (item: HairstyleResult) => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) return;
      const original = item.originalImage || item.originalImages?.front || '';
      const result = item.styledImage || item.styledImages?.front || '';
      if (!result) return;
      const payload = {
        styleId: (item.styleName || 'unknown').toLowerCase().replace(/\s+/g, '_'),
        styleName: item.styleName,
        originalImageUrl: original,
        resultImageUrl: result,
        metadata: {
          multiview: !!item.styledImages,
          createdAt: item.createdAt,
        }
      };
      await fetch('http://localhost:5000/api/looks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      }).catch(() => {});
    } catch {}
  };

  const addToHistory = (newItem: HairstyleResult) => {
    try {
      const existingRaw = localStorage.getItem(resultsKey);
      const existing: HairstyleResult[] = existingRaw ? JSON.parse(existingRaw) : [];
      const maxHistory = 30;
      const updated = [newItem, ...existing].slice(0, maxHistory);
      saveResultsSafe(updated);
      // fire-and-forget server persistence
      persistLookServer(newItem);
    } catch {
      // ignore
    }
  };

  // After user is available, set default gender filter based on profile
  useEffect(() => {
    const g = (user?.gender || '').toLowerCase();
    if (!g) return;
    if (['female','woman','f','girl'].includes(g)) setSelectedGender('female');
    else if (['male','man','m','boy'].includes(g)) setSelectedGender('male');
    else setSelectedGender('all');
  }, [user?.gender]);

  // Removed server-side looks sync (My Looks feature disabled)

  // Local display names/categories per style id
  const hairstyles = useMemo(() => {
    // Base names do not change; display filtering is done below using selectedGender
    const g = (user?.gender || '').toLowerCase();
    const isMale = g === 'male' || g === 'man';

    const base = [
      // FEMALE styles (categorized)
      // Classic
      { id: 'straight_long_layers', labels: { default: 'Straight Long Layers', male: 'Straight Long Layers' }, category: 'Classic' },
      { id: 'bob', labels: { default: 'Classic Bob', male: 'Classic Cut' }, category: 'Classic' },
      { id: 'french_twist', labels: { default: 'French Twist', male: 'French Twist' }, category: 'Classic' },
      { id: 'chignon_bun', labels: { default: 'Chignon Bun', male: 'Chignon Bun' }, category: 'Classic' },
      { id: 'side_swept_curls', labels: { default: 'Side-Swept Curls', male: 'Side-Swept Curls' }, category: 'Classic' },
      { id: 'pixie', labels: { default: 'Pixie Cut', male: 'Textured Crop' }, category: 'Classic' },
      { id: 'waves', labels: { default: 'Soft Waves', male: 'Loose Waves' }, category: 'Classic' },
      { id: 'shoulder_length_blunt', labels: { default: 'Shoulder-Length Blunt Cut', male: 'Shoulder-Length Blunt Cut' }, category: 'Classic' },
      { id: 'half_up_half_down', labels: { default: 'Half-Up, Half-Down', male: 'Half-Up, Half-Down' }, category: 'Classic' },
      { id: 'braided_crown', labels: { default: 'Braided Crown', male: 'Braided Crown' }, category: 'Classic' },
      // Modern
      { id: 'lob', labels: { default: 'Long Bob (Lob)', male: 'Medium Layers' }, category: 'Modern' },
      { id: 'blunt_middle_part', labels: { default: 'Blunt Cut with Middle Part', male: 'Blunt Cut with Middle Part' }, category: 'Modern' },
      { id: 'layered_shag', labels: { default: 'Layered Shag', male: 'Layered Shag' }, category: 'Modern' },
      { id: 'sleek_ponytail_center', labels: { default: 'Sleek Ponytail with Center Part', male: 'Sleek Ponytail with Center Part' }, category: 'Modern' },
      { id: 'textured_lob_beach_waves', labels: { default: 'Textured Lob with Beach Waves', male: 'Textured Lob with Beach Waves' }, category: 'Modern' },
      { id: 'asymmetrical_bob', labels: { default: 'Asymmetrical Bob', male: 'Asymmetrical Bob' }, category: 'Modern' },
      { id: 'modern_mullet_female', labels: { default: 'Modern Mullet', male: 'Modern Mullet' }, category: 'Modern' },
      { id: 'curtain_bangs_layers', labels: { default: 'Curtain Bangs with Layers', male: 'Curtain Bangs with Layers' }, category: 'Modern' },
      { id: 'low_bun_tendrils', labels: { default: 'Low Bun with Face-Framing Tendrils', male: 'Low Bun with Face-Framing Tendrils' }, category: 'Modern' },
      { id: 'straight_wispy_bangs', labels: { default: 'Straight Cut with Wispy Bangs', male: 'Straight Cut with Wispy Bangs' }, category: 'Modern' },
      // Trendy
      { id: 'wolf_cut_female', labels: { default: 'Wolf Cut', male: 'Wolf Cut' }, category: 'Trendy' },
      { id: 'butterfly_cut', labels: { default: 'Butterfly Cut', male: 'Butterfly Cut' }, category: 'Trendy' },
      { id: 'octopus_cut', labels: { default: 'Octopus Cut', male: 'Octopus Cut' }, category: 'Trendy' },
      { id: 'two_toned_chunky', labels: { default: 'Two-Toned Hair with Chunky Highlights', male: 'Two-Toned Hair with Chunky Highlights' }, category: 'Trendy' },
      { id: 'blunt_bob_micro_bangs', labels: { default: 'Blunt Bob with Micro Bangs', male: 'Blunt Bob with Micro Bangs' }, category: 'Trendy' },
      { id: 'glass_hair', labels: { default: 'Glass Hair', male: 'Glass Hair' }, category: 'Trendy' },
      { id: 'messy_buns_curtain_bangs', labels: { default: 'Messy Buns with Curtain Bangs', male: 'Messy Buns with Curtain Bangs' }, category: 'Trendy' },
      { id: 'bubble_braids', labels: { default: 'Bubble Braids', male: 'Bubble Braids' }, category: 'Trendy' },
      { id: 'color_dipped_money_piece', labels: { default: 'Color-dipped Ends / Money Piece', male: 'Color-dipped Ends / Money Piece' }, category: 'Trendy' },
      { id: 'braided_ponytail_slick', labels: { default: 'Braided Ponytail / Slick Braids', male: 'Braided Ponytail / Slick Braids' }, category: 'Trendy' },
      // Male-focused styles
      // Classic
      { id: 'sidepart', labels: { default: 'Side Part', male: 'Side Part' }, category: 'Classic' },
      { id: 'crewcut', labels: { default: 'Crew Cut', male: 'Crew Cut' }, category: 'Classic' },
      { id: 'ivy_league', labels: { default: 'Ivy League', male: 'Ivy League' }, category: 'Classic' },
      { id: 'pompadour', labels: { default: 'Pompadour', male: 'Pompadour' }, category: 'Classic' },
      { id: 'slickback', labels: { default: 'Slick Back', male: 'Slick Back' }, category: 'Classic' },
      { id: 'taper_fade', labels: { default: 'Taper Fade', male: 'Taper Fade' }, category: 'Classic' },
      { id: 'buzzcut', labels: { default: 'Buzz Cut', male: 'Buzz Cut' }, category: 'Classic' },
      { id: 'combover', labels: { default: 'Comb Over', male: 'Comb Over' }, category: 'Classic' },
      { id: 'caesar', labels: { default: 'Caesar Cut', male: 'Caesar Cut' }, category: 'Classic' },
      { id: 'flattop', labels: { default: 'Flat Top', male: 'Flat Top' }, category: 'Classic' },
      // Modern
      { id: 'textured_crop', labels: { default: 'Textured Crop', male: 'Textured Crop' }, category: 'Modern' },
      { id: 'undercut', labels: { default: 'Undercut', male: 'Undercut' }, category: 'Modern' },
      { id: 'hardpart_fade', labels: { default: 'Fade with Hard Part', male: 'Fade with Hard Part' }, category: 'Modern' },
      { id: 'modern_quiff', labels: { default: 'Modern Quiff', male: 'Modern Quiff' }, category: 'Modern' },
      { id: 'disconnected_undercut', labels: { default: 'Disconnected Undercut', male: 'Disconnected Undercut' }, category: 'Modern' },
      { id: 'skinfade_slickback', labels: { default: 'Skin Fade with Slick Back', male: 'Skin Fade with Slick Back' }, category: 'Modern' },
      { id: 'lowfade_combover', labels: { default: 'Low Fade with Comb Over', male: 'Low Fade with Comb Over' }, category: 'Modern' },
      { id: 'short_pompadour_fade', labels: { default: 'Short Pompadour Fade', male: 'Short Pompadour Fade' }, category: 'Modern' },
      { id: 'spiky_midfade', labels: { default: 'Spiky Hair with Mid Fade', male: 'Spiky Hair with Mid Fade' }, category: 'Modern' },
      { id: 'layered_fringe_fade', labels: { default: 'Layered Fringe with Fade', male: 'Layered Fringe with Fade' }, category: 'Modern' },
      // Trendy
      { id: 'french_crop', labels: { default: 'French Crop', male: 'French Crop' }, category: 'Trendy' },
      { id: 'messy_textured_top', labels: { default: 'Messy Textured Top', male: 'Messy Textured Top' }, category: 'Trendy' },
      { id: 'mullet_fade', labels: { default: 'Mullet Fade', male: 'Mullet Fade' }, category: 'Trendy' },
      { id: 'burst_fade_curls', labels: { default: 'Burst Fade with Curls', male: 'Burst Fade with Curls' }, category: 'Trendy' },
      { id: 'wolf_cut_male_short', labels: { default: 'Wolf Cut (Short male version)', male: 'Wolf Cut (Short male version)' }, category: 'Trendy' },
      { id: 'two_block', labels: { default: 'Two-Block Cut', male: 'Two-Block Cut' }, category: 'Trendy' },
      { id: 'tapered_afro_fade', labels: { default: 'Tapered Afro Fade', male: 'Tapered Afro Fade' }, category: 'Trendy' },
      { id: 'middle_part_curtains', labels: { default: 'Middle Part (Curtains)', male: 'Middle Part (Curtains)' }, category: 'Trendy' },
      { id: 'drop_fade_design', labels: { default: 'Drop Fade with Design', male: 'Drop Fade with Design' }, category: 'Trendy' },
      { id: 'buzzcut_lineup_design', labels: { default: 'Buzz Cut with Line-up & Design', male: 'Buzz Cut with Line-up & Design' }, category: 'Trendy' },
    ];

    return base.map((b) => ({ id: b.id, name: isMale ? b.labels.male : b.labels.default, category: b.category }));
  }, [user?.gender]);

  // Partition styles into Female vs Male lists using their IDs
  // You can extend these sets with more styles anytime without changing backend IDs
  const maleStyleIds = new Set<string>([
    // Classic
    'sidepart','crewcut','ivy_league','pompadour','slickback','taper_fade','buzzcut','combover','caesar','flattop',
    // Modern
    'textured_crop','undercut','hardpart_fade','modern_quiff','disconnected_undercut','skinfade_slickback','lowfade_combover','short_pompadour_fade','spiky_midfade','layered_fringe_fade',
    // Trendy
    'french_crop','messy_textured_top','mullet_fade','burst_fade_curls','wolf_cut_male_short','two_block','tapered_afro_fade','middle_part_curtains','drop_fade_design','buzzcut_lineup_design'
  ]);
  const femaleStyleIds = new Set<string>([
    // Classic
    'straight_long_layers','bob','french_twist','chignon_bun','side_swept_curls','pixie','waves','shoulder_length_blunt','half_up_half_down','braided_crown',
    // Modern
    'lob','blunt_middle_part','layered_shag','sleek_ponytail_center','textured_lob_beach_waves','asymmetrical_bob','modern_mullet_female','curtain_bangs_layers','low_bun_tendrils','straight_wispy_bangs',
    // Trendy
    'wolf_cut_female','butterfly_cut','octopus_cut','two_toned_chunky','blunt_bob_micro_bangs','glass_hair','messy_buns_curtain_bangs','bubble_braids','color_dipped_money_piece','braided_ponytail_slick'
  ]);

  const femaleStyles = useMemo(() => hairstyles.filter(h => femaleStyleIds.has(h.id)), [hairstyles]);
  const maleStyles = useMemo(() => hairstyles.filter(h => maleStyleIds.has(h.id)), [hairstyles]);
  // Partitioning only; generation IDs are handled by backend as-is

  // Display name of the currently selected style
  const selectedStyleName = useMemo(() => {
    const s = hairstyles.find(h => h.id === selectedStyle);
    return s?.name || '';
  }, [hairstyles, selectedStyle]);

  // Preference mapping per gender -> at least 5 styles each (use string[] to keep typing simple)
  const preferenceMap: Record<'female' | 'male', Record<'classic' | 'modern' | 'trendy', string[]>> = useMemo(() => ({
    female: {
      classic: ['straight_long_layers','bob','french_twist','chignon_bun','side_swept_curls','pixie','waves','shoulder_length_blunt','half_up_half_down','braided_crown'],
      modern: ['lob','blunt_middle_part','layered_shag','sleek_ponytail_center','textured_lob_beach_waves','asymmetrical_bob','modern_mullet_female','curtain_bangs_layers','low_bun_tendrils','straight_wispy_bangs'],
      trendy: ['wolf_cut_female','butterfly_cut','octopus_cut','two_toned_chunky','blunt_bob_micro_bangs','glass_hair','messy_buns_curtain_bangs','bubble_braids','color_dipped_money_piece','braided_ponytail_slick'],
    },
    male: {
      classic: ['sidepart','crewcut','ivy_league','pompadour','slickback','taper_fade','buzzcut','combover','caesar','flattop'],
      modern: ['textured_crop','undercut','hardpart_fade','modern_quiff','disconnected_undercut','skinfade_slickback','lowfade_combover','short_pompadour_fade','spiky_midfade','layered_fringe_fade'],
      trendy: ['french_crop','messy_textured_top','mullet_fade','burst_fade_curls','wolf_cut_male_short','two_block','tapered_afro_fade','middle_part_curtains','drop_fade_design','buzzcut_lineup_design'],
    }
  }), []);

  const filteredByPreference = useMemo(() => {
    if (selectedGender === 'female') {
      if (!selectedPreference) return femaleStyles;
      const ids = preferenceMap.female[selectedPreference];
      const filtered = femaleStyles.filter(s => ids.includes(s.id));
      return filtered.length >= 5 ? filtered : femaleStyles; // guarantee at least 5 options
    }
    if (selectedGender === 'male') {
      if (!selectedPreference) return maleStyles;
      const ids = preferenceMap.male[selectedPreference];
      const filtered = maleStyles.filter(s => ids.includes(s.id));
      return filtered.length >= 5 ? filtered : maleStyles;
    }
    // 'all' -> show everything if no preference; if a preference is selected, concatenate both genders
    if (!selectedPreference) return hairstyles;
    const idsFem = preferenceMap.female[selectedPreference];
    const idsMale = preferenceMap.male[selectedPreference];
    const filtered = hairstyles.filter(s => idsFem.includes(s.id) || idsMale.includes(s.id));
    return filtered.length >= 5 ? filtered : hairstyles;
  }, [selectedGender, selectedPreference, femaleStyles, maleStyles, hairstyles, preferenceMap]);

  // Returns a random web image URL for a given hairstyle id using Unsplash's free source endpoint
  const getRandomStyleImage = (styleId: string, gender?: string | null) => {
    const g = (gender || '').toLowerCase();
    const isMale = g.startsWith('m');
    const qMap: Record<string, string> = {
      bob: 'woman,bob haircut,short hair,bob hairstyle',
      pixie: 'woman,pixie cut,short pixie hair',
      lob: 'woman,long bob,lob haircut,medium hair',
      waves: 'woman,beach waves,wavy hair',
      curly: 'woman,curly hair,curly hairstyle',
      straight: 'woman,straight hair,sleek straight hair',
      lowfade: 'man,low fade,men haircut,fade haircut',
      undercut: 'man,undercut,men hairstyle',
      quiff: 'man,quiff hairstyle,men hair',
      pompadour: 'man,pompadour,men hairstyle',
      crewcut: 'man,crew cut,short haircut men',
    };
    let query = qMap[styleId];
    if (!query) {
      query = isMale ? 'man,hairstyle,men haircut' : 'woman,hairstyle,haircut';
    }
    // Use a fixed size to keep layout consistent; Unsplash returns a random image per request
    return `https://source.unsplash.com/600x800/?${encodeURIComponent(query)}`;
  };

  const handleStyleSelection = (styleId: string) => {
    setSelectedStyle(styleId);
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // no-op in non-browser environments
    }
  };

  const handleSubmit = async () => {
    if (!selectedStyle) {
      setErrorMsg('Please select a hairstyle first.');
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      // Try AI service first
      let userImageData = localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || null;
      // Prepare multiview payload: we'll always call multiview and at minimum send the front image
      let multiViews: Partial<Record<'front' | 'left' | 'right' | 'back', string>> = {
        front: localStorage.getItem(photoKey) || sessionStorage.getItem(photoKey) || undefined,
        left: localStorage.getItem(`${photoKey}_left`) || sessionStorage.getItem(`${photoKey}_left`) || undefined,
        right: localStorage.getItem(`${photoKey}_right`) || sessionStorage.getItem(`${photoKey}_right`) || undefined,
        back: localStorage.getItem(`${photoKey}_back`) || sessionStorage.getItem(`${photoKey}_back`) || undefined,
      };
      if (!userImageData) {
        // Fallback: use the currently displayed photo (may be a remote URL) and convert to base64
        if (userPhoto?.url) {
          try {
            const resp = await fetch(userPhoto.url, { mode: 'cors' });
            const blob = await resp.blob();
            userImageData = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(String(reader.result));
              reader.readAsDataURL(blob);
            });
            // Cache it so subsequent requests are instant
            localStorage.setItem(photoKey, userImageData);
            localStorage.setItem(photoDateKey, new Date().toISOString());
            // ensure multiview front uses the newly fetched image data
            multiViews = { ...multiViews, front: userImageData };
          } catch (e) {
            throw new Error('No user image found');
          }
        } else {
          throw new Error('No user image found');
        }
      }
      // If we already had a stored base64, ensure front is set from userImageData (authoritative)
      if (userImageData) {
        multiViews = { ...multiViews, front: userImageData };
      }
      
      // Send JSON data to AI service (always use multiview; backend synthesizes missing views)
      const attempt = async (timeoutMs: number) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const payload = {
            hairstyle_id: selectedStyle,
            user_images: multiViews,
            gender: (selectedGender==='female' ? 'female' : selectedGender==='male' ? 'male' : (user?.gender || undefined)),
            description: description || undefined,
            method: 'fast',
          };
          const res = await fetch('http://localhost:5001/api/generate-hairstyle-multiview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          return res;
        } finally {
          clearTimeout(timer);
        }
      };

      // Reduced attempt durations for faster feedback on CPU
      let aiResponse: Response | null = null;
      try {
        aiResponse = await attempt(180000); // 3 minutes
      } catch (e: any) {
        // If a hard timeout/AbortError occurs, retry once with an even longer window
        if (e?.name === 'AbortError' || (e?.message || '').toLowerCase().includes('aborted')) {
          aiResponse = await attempt(300000); // 5 minutes fallback
        } else {
          throw e;
        }
      }
      
      if (!aiResponse.ok) {
        const text = await aiResponse.text();
        throw new Error(`AI service request failed: ${aiResponse.status} ${text}`);
      }
      
      const aiResult = await aiResponse.json();

      if (aiResult.success) {
        const ts = Date.now();
        const styleName = hairstyles.find(h => h.id === selectedStyle)?.name || 'New Style';
        let newResult: HairstyleResult;
        if (aiResult.result_images && typeof aiResult.result_images === 'object') {
          // Multiview response
          const mapWithHost = (m: Record<string, string> | undefined) => {
            const out: any = {};
            if (!m) return out;
            for (const k of Object.keys(m)) {
              out[k] = `http://localhost:5001${m[k]}?t=${ts}`;
            }
            return out;
          };
          const mappedOriginals = mapWithHost(aiResult.original_images);
          const mappedStyled = mapWithHost(aiResult.result_images);
          const styledValues = Object.values(mappedStyled || {}).filter(Boolean);
          if (styledValues.length === 0) {
            // No usable multiview URLs; try single-view fields
            if (aiResult.result_image) {
              newResult = {
                id: Date.now().toString(),
                originalImage: aiResult.original_image ? `http://localhost:5001${aiResult.original_image}?t=${ts}` : undefined,
                styledImage: `http://localhost:5001${aiResult.result_image}?t=${ts}`,
                styleName,
                createdAt: new Date().toISOString().split('T')[0],
              };
            } else {
              // Fall back to any original/front url so the card isn't empty
              const anyOriginal = mappedOriginals.front || mappedOriginals.left || mappedOriginals.right || mappedOriginals.back || undefined;
              newResult = {
                id: Date.now().toString(),
                originalImage: anyOriginal,
                styledImage: anyOriginal,
                styleName,
                createdAt: new Date().toISOString().split('T')[0],
              };
            }
          } else {
            newResult = {
              id: Date.now().toString(),
              originalImages: mappedOriginals,
              styledImages: mappedStyled,
              styleName,
              createdAt: new Date().toISOString().split('T')[0],
            };
          }
        } else {
          // Single-view response
          newResult = {
            id: Date.now().toString(),
            originalImage: `http://localhost:5001${aiResult.original_image}?t=${ts}`,
            styledImage: `http://localhost:5001${aiResult.result_image}?t=${ts}`,
            styleName,
            createdAt: new Date().toISOString().split('T')[0],
          };
        }

        // Display only the current result on Dashboard
        setResults([newResult]);
        // Persist to History separately
        addToHistory(newResult);

        // Removed persisting look to backend (My Looks feature disabled)
      } else {
        throw new Error(aiResult.error || 'AI processing failed');
      }
    } catch (error) {
      // If AI fails, fall back to a random web image matching the selected hairstyle
      console.warn('Style processing failed, showing a random sample image for style instead:', error);
      try {
        const ts = Date.now();
        const styleName = hairstyles.find(h => h.id === selectedStyle)?.name || 'Sample Style';
        const fallbackUrl = getRandomStyleImage(selectedStyle, user?.gender);
        const originalUrl = userPhoto?.url || 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400&h=400&fit=crop&crop=face';

        const newResult: HairstyleResult = {
          id: Date.now().toString(),
          originalImage: `${originalUrl}`,
          styledImage: `${fallbackUrl}&t=${ts}`,
          styleName,
          createdAt: new Date().toISOString().split('T')[0]
        };

        setResults([newResult]);
        addToHistory(newResult);
      } catch (e) {
        console.error('Failed to generate fallback sample as well:', e);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">AI Hairstyle Dashboard</h1>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Photo-first UX: Ask for/upload photo before showing action picker */}
        {!hasUserPhoto ? (
          <div className="mb-6 bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Add a Photo</h2>
            <p className="text-sm text-gray-600 mb-4">Please upload or capture a clear front-facing photo to proceed.</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="cursor-pointer inline-flex items-center justify-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:border-purple-400">
                <input type="file" accept="image/*" className="hidden" onChange={(e)=> onPickUserPhoto(e.target.files?.[0] || null)} />
                Upload Photo
              </label>
              <button onClick={openWebcam} className="px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700">Use Webcam</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 bg-white rounded-xl shadow p-4 flex items-center gap-4">
              <img src={userPhoto?.url || ''} alt="Your photo" className="w-20 h-20 object-cover rounded-lg border" />
              <div>
                <div className="text-sm text-gray-600 mb-2">Your Photo</div>
                <div className="flex gap-2">
                  <label className="cursor-pointer inline-flex items-center justify-center px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:border-purple-400 text-sm">
                    <input type="file" accept="image/*" className="hidden" onChange={(e)=> onPickUserPhoto(e.target.files?.[0] || null)} />
                    Change Photo
                  </label>
                  <button onClick={openWebcam} className="px-3 py-1.5 rounded-md bg-purple-600 text-white hover:bg-purple-700 text-sm">Retake</button>
                </div>
              </div>
            </div>
            {/* Action Picker and its heading removed as requested */}
            {selectedStyle && selectedAction !== 'recolor' && (
              <div className="mb-4 bg-white rounded-xl shadow p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    <span className="font-semibold">Your selected hairstyle:</span>
                    <span className="ml-2 capitalize">{selectedStyleName || selectedStyle.replace(/_/g,' ')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={openStylePicker}
                      className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:border-purple-400 text-sm"
                    >Change</button>
                  </div>
                </div>
                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Describe your desired hairstyle details (optional)</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="e.g., soft face-framing layers, subtle volume at crown, slightly shorter at the back, keep bangs above eyebrows. Do not change face."
                    className="w-full rounded-lg border border-gray-300 focus:border-purple-400 focus:ring-2 focus:ring-purple-200 p-2 text-sm outline-none"
                  />
                  <div className="mt-1 text-xs text-gray-500">This description is sent as an AI prompt together with the selected style. The face will be preserved exactly.</div>
                  <div className="mt-3 flex justify-center">
                    <button
                      onClick={handleGenerateHairstyle}
                      disabled={isProcessing || !hasUserPhoto}
                      className={`px-4 py-2 rounded-lg text-sm ${isProcessing || !hasUserPhoto ? 'bg-purple-300 cursor-not-allowed text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'}`}
                    >{isProcessing ? 'Generating…' : 'Generate Image'}</button>
                  </div>
                </div>
              </div>
            )}

      {/* Style Picker Modal */}
      {stylePickerOpen && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center" onClick={() => setStylePickerOpen(false)}>
          <div className="bg-white rounded-xl p-4 max-w-5xl w-[94vw]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-800">Choose a hairstyle</h3>
              <button className="text-gray-500 hover:text-gray-800 text-2xl leading-none" onClick={() => setStylePickerOpen(false)}>×</button>
            </div>
            {stylesError && (
              <div className="mb-3 text-sm text-red-600">{stylesError}</div>
            )}
            <div className="mb-3 flex items-center gap-2">
              <label className="text-sm text-gray-600">Gender filter:</label>
              <select
                value={selectedGender}
                onChange={async (e) => { setSelectedGender(e.target.value as any); setAvailableStyles([]); await loadAvailableStyles(); }}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="all">All</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
              <button onClick={loadAvailableStyles} className="ml-auto px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:border-purple-400 text-sm">Refresh</button>
            </div>
            {isStylesLoading ? (
              <div className="text-sm text-gray-600">Loading styles…</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                {(availableStyles || []).map((sid) => (
                  <button
                    key={sid}
                    onClick={() => { setSelectedStyle(sid); setStylePickerOpen(false); }}
                    className={`text-left border rounded-md px-3 py-2 hover:border-purple-400 ${selectedStyle===sid?'ring-2 ring-purple-400':''}`}
                  >
                    <div className="font-medium capitalize text-sm">{sid.replace(/_/g,' ')}</div>
                    <div className="text-xs text-gray-500">Click to select</div>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-4 text-right">
              <button onClick={() => setStylePickerOpen(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200">Close</button>
            </div>
          </div>
        </div>
      )}

            {/* Recolor selection banner (when in Hair Color Studio) */}
            {selectedAction === 'recolor' && (
              <div className="mb-4 bg-white rounded-xl shadow p-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="text-sm text-gray-700">
                    <span className="font-semibold">Your selected hair color:</span>
                    <span className="ml-2 capitalize">
                      {recolorSelectedName || (recolorCustomHex?.trim() || recolorColor).replace(/_/g,' ')}
                    </span>
                    {recolorCustomHex && (
                      <span className="ml-2 inline-flex items-center">
                        <span className="inline-block w-4 h-4 rounded border align-middle" style={{ backgroundColor: recolorCustomHex }} />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setRecolorPanelOpen(true)}
                      className="px-3 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 hover:border-purple-400 text-sm"
                    >Change</button>
                  </div>
                </div>
                <div className="mt-3 flex justify-center">
                  <button
                    onClick={handleRecolorAdvanced}
                    disabled={isRecoloring || !hasUserPhoto}
                    className={`px-4 py-2 rounded-lg text-sm ${isRecoloring || !hasUserPhoto ? 'bg-purple-300 cursor-not-allowed text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'}`}
                  >{isRecoloring ? 'Generating…' : 'Generate Recolor'}</button>
                </div>
              </div>
            )}
          </>
        )}

        {errorMsg && (
          <div className="mb-4 flex items-start justify-between rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-yellow-800">
            <div className="flex items-center gap-2">
              <span className="text-xl">⚠️</span>
              <span className="text-sm">{errorMsg}</span>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              className="ml-4 text-sm text-yellow-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

      {/* Multi-view Modal */}
      {viewerMultiOpen && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center" onClick={() => setViewerMultiOpen(false)}>
          <div className="bg-white rounded-xl p-4 max-w-6xl w-[94vw]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-800">{viewerMultiTitle}</h3>
              <button className="text-gray-500 hover:text-gray-800 text-2xl leading-none" onClick={() => setViewerMultiOpen(false)}>×</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(['front','left','right','back'] as const).map((v) => (
                <div key={v} className={`relative border rounded-lg overflow-hidden ${viewerMultiCurrent===v?'ring-2 ring-purple-400':''}`}
                     onClick={() => setViewerMultiCurrent(v)}>
                  <img src={viewerMultiImages[v] || viewerMultiImages.front || ''} alt={`${viewerMultiTitle} ${v}`} className="w-full h-[38vh] object-cover" />
                  <div className="absolute bottom-2 left-2 bg-purple-600 text-white text-xs px-2 py-1 rounded capitalize">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between items-center">
              <div className="text-sm text-gray-500">Use ← → keys to navigate. Click a tile to focus.</div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const src = viewerMultiImages[viewerMultiCurrent] || viewerMultiImages.front || '';
                    if (src) downloadImage(src, `${viewerMultiTitle}-${viewerMultiCurrent}.jpg`);
                  }}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                >Download Current</button>
                <button
                  onClick={() => downloadAllViews(viewerMultiImages, viewerMultiTitle)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >Download All</button>
                <button onClick={() => setViewerMultiOpen(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Webcam Modal */}
      {webcamOpen && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center" onClick={closeWebcam}>
          <div className="bg-white rounded-xl p-4 w-[92vw] max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-800">Capture Photo</h3>
              <button className="text-gray-500 hover:text-gray-800 text-2xl leading-none" onClick={closeWebcam}>×</button>
            </div>
            {webcamError ? (
              <div className="text-red-600 text-sm mb-3">{webcamError}</div>
            ) : null}
            <div className="w-full aspect-[4/3] bg-black rounded overflow-hidden flex items-center justify-center">
              <video ref={videoRef} className="w-full h-full object-contain" playsInline muted />
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={closeWebcam} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200">Cancel</button>
              <button onClick={captureFromWebcam} className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700">Capture & Save</button>
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <p className="text-xs text-gray-500 mt-2">Tip: For consistent results, center your face and ensure good lighting.</p>
          </div>
        </div>
      )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Sidebar: shows only the selected action's panel */}
          <div className="lg:col-span-1">
            {selectedAction==='try' && hasUserPhoto && !selectedStyle && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Try New Styles</h2>
                <div className="mb-4 flex gap-2">
                  <button
                    onClick={() => setSelectedGender('female')}
                    className={`px-3 py-1 rounded-full text-sm border ${selectedGender==='female' ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-700 border-gray-300'} transition-colors`}
                  >Female</button>
                  <button
                    onClick={() => setSelectedGender('male')}
                    className={`px-3 py-1 rounded-full text-sm border ${selectedGender==='male' ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-700 border-gray-300'} transition-colors`}
                  >Male</button>
                  <button
                    onClick={() => setSelectedGender('all')}
                    className={`px-3 py-1 rounded-full text-sm border ${selectedGender==='all' ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-700 border-gray-300'} transition-colors`}
                  >All</button>
                </div>
                <div className="space-y-5">
                  {/* Preference chooser appears only after a specific gender is selected */}
                  {selectedGender !== 'all' ? (
                    <div className="mt-2">
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Preference</div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {(['classic','modern','trendy'] as const).map(p => (
                          <button
                            key={p}
                            onClick={() => { setSelectedPreference(p); setSelectedStyle(''); }}
                            disabled={isProcessing}
                            className={`px-3 py-1 rounded-full text-sm border ${selectedPreference===p ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-700 border-gray-300'} ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >{p.charAt(0).toUpperCase()+p.slice(1)}</button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">Select Female or Male to choose preferences.</p>
                  )}

                  {/* Hairstyle list appears only after a preference is chosen */}
                  {selectedGender !== 'all' && selectedPreference && (
                    <div>
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{selectedGender === 'female' ? 'Female Styles' : 'Male Styles'}</div>
                      <div className="space-y-3">
                        {(filteredByPreference.length ? filteredByPreference : (selectedGender==='female' ? femaleStyles : maleStyles)).map((style) => (
                          <button
                            key={`pref-${style.id}`}
                            onClick={() => handleStyleSelection(style.id)}
                            disabled={isProcessing}
                            className={`w-full text-left p-3 rounded-lg border hover:bg-purple-50 hover:border-purple-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${selectedStyle===style.id ? 'border-purple-500 bg-purple-50' : ''}`}
                          >
                            <div className="font-medium">{style.name}</div>
                            <div className="text-sm text-gray-500">{style.category} Hair</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            {selectedAction==='recolor' && hasUserPhoto && recolorPanelOpen && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Advanced Hair Color</h2>

                {/* Mode */}
                <div className="mb-4">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Mode</div>
                  <div className="flex gap-2 flex-wrap">
                    {(['solid','highlights','ombre'] as const).map(m => (
                      <button
                        key={`mode-${m}`}
                        onClick={()=> setRecolorMode(m)}
                        className={`px-3 py-1 rounded-full text-sm border ${recolorMode===m? 'bg-purple-600 text-white border-purple-600':'bg-white text-gray-700 border-gray-300'}`}
                        title={m==='solid' ? 'Solid color mode' : (m==='highlights' ? 'Highlight streaks' : 'Gradient from mid to tips')}
                      >{m[0].toUpperCase()+m.slice(1)}</button>
                    ))}
                  </div>
                </div>

                {/* Color swatches */}
                <div className="mb-4">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Color</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {['natural_black','ash_brown','honey_blonde','copper','platinum','burgundy'].map(s => (
                      <button
                        key={`sw-${s}`}
                        onClick={()=>{ setRecolorColor(s); setRecolorCustomHex(''); setRecolorSelectedName(s.replace(/_/g,' ')); setRecolorPanelOpen(false); }}
                        className={`px-3 py-1 rounded-full text-sm border ${recolorCustomHex? 'bg-white text-gray-700 border-gray-300' : (recolorColor===s? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-700 border-gray-300')}`}
                      >{s.replace(/_/g,' ')}</button>
                    ))}
                    <div className="flex items-center gap-2 ml-2">
                      <input type="color" value={recolorCustomHex || '#000000'} onChange={(e)=> { setRecolorCustomHex(e.target.value); setRecolorSelectedName(e.target.value); setRecolorPanelOpen(false); }} className="w-9 h-9 rounded cursor-pointer" />
                      <input type="text" value={recolorCustomHex} onChange={(e)=> setRecolorCustomHex(e.target.value)} placeholder="#hex"
                        className="border rounded px-2 py-1 text-sm w-28" />
                      {recolorCustomHex && (
                        <>
                          <button className="text-xs text-gray-600 underline" onClick={()=> setRecolorCustomHex('')}>clear</button>
                          <button className="text-xs text-purple-700 underline" onClick={()=> { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(recolorCustomHex)) { setRecolorSelectedName(recolorCustomHex); setRecolorPanelOpen(false); } }}>apply</button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Strength */}
                <div className="mb-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Strength</div>
                    <div className="text-xs text-gray-500">{recolorStrength}</div>
                  </div>
                  <input type="range" min={0} max={100} value={recolorStrength} onChange={(e)=> setRecolorStrength(Number(e.target.value))} className="w-full" />
                </div>

                {/* Pattern controls */}
                {recolorMode==='highlights' && (
                  <div className="mb-4 grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Density</div>
                        <div className="text-xs text-gray-500">{hlDensity}</div>
                      </div>
                      <input type="range" min={5} max={95} value={hlDensity} onChange={(e)=> setHlDensity(Number(e.target.value))} className="w-full" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Width (px)</div>
                        <div className="text-xs text-gray-500">{hlWidth}</div>
                      </div>
                      <input type="range" min={2} max={12} value={hlWidth} onChange={(e)=> setHlWidth(Number(e.target.value))} className="w-full" />
                    </div>
                  </div>
                )}
                {recolorMode==='ombre' && (
                  <div className="mb-4 grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Start % (from top)</div>
                        <div className="text-xs text-gray-500">{ombreStart}</div>
                      </div>
                      <input type="range" min={30} max={80} value={ombreStart} onChange={(e)=> setOmbreStart(Number(e.target.value))} className="w-full" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Softness %</div>
                        <div className="text-xs text-gray-500">{ombreSoftness}</div>
                      </div>
                      <input type="range" min={10} max={60} value={ombreSoftness} onChange={(e)=> setOmbreSoftness(Number(e.target.value))} className="w-full" />
                    </div>
                  </div>
                )}

                {/* Multi-view */}
                <div className="mb-4 flex items-center gap-2">
                  <input id="mv-toggle" type="checkbox" checked={recolorMultiView} onChange={(e)=> setRecolorMultiView(e.target.checked)} />
                  <label htmlFor="mv-toggle" className="text-sm text-gray-700">Generate multi-view (front, left, right, back)</label>
                </div>

                {/* Generate button is shown in the banner; omit here to avoid duplication */}
              </div>
            )}
          </div>
        </div>
      
      

  {/* Removed right-side preference & list; they live in the left sidebar now */}

  {/* Style Results (only show when available) */}
  {results.length > 0 && (
  <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="space-y-6">
        {results.map((result) => {
          const views = getFourViews(result);
          const hasMulti = Boolean(result.styledImages || result.originalImages);
          return (
            <div key={result.id}>
              <div className={hasMulti ? "grid grid-cols-2 md:grid-cols-4 gap-3" : "grid grid-cols-1"}>
                {hasMulti ? (
                  (["front","left","right","back"] as const).map((v) => (
                    <div key={v} className="bg-white rounded-lg overflow-hidden shadow-sm h-40 w-full relative">
                      <img src={(views[v] || views.front || '') as string} alt={`${result.styleName} ${v}`} className="w-full h-full object-cover" />
                      <div className="absolute bottom-2 left-2 bg-purple-600 text-white text-xs px-2 py-1 rounded capitalize">{v}</div>
                    </div>
                  ))
                ) : (
                  <div className="bg-white rounded-lg overflow-hidden shadow-sm h-56 w-full relative">
                    <img src={(result.styledImage || result.originalImage) as string} alt={`${result.styleName} result`} className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-sm text-gray-500">Created: {result.createdAt}</p>
                <div className="flex gap-2">
                  {hasMulti ? (
                    <>
                      <button onClick={() => openMultiViewer(result.styleName, views)} className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full hover:bg-blue-200 transition-colors">View All</button>
                      <button onClick={() => downloadAllViews(views, result.styleName)} className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded-full hover:bg-green-200 transition-colors">Download All</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => { const src = (result.styledImage || result.originalImage) as string; if (src) openViewer(src, result.styleName); }} className="text-sm bg-gray-100 text-gray-700 px-3 py-1 rounded-full hover:bg-gray-200 transition-colors">View</button>
                      <button onClick={() => { const src = (result.styledImage || result.originalImage) as string; if (src) downloadImage(src, `${result.styleName}.jpg`); }} className="text-sm bg-purple-100 text-purple-700 px-3 py-1 rounded-full hover:bg-purple-200 transition-colors">Download</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
  </div>
  )}

  {/* Image Viewer Modal */}
  {viewerOpen && (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center" onClick={() => setViewerOpen(false)}>
      <div className="bg-white rounded-xl p-4 max-w-5xl w-[92vw]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-800">{viewerTitle}</h3>
          <button className="text-gray-500 hover:text-gray-800 text-2xl leading-none" onClick={() => setViewerOpen(false)}>×</button>
        </div>
        <div className="max-h-[78vh] overflow-auto">
          <img src={viewerSrc as string} alt={viewerTitle} className="w-full object-contain" />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={() => viewerSrc && downloadImage(viewerSrc, `${viewerTitle.replace(/\s+/g,'_')}.jpg`)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
          >Download</button>
          <button onClick={() => setViewerOpen(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200">Close</button>
        </div>
      </div>
    </div>
  )}
  </div>
  </div>
  );
};

export default DashboardPage;
