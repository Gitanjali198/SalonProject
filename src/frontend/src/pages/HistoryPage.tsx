import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface HistoryItem {
  id: string;
  styleName: string;
  createdAt: string;
  // optional single view
  styledImage?: string;
  originalImage?: string;
  // optional multiview
  styledImages?: Partial<Record<'front' | 'left' | 'right' | 'back', string>>;
}

const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const resultsKey = useMemo(() => `hairstyleResults_${user?.id || 'guest'}`,[user?.id]);
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerSrc, setViewerSrc] = useState<string | null>(null);
  const [viewerTitle, setViewerTitle] = useState<string>('');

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
    }
  };

  useEffect(() => {
    const load = async () => {
      const fallbackFromLocal = () => {
        try {
          const raw = localStorage.getItem(resultsKey);
          if (raw) {
            const parsed = JSON.parse(raw) as HistoryItem[];
            setItems(Array.isArray(parsed) ? parsed : []);
          } else {
            setItems([]);
          }
        } catch {
          setItems([]);
        }
      };

      const token = localStorage.getItem('authToken');
      if (!token) { fallbackFromLocal(); return; }

      try {
        const res = await fetch('http://localhost:5000/api/looks/my', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) { fallbackFromLocal(); return; }
        const data = await res.json();
        if (!data.success || !Array.isArray(data.data)) { fallbackFromLocal(); return; }
        const mapped: HistoryItem[] = data.data.map((l: any) => ({
          id: l._id || l.id,
          styleName: l.styleName,
          createdAt: (l.createdAt || '').slice(0,10),
          styledImage: l.resultImageUrl,
          originalImage: l.originalImageUrl,
        }));
        setItems(mapped);
      } catch {
        fallbackFromLocal();
      }
    };
    load();
  }, [resultsKey]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Your History</h1>
          <Link to="/upload" className="bg-purple-600 text-white px-4 py-2 rounded-full hover:bg-purple-700 transition-colors">Upload New Photo</Link>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-8 text-center">
            <p className="text-gray-600 mb-4">No styles yet. Start by uploading a photo.</p>
            <Link to="/upload" className="inline-block bg-purple-600 text-white px-5 py-2 rounded-full hover:bg-purple-700 transition-colors">Upload New Photo</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <div key={item.id} className="border rounded-lg overflow-hidden bg-white shadow-sm">
                <div className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-base">{item.styleName}</h3>
                    <span className="text-sm text-gray-500">{item.createdAt}</span>
                  </div>
                  {item.styledImages && Object.values(item.styledImages).filter(Boolean).length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {(['front','left','right','back'] as const).map((v) => (
                        item.styledImages?.[v] ? (
                          <div key={v} className="bg-white rounded-lg overflow-hidden shadow-sm h-40 w-full group relative">
                            <img src={item.styledImages[v]!} alt={`${item.styleName} ${v}`} className="w-full h-full object-cover" />
                            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between opacity-95">
                              <div className="bg-purple-600 text-white text-xs px-2 py-1 rounded capitalize">{v}</div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => openViewer(item.styledImages![v]!, `${item.styleName} - ${v}`)}
                                  className="text-xs bg-white/90 text-gray-800 px-2 py-1 rounded hover:bg-white"
                                  title="View"
                                >View</button>
                                <button
                                  onClick={() => downloadImage(item.styledImages![v]!, `${item.styleName}-${v}.jpg`)}
                                  className="text-xs bg-white/90 text-gray-800 px-2 py-1 rounded hover:bg-white"
                                  title="Download"
                                >Download</button>
                              </div>
                            </div>
                          </div>
                        ) : null
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-lg overflow-hidden shadow-sm h-56 w-full relative">
                      <img src={(item.styledImage || item.originalImage) as string} alt={item.styleName} className="w-full h-full object-cover" />
                      <div className="absolute bottom-2 right-2 flex gap-2">
                        <button
                          onClick={() => openViewer((item.styledImage || item.originalImage) as string, item.styleName)}
                          className="text-xs bg-white/90 text-gray-800 px-2 py-1 rounded hover:bg-white"
                        >View</button>
                        <button
                          onClick={() => downloadImage((item.styledImage || item.originalImage) as string, `${item.styleName}.jpg`)}
                          className="text-xs bg-white/90 text-gray-800 px-2 py-1 rounded hover:bg-white"
                        >Download</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Viewer Modal */}
      {viewerOpen && viewerSrc && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center" onClick={() => setViewerOpen(false)}>
          <div className="bg-white rounded-xl p-4 max-w-5xl w-[92vw]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-800">{viewerTitle}</h3>
              <button className="text-gray-500 hover:text-gray-800 text-2xl leading-none" onClick={() => setViewerOpen(false)}>×</button>
            </div>
            <div className="max-h-[78vh] overflow-auto">
              <img src={viewerSrc} alt={viewerTitle} className="w-full object-contain" />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => downloadImage(viewerSrc, `${viewerTitle.replace(/\s+/g,'_')}.jpg`)}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
              >Download</button>
              <button onClick={() => setViewerOpen(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
