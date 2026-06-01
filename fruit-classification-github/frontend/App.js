
import React, { useState, useCallback } from 'react';
import { Upload, Camera, AlertCircle, CheckCircle, X, Info, ChevronRight, Loader } from 'lucide-react';

// ── Main App ───────────────────────────────────────────────
function App() {
  const [screen, setScreen] = useState('upload'); // upload, results, error, about
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Handle file selection
  const handleFile = useCallback((file) => {
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  }, []);

  // Drag and drop
  const onDrop = useCallback((e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleFile(file);
    }
  }, [handleFile]);

  // Upload and analyze
  const analyze = async () => {
    if (!selectedFile) return;
    setLoading(true);
    
    const formData = new FormData();
    formData.append('file', selectedFile);
    
    try {
      const response = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (data.success) {
        setResult(data);
        setScreen('results');
      } else {
        setError(data.error || 'Analysis failed');
        setScreen('error');
      }
    } catch (err) {
      setError('Failed to connect to server');
      setScreen('error');
    } finally {
      setLoading(false);
    }
  };

  // ── Screen 1: Upload ─────────────────────────────────────
  const UploadScreen = () => (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-6">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mb-2">
          FruitVision
        </h1>
        <p className="text-gray-400 text-lg">Detect • Classify • Count</p>
      </div>

      <div 
        className="w-full max-w-md border-2 border-dashed border-gray-600 rounded-2xl p-12 text-center hover:border-emerald-400 transition-colors cursor-pointer bg-gray-800"
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => document.getElementById('file-input').click()}
      >
        <input 
          id="file-input" 
          type="file" 
          accept="image/*" 
          className="hidden" 
          onChange={(e) => handleFile(e.target.files[0])}
        />
        
        {preview ? (
          <img src={preview} alt="Preview" className="max-w-full max-h-64 mx-auto rounded-lg" />
        ) : (
          <>
            <Upload className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400 mb-2">Drag & drop or click to upload</p>
            <p className="text-gray-600 text-sm">Supports JPG, PNG, WEBP</p>
          </>
        )}
      </div>

      {preview && (
        <button 
          onClick={analyze}
          disabled={loading}
          className="mt-6 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold py-3 px-8 rounded-full transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          {loading ? 'Analyzing...' : 'Analyze Fruit'}
        </button>
      )}

      <button 
        onClick={() => setScreen('about')}
        className="mt-4 text-gray-500 hover:text-emerald-400 transition-colors flex items-center gap-1"
      >
        <Info className="w-4 h-4" /> About
      </button>
    </div>
  );

  // ── Screen 2: Results ────────────────────────────────────
  const ResultsScreen = () => {
    if (!result) return null;
    
    return (
      <div className="min-h-screen bg-gray-900 text-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Results
            </h1>
            <button 
              onClick={() => { setScreen('upload'); setResult(null); setPreview(null); setSelectedFile(null); }}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <SummaryCard 
              title="Total Fruits" 
              value={result.total_count} 
              icon={<Camera className="w-5 h-5" />}
              color="bg-blue-500"
            />
            <SummaryCard 
              title="Ripe" 
              value={result.summary.ripe} 
              icon={<CheckCircle className="w-5 h-5" />}
              color="bg-green-500"
            />
            <SummaryCard 
              title="Unripe" 
              value={result.summary.unripe} 
              icon={<AlertCircle className="w-5 h-5" />}
              color="bg-yellow-500"
            />
            <SummaryCard 
              title="Overripe" 
              value={result.summary.overripe} 
              icon={<AlertCircle className="w-5 h-5" />}
              color="bg-red-500"
            />
          </div>

          {/* Annotated Image */}
          <div className="bg-gray-800 rounded-2xl p-4 mb-6">
            <h3 className="text-lg font-semibold mb-3 text-emerald-400">Detected Fruits</h3>
            <img 
              src={`data:image/png;base64,${result.annotated_image}`} 
              alt="Annotated" 
              className="w-full max-w-2xl mx-auto rounded-lg"
            />
          </div>

          {/* Per-Fruit Table */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <h3 className="text-lg font-semibold mb-3 text-emerald-400">Details</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="pb-2 text-gray-400">#ID</th>
                    <th className="pb-2 text-gray-400">Fruit</th>
                    <th className="pb-2 text-gray-400">Ripeness</th>
                    <th className="pb-2 text-gray-400">Confidence</th>
                    <th className="pb-2 text-gray-400">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {result.results.map((fruit) => (
                    <tr key={fruit.fruit_id} className="border-b border-gray-700 last:border-0">
                      <td className="py-3">{fruit.fruit_id}</td>
                      <td className="py-3 capitalize">{fruit.fruit_type}</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                          fruit.ripeness === 'ripe' ? 'bg-green-500 text-white' :
                          fruit.ripeness === 'unripe' ? 'bg-yellow-500 text-black' :
                          'bg-red-500 text-white'
                        }`}>
                          {fruit.ripeness}
                        </span>
                      </td>
                      <td className="py-3">{(fruit.confidence * 100).toFixed(1)}%</td>
                      <td className="py-3">
                        <button className="text-emerald-400 hover:text-emerald-300 text-sm flex items-center gap-1">
                          Heatmap <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ── Screen 3: Error ──────────────────────────────────────
  const ErrorScreen = () => (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-6">
      <AlertCircle className="w-20 h-20 text-red-500 mb-4" />
      <h2 className="text-2xl font-bold mb-2">No Fruits Detected</h2>
      <p className="text-gray-400 mb-6">{error || "Please upload a clear image containing fruits."}</p>
      <button 
        onClick={() => { setScreen('upload'); setError(null); setPreview(null); setSelectedFile(null); }}
        className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold py-3 px-8 rounded-full transition-all"
      >
        Try Again
      </button>
    </div>
  );

  // ── Screen 4: About ────────────────────────────────────
  const AboutScreen = () => (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
            About FruitVision
          </h1>
          <button 
            onClick={() => setScreen('upload')}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6 mb-4">
          <h3 className="text-lg font-semibold mb-2 text-emerald-400">Project</h3>
          <p className="text-gray-400">AI-powered fruit analysis system that detects fruit type, classifies ripeness, and provides visual explanations.</p>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6 mb-4">
          <h3 className="text-lg font-semibold mb-2 text-emerald-400">Model Accuracy</h3>
          <ul className="text-gray-400 space-y-2">
            <li>• Classification: 100% (EfficientNetB0)</li>
            <li>• Detection: 99.4% mAP50 (YOLOv11n)</li>
            <li>• Fruits: Apple, Banana, Orange</li>
            <li>• Ripeness: Overripe, Ripe, Unripe</li>
          </ul>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6 mb-4">
          <h3 className="text-lg font-semibold mb-2 text-emerald-400">Tech Stack</h3>
          <ul className="text-gray-400 space-y-2">
            <li>• Backend: FastAPI + PyTorch</li>
            <li>• Frontend: React + Tailwind CSS</li>
            <li>• Models: EfficientNetB0 + YOLOv11n</li>
            <li>• Deployment: Railway + Vercel</li>
          </ul>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-2 text-emerald-400">Datasets</h3>
          <ul className="text-gray-400 space-y-2">
            <li>• Fruit Ripeness (Kaggle - leftin)</li>
            <li>• LVIS Fruits & Vegetables (Kaggle - henningheyen)</li>
          </ul>
        </div>
      </div>
    </div>
  );

  // ── Helper Components ────────────────────────────────────
  const SummaryCard = ({ title, value, icon, color }) => (
    <div className="bg-gray-800 rounded-xl p-4 flex items-center gap-3">
      <div className={`${color} p-2 rounded-lg`}>
        {icon}
      </div>
      <div>
        <p className="text-gray-400 text-sm">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  );

  // ── Render ───────────────────────────────────────────────
  return (
    <div className="font-sans">
      {screen === 'upload' && <UploadScreen />}
      {screen === 'results' && <ResultsScreen />}
      {screen === 'error' && <ErrorScreen />}
      {screen === 'about' && <AboutScreen />}
    </div>
  );
}

export default App;
