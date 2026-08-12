import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { FolderLock, UploadCloud, FileText, Download, CheckCircle, AlertCircle, File, Sparkles } from 'lucide-react';

const DocumentsPage = () => {
  const [documents, setDocuments] = useState([]);
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  const { role } = useAuth();

  useEffect(() => {
    fetchDocuments();
    fetchCases();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/documents/all');
      if (res.data.success) {
        setDocuments(res.data.documents);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCases = async () => {
    try {
      const res = await axiosInstance.get('/cases');
      if (res.data.success && res.data.cases.length > 0) {
        setCases(res.data.cases);
        setSelectedCaseId(res.data.cases[0].case_id);
      }
    } catch (err) {
      console.error('Failed to fetch cases:', err);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedCaseId || !file) return;

    // Validate size (max 15MB)
    if (file.size > 15 * 1024 * 1024) {
      setMessage('File size exceeds 15MB threshold limit.');
      return;
    }

    setUploading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('case_id', selectedCaseId);
      formData.append('document', file);
      formData.append('file_name', file.name);
      formData.append('mime_type', file.type);
      formData.append('file_size', file.size);

      const res = await axiosInstance.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        setMessage('Evidentiary document successfully uploaded & vault encrypted.');
        setFile(null);
        fetchDocuments();
      }
    } catch (err) {
      console.error('Document upload failed:', err);
      setMessage('Upload error. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <FolderLock className="w-6 h-6 text-amber-400" />
          Evidentiary Vault & Case Files Hub
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          Secure document repository for contracts, police reports, financial statements, and evidentiary records.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Drag and Drop Upload Area */}
        <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-amber-400" />
            Upload Evidentiary Files
          </h3>

          {cases.length === 0 ? (
            <p className="text-xs text-slate-400">
              Please create an active case before uploading evidentiary documents.
            </p>
          ) : (
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Associate with Case
                </label>
                <select
                  value={selectedCaseId}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {cases.map(c => (
                    <option key={c.case_id} value={c.case_id}>{c.title}</option>
                  ))}
                </select>
              </div>

              {/* Drag-and-drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`p-6 border-2 border-dashed rounded-2xl text-center transition-all cursor-pointer ${
                  dragActive
                    ? 'border-amber-400 bg-amber-500/10'
                    : file
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'
                }`}
              >
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload-input"
                />
                <label htmlFor="file-upload-input" className="cursor-pointer block space-y-2">
                  <UploadCloud className={`w-10 h-10 mx-auto ${file ? 'text-emerald-400' : 'text-slate-500'}`} />
                  {file ? (
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-100 truncate max-w-[200px] mx-auto">{file.name}</div>
                      <div className="text-[10px] text-emerald-400 font-semibold">{(file.size / 1024).toFixed(1)} KB Ready</div>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">Drag & drop files here</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">or click to browse local files (PDF, DOCX, PNG, JPG)</span>
                    </div>
                  )}
                </label>
              </div>

              {message && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!file || uploading}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all disabled:opacity-40"
              >
                {uploading ? 'Encrypting & Storing File...' : 'Upload & Encrypt in Vault'}
              </button>
            </form>
          )}
        </div>

        {/* List of Stored Documents */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400" />
            Vault Document Index ({documents.length})
          </h3>

          {loading ? (
            <div className="glass-card p-8 text-center text-slate-400 text-xs">
              Opening vault index...
            </div>
          ) : documents.length === 0 ? (
            <div className="glass-card p-8 text-center text-slate-400 text-xs">
              No evidentiary files uploaded to vault yet.
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map(doc => (
                <div key={doc.document_id} className="glass-card p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-3.5 truncate pr-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center border border-slate-800 shrink-0">
                      <File className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-xs font-bold text-white truncate">{doc.file_name}</h4>
                      <div className="text-[10px] text-slate-400 flex items-center space-x-3 mt-0.5">
                        <span>Case: <strong className="text-slate-300">{doc.case_title || `Case #${doc.case_id}`}</strong></span>
                        <span>•</span>
                        <span>Size: <strong>{(doc.file_size / 1024).toFixed(1)} KB</strong></span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800 flex items-center space-x-1.5 text-xs font-bold shrink-0 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentsPage;
