import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { useApp } from '../contexts/AppContext';
import { parseResume } from '../services/gemini';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Upload, FileText, CheckCircle, X, Sparkles, Loader2, Trash2 } from 'lucide-react';
import type { Resume, ParsedResume } from '../types';

// FIX 2: Proper text extraction for PDF, DOCX, and TXT files
async function extractTextFromFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'txt') {
    return file.text();
  }

  if (ext === 'pdf') {
    // Dynamically import pdfjs-dist to extract text from PDF
    const pdfjsLib = await import('pdfjs-dist');
    // Use the unpkg CDN worker matching the installed pdfjs-dist version.
    // This avoids ?url imports and new URL(import.meta.url) — both of which
    // confuse the VS Code TS language server when the file is opened standalone.
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pageTexts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item: { str?: string }) => item.str || '')
        .join(' ');
      pageTexts.push(pageText);
    }

    const fullText = pageTexts.join('\n').trim();
    if (!fullText) throw new Error('PDF appears to be scanned or image-only. Please use a text-based PDF.');
    return fullText;
  }

  if (ext === 'docx') {
    // Use mammoth to extract raw text from DOCX
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const text = result.value.trim();
    if (!text) throw new Error('DOCX file appears to be empty or unreadable.');
    return text;
  }

  throw new Error(`Unsupported file type: .${ext}. Please upload a PDF, DOCX, or TXT file.`);
}

export default function ResumeUpload() {
  const { user, addResume, resumes, removeResume } = useApp();
  const [fileText, setFileText] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ParsedResume | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError('');
    setFileName(file.name);
    setLoading(true);

    try {
      // FIX 2: Use proper text extraction instead of file.text() on binary files
      const text = await extractTextFromFile(file);
      setFileText(text);

      // Parse with Gemini AI
      const parsed = await parseResume(text);
      setParsedData(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse file. Please try again.';
      setError(msg);
      setFileText(null);
      setParsedData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
  });

  const handleSave = () => {
    if (!parsedData || !user) return;
    const duplicate = resumes.some(
      r => r.userId === user.id && r.fileName === fileName
    );
    if (duplicate) {
      setError(`A resume named "${fileName}" is already saved. Delete it first or rename the file.`);
      return;
    }
    const resume: Resume = {
      id: `resume-${Date.now()}`,
      userId: user.id,
      fileName,
      rawText: fileText || '',
      parsedData,
      uploadedAt: new Date().toISOString(),
    };
    addResume(resume);
  };

  const myResumes = resumes.filter(r => r.userId === user?.id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Resume Parser</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Upload your resume and let AI extract key information</p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        {/* Upload Section */}
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card padding="lg">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <Upload className="w-4 h-4 text-violet-500" />
                Upload Resume
              </h3>

              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? 'border-violet-400 bg-violet-50 dark:bg-violet-900/20'
                    : 'border-slate-200 dark:border-slate-600 hover:border-violet-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isDragActive ? 'Drop your resume here' : 'Drag & drop or click to upload'}
                </p>
                <p className="text-xs text-slate-400 mt-1">Supports PDF, DOCX, TXT</p>
              </div>

              {loading && (
                <div className="mt-4 flex items-center gap-3 text-sm text-violet-600">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Extracting text and parsing with AI...
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2">
                  <X className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                </div>
              )}

              {parsedData && !loading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4"
                >
                  <div className="flex items-center gap-2 text-emerald-600 mb-3">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Parsed successfully</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 text-sm space-y-2 dark:text-slate-200">
                    <p><span className="font-medium text-slate-600 dark:text-slate-400">Name:</span> {parsedData.name || '—'}</p>
                    <p><span className="font-medium text-slate-600 dark:text-slate-400">Email:</span> {parsedData.email || '—'}</p>
                    <p><span className="font-medium text-slate-600 dark:text-slate-400">Skills:</span> {parsedData.skills?.slice(0, 5).join(', ') || '—'}{parsedData.skills?.length > 5 ? ` +${parsedData.skills.length - 5} more` : ''}</p>
                    <p><span className="font-medium text-slate-600 dark:text-slate-400">Experience:</span> {parsedData.experience?.length || 0} positions</p>
                  </div>
                  <Button onClick={handleSave} className="w-full mt-3" icon={<Sparkles className="w-4 h-4" />}>
                    Save Resume
                  </Button>
                </motion.div>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Saved Resumes */}
        <div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card padding="lg">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-500" />
                Saved Resumes
                <span className="ml-auto text-xs text-slate-400">{myResumes.length} saved</span>
              </h3>

              {myResumes.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-400">No resumes saved yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myResumes.map(resume => (
                    <motion.div
                      key={resume.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-violet-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{resume.parsedData.name || resume.fileName}</p>
                          <p className="text-xs text-slate-400">{resume.parsedData.skills?.length || 0} skills • {resume.parsedData.experience?.length || 0} positions</p>
                        </div>
                      </div>
                      <button
                        onClick={() => removeResume(resume.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}