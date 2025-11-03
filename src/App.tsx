import { useState } from 'react';
import { PDFUploader } from './components/PDFUploader';
import { ChatInterface } from './components/ChatInterface';

function App() {
  const [bookId, setBookId] = useState<string | null>(null);
  const [showUploader, setShowUploader] = useState(true);

  const handleBookUploaded = (id: string) => {
    setBookId(id);
    setShowUploader(false);
  };

  return (
    <div className="app">
      <div className="app-container">
        {showUploader ? (
          <div className="upload-section">
            <PDFUploader onBookUploaded={handleBookUploaded} />
            {bookId && (
              <button
                className="continue-button"
                onClick={() => setShowUploader(false)}
              >
                Continue to Chat
              </button>
            )}
          </div>
        ) : (
          <>
            <ChatInterface bookId={bookId} />
            <button
              className="upload-another-button"
              onClick={() => setShowUploader(true)}
            >
              Upload Another Book
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
