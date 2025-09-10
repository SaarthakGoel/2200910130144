import { useState } from 'react';
import './App.css';
import { Log } from './logger';

const URLShortenerPage = ({ shortenUrls, handleShorten, error, loading }) => {

  const [longUrl, setLongUrl] = useState('');
  const [validity, setValidity] = useState('');
  const [shortcode, setShortcode] = useState('');
  const [formError, setFormError] = useState('');

  const handleFormSubmit = () => {
    setFormError('');
    if (!longUrl) {
      const msg = 'URL cannot be empty.';
      Log('frontend', 'warn', 'validation', msg);
      setFormError(msg);
      return;
    }
    if (!isValidUrl(longUrl)) {
      const msg = 'Invalid URL format. Please include http:// or https://';
      Log('frontend', 'warn', 'validation', msg);
      setFormError(msg);
      return;
    }
    handleShorten({
      longUrl,
      validity: validity ? parseInt(validity, 10) : 30,
      shortCode: shortcode || undefined
    });
    setLongUrl('');
    setValidity('');
    setShortcode('');
  };

  const isValidUrl = (url) => {
    try {
      new URL(url);
      return url.startsWith('http://') || url.startsWith('https://');
    } catch (_) {
      return false;
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h1 className="title">URL Shortener</h1>
        <div className="form-group">
          <input
            type="url"
            placeholder="Original Long URL (e.g., https://example.com)"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            className="input-field full-width"
          />
          <div className="input-row">
            <input
              type="number"
              placeholder="Validity (minutes, default: 30)"
              value={validity}
              min="1"
              onChange={(e) => setValidity(e.target.value)}
              className="input-field half-width"
            />
            <input
              type="text"
              placeholder="Optional Shortcode"
              value={shortcode}
              onChange={(e) => setShortcode(e.target.value)}
              className="input-field half-width"
            />
          </div>
          {(formError || error) && <p className="error-message">{formError || error}</p>}
          <button
            onClick={handleFormSubmit}
            disabled={loading}
            className="button primary-button full-width"
          >
            {loading ? 'Shortening...' : 'Shorten URL'}
          </button>
        </div>

        {shortenUrls.length > 0 && (
          <div className="url-list-section">
            <h2 className="list-title">Your Recently Shortened URLs</h2>
            <ul className="url-list">
              {shortenUrls.map((url, index) => (
                <li key={index} className="url-item">
                  <div className="url-details">
                    <p className="url-original">Original: <a href={url.longUrl} target="_blank" rel="noopener noreferrer">{url.longUrl}</a></p>
                    <p className="url-shortened">Shortened:
                      <a href={url.shortLink} target="_blank" rel="noopener noreferrer" className="shortlink">
                        {url.shortLink}
                      </a>
                    </p>
                    <p className="url-expiry">Expires: {new Date(url.expiry).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

const AllStatsPage = ({ allStats, setCurrentPage, loading, error }) => {
  if (loading) {
    return (
      <div className="container">
        <div className="card centered-text"><p className="message">Loading statistics...</p></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="card centered-text">
          <p className="error-message">{error}</p>
          <button onClick={() => setCurrentPage('shortener')} className="button primary-button">Go Back</button>
        </div>
      </div>
    );
  }

  if (!allStats || allStats.length === 0) {
    return (
      <div className="container">
        <div className="card centered-text">
          <p className="message">No URL statistics found. Shorten a URL on the main page first!</p>
          <button onClick={() => setCurrentPage('shortener')} className="button primary-button">Go Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h1 className="title">All URL Statistics</h1>
        <div className="url-list-section">
          <ul className="url-list">
            {allStats.map((stat, index) => (
              <li key={index} className="url-item stats-item"> {/* Added a new class for styling if needed */}
                <div className="stats-details">
                  <p><strong>Original URL:</strong> {stat.longUrl}</p>
                  <p><strong>Shortlink:</strong> <a href={stat.shortLink} target="_blank" rel="noopener noreferrer">{stat.shortLink}</a></p>
                  <p><strong>Total Clicks:</strong> {stat.ClicksData.length}</p>
                  <p><strong>Created:</strong> {new Date(stat.createdAt).toLocaleString()}</p>
                  <p><strong>Expires:</strong> {new Date(stat.expiry).toLocaleString()}</p>
                </div>
                {stat.ClicksData.length > 0 && (
                  <div className="click-data-section">
                    <h2 className="list-title">Detailed Click Data</h2>
                    <ul className="click-list">
                      {stat.ClicksData.map((click, i) => (
                        <li key={i} className="click-item">
                          <p><strong>Timestamp:</strong> {new Date(click.timestamp).toLocaleString()}</p>
                          <p><strong>Source (User Agent):</strong> {click.source}</p>
                          <p><strong>Location (IP):</strong> {click.location}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
        <button onClick={() => setCurrentPage('shortener')} className="button primary-button full-width">
          Go Back
        </button>
      </div>
    </div>
  );
};

const App = () => {
  const [currentPage, setCurrentPage] = useState('shortener');
  const [shortenUrls, setShortenUrls] = useState([]);
  const [allStats, setAllStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleShorten = async ({ longUrl, validity, shortCode }) => {
    setLoading(true);
    setError('');
    Log('frontend', 'info', 'api', `Attempting to shorten URL: ${longUrl}`);
    try {
      const res = await fetch('http://localhost:5000/shorturls', {
        method: 'POST',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ longUrl, validity: validity * 60, shortCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error shortening URL');
      Log('frontend', 'info', 'api', `Successfully shortened URL. Shortlink: ${data.shortLink}`);
      setShortenUrls(prevUrls => [{ longUrl, ...data }, ...prevUrls]); // Add new URL to the top
    } catch (e) {
      Log('frontend', 'error', 'api', `Network or server error: ${e.message}`);
      setError(e.message);
    }
    setLoading(false);
  };

  const fetchAllStats = async () => {
    setLoading(true);
    setError('');
    Log('frontend', 'info', 'api', `Fetching all stats`);
    try {
      const res = await fetch(`http://localhost:5000/stats/all`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not fetch stats');
      Log('frontend', 'info', 'api', `Successfully fetched ${data.length} stat items.`);
      setAllStats(data);
    } catch (e) {
      Log('frontend', 'error', 'api', `Network or server error on stats fetch: ${e.message}`);
      setError(e.message);
      setAllStats([]);
    }
    setLoading(false);
  };

  const handleNavigateToStats = async () => {
    setCurrentPage('stats');
    await fetchAllStats();
  };

  return (
    <div className="app-container">
      <div className="navigation-bar">
        <button
          onClick={() => setCurrentPage('shortener')}
          className={`nav-button ${currentPage === 'shortener' ? 'active' : ''}`}
        >
          URL Shortener
        </button>
        <button
          onClick={handleNavigateToStats}
          className={`nav-button ${currentPage === 'stats' ? 'active' : ''}`}
        >
          URL Statistics
        </button>
      </div>
      {currentPage === 'shortener' && (
        <URLShortenerPage
          shortenUrls={shortenUrls}
          handleShorten={handleShorten}
          error={error}
          loading={loading}
        />
      )}
      {currentPage === 'stats' && (
        <AllStatsPage
          allStats={allStats}
          setCurrentPage={setCurrentPage}
          loading={loading}
          error={error}
        />
      )}
    </div>
  );
};

export default App;