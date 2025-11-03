import { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface PDFUploaderProps {
  onBookUploaded: (bookId: string) => void;
}

export function PDFUploader({ onBookUploaded }: PDFUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }

    return fullText;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file');
      return;
    }

    setUploading(true);
    setError(null);
    setSuccess(false);

    try {
      const { data: bookData, error: bookError } = await supabase
        .from('medical_books')
        .insert({
          filename: file.name,
          file_path: file.name,
          processed: false,
        })
        .select()
        .single();

      if (bookError) throw bookError;

      setUploadedFile(file.name);
      setUploading(false);
      setProcessing(true);

      const text = await extractTextFromPDF(file);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-pdf`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            bookId: bookData.id,
            text: text,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to process PDF');
      }

      setProcessing(false);
      setSuccess(true);
      onBookUploaded(bookData.id);
    } catch (err: any) {
      setError(err.message);
      setUploading(false);
      setProcessing(false);
    }
  };

  return (
    <div className="pdf-uploader">
      <div className="upload-container">
        <div className="upload-icon">
          <FileText size={48} />
        </div>
        <h2>Upload Medical Textbook</h2>
        <p>Upload a PDF medical textbook to enable AI-powered question answering</p>

        <label htmlFor="pdf-upload" className="upload-button">
          <Upload size={20} />
          <span>Choose PDF File</span>
          <input
            id="pdf-upload"
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            disabled={uploading || processing}
            style={{ display: 'none' }}
          />
        </label>

        {uploading && (
          <div className="status-message uploading">
            <Loader className="spin" size={20} />
            <span>Uploading {uploadedFile}...</span>
          </div>
        )}

        {processing && (
          <div className="status-message processing">
            <Loader className="spin" size={20} />
            <span>Processing PDF and generating embeddings...</span>
            <small>This may take a few minutes depending on the book size</small>
          </div>
        )}

        {success && (
          <div className="status-message success">
            <CheckCircle size={20} />
            <span>Book uploaded and processed successfully!</span>
          </div>
        )}

        {error && (
          <div className="status-message error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
