import React, { useState, useEffect } from 'react';

// --- Types ---
interface ExchangeRates {
  [currencyCode: string]: number;
}

interface ConversionResult {
  amount: number;
  from: string;
  to: string;
  rate: number;
  result: number;
}

// --- Popular currencies to show in dropdowns ---
const POPULAR_CURRENCIES = [
  { code: 'USD', name: 'US Dollar',         flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro',              flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound',     flag: '🇬🇧' },
  { code: 'JPY', name: 'Japanese Yen',      flag: '🇯🇵' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺' },
  { code: 'CAD', name: 'Canadian Dollar',   flag: '🇨🇦' },
  { code: 'CHF', name: 'Swiss Franc',       flag: '🇨🇭' },
  { code: 'CNY', name: 'Chinese Yuan',      flag: '🇨🇳' },
  { code: 'INR', name: 'Indian Rupee',      flag: '🇮🇳' },
  { code: 'NZD', name: 'New Zealand Dollar',flag: '🇳🇿' },
  { code: 'SGD', name: 'Singapore Dollar',  flag: '🇸🇬' },
  { code: 'AED', name: 'UAE Dirham',        flag: '🇦🇪' },
];

// --- Main App ---
export default function App() {
  const [amount, setAmount]           = useState<string>('1');
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency]   = useState<string>('EUR');
  const [rates, setRates]             = useState<ExchangeRates>({});
  const [result, setResult]           = useState<ConversionResult | null>(null);
  const [loading, setLoading]         = useState<boolean>(false);
  const [ratesLoading, setRatesLoading] = useState<boolean>(false);
  const [error, setError]             = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const API_KEY = process.env.REACT_APP_EXCHANGE_API_KEY;

  // --- Fetch exchange rates when fromCurrency changes ---
  useEffect(() => {
    const fetchRates = async () => {
      setRatesLoading(true);
      setError('');

      try {
        // BUILD the endpoint — base currency changes the whole rate table
        const url = `https://v6.exchangerate-api.com/v6/${API_KEY}/latest/${fromCurrency}`;
        const response = await fetch(url);

        // CHECK status codes
        if (response.status === 401 || response.status === 403) {
          setError('Invalid API key — check your .env file.');
          return;
        }
        if (!response.ok) {
          setError(`Failed to fetch rates — status ${response.status}`);
          return;
        }

        // PARSE the JSON
        const data = await response.json();

        // the API returns { result: 'success', conversion_rates: { EUR: 0.92, ... } }
        if (data.result !== 'success') {
          setError('API returned an error — try again.');
          return;
        }

        // STORE the rates and timestamp
        setRates(data.conversion_rates);
        setLastUpdated(new Date(data.time_last_update_utc).toLocaleString());

      } catch (err) {
        setError('Network error — check your connection.');
      } finally {
        setRatesLoading(false);
      }
    };

    fetchRates();
  }, [fromCurrency]); // re-runs every time fromCurrency changes

  // --- Convert using stored rates (no extra API call needed) ---
  const convert = () => {
    const numAmount = parseFloat(amount);

    // VALIDATE the input
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!rates[toCurrency]) {
      setError('Exchange rate not available for this currency.');
      return;
    }

    setError('');
    setLoading(true);

    // CALCULATE — the rate is already in memory, no API call needed
    const rate   = rates[toCurrency];
    const converted = numAmount * rate;

    setResult({
      amount:  numAmount,
      from:    fromCurrency,
      to:      toCurrency,
      rate:    rate,
      result:  parseFloat(converted.toFixed(2)),
    });

    setLoading(false);
  };

  // --- Swap currencies ---
  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setResult(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') convert();
  };

  // --- Get currency display info ---
  const getCurrency = (code: string) =>
    POPULAR_CURRENCIES.find(c => c.code === code);

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* Header */}
        <h1 style={styles.title}>Currency Converter</h1>
        <p style={styles.subtitle}>
          Live exchange rates via ExchangeRate API
          {lastUpdated && (
            <span style={styles.updated}> · Updated {lastUpdated}</span>
          )}
        </p>

        {/* Error */}
        {error && <div style={styles.error}>{error}</div>}

        {/* Amount Input */}
        <div style={styles.section}>
          <label style={styles.label}>Amount</label>
          <input
            style={styles.input}
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter amount..."
            min="0"
          />
        </div>

        {/* Currency Selectors */}
        <div style={styles.currencyRow}>

          {/* From */}
          <div style={styles.section}>
            <label style={styles.label}>From</label>
            <select
              style={styles.select}
              value={fromCurrency}
              onChange={e => {
                setFromCurrency(e.target.value);
                setResult(null);
              }}
            >
              {POPULAR_CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <button style={styles.swapBtn} onClick={swapCurrencies} title="Swap currencies">
            ⇄
          </button>

          {/* To */}
          <div style={styles.section}>
            <label style={styles.label}>To</label>
            <select
              style={styles.select}
              value={toCurrency}
              onChange={e => {
                setToCurrency(e.target.value);
                setResult(null);
              }}
            >
              {POPULAR_CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Convert Button */}
        <button
          style={{
            ...styles.button,
            opacity: loading || ratesLoading ? 0.7 : 1,
          }}
          onClick={convert}
          disabled={loading || ratesLoading}
        >
          {ratesLoading ? 'Fetching rates...' : loading ? 'Converting...' : 'Convert'}
        </button>

        {/* Result */}
        {result && (
          <div style={styles.result}>

            {/* Main conversion */}
            <div style={styles.resultMain}>
              <span style={styles.resultFrom}>
                {result.amount.toLocaleString()} {getCurrency(result.from)?.flag} {result.from}
              </span>
              <span style={styles.equals}>=</span>
              <span style={styles.resultTo}>
                {result.result.toLocaleString()} {getCurrency(result.to)?.flag} {result.to}
              </span>
            </div>

            {/* Rate info */}
            <div style={styles.rateInfo}>
              <span>1 {result.from} = {result.rate.toFixed(4)} {result.to}</span>
              <span>1 {result.to} = {(1 / result.rate).toFixed(4)} {result.from}</span>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}

// --- Styles ---
const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
  },
  card: {
    background: '#1e293b',
    borderRadius: '16px',
    padding: '2rem',
    width: '100%',
    maxWidth: '500px',
    border: '1px solid #334155',
  },
  title: {
    fontSize: '22px',
    fontWeight: 600,
    marginBottom: '4px',
    color: '#f1f5f9',
  },
  subtitle: {
    fontSize: '13px',
    color: '#64748b',
    marginBottom: '1.5rem',
  },
  updated: {
    color: '#475569',
  },
  error: {
    background: '#450a0a',
    border: '1px solid #991b1b',
    color: '#fca5a5',
    borderRadius: '8px',
    padding: '10px 14px',
    fontSize: '13px',
    marginBottom: '1rem',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
  },
  label: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  input: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid #334155',
    background: '#0f172a',
    color: '#f1f5f9',
    fontSize: '16px',
    outline: 'none',
    width: '100%',
  },
  currencyRow: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    margin: '1rem 0',
  },
  select: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid #334155',
    background: '#0f172a',
    color: '#f1f5f9',
    fontSize: '13px',
    outline: 'none',
    width: '100%',
    cursor: 'pointer',
  },
  swapBtn: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #334155',
    background: '#0f172a',
    color: '#93c5fd',
    fontSize: '18px',
    cursor: 'pointer',
    flexShrink: 0,
    marginBottom: '0px',
  },
  button: {
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: 'none',
    background: '#3b82f6',
    color: '#fff',
    fontSize: '15px',
    fontWeight: 500,
    cursor: 'pointer',
    marginTop: '0.5rem',
  },
  result: {
    marginTop: '1.5rem',
    background: '#0f172a',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid #334155',
  },
  resultMain: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '1rem',
  },
  resultFrom: {
    fontSize: '18px',
    color: '#94a3b8',
  },
  equals: {
    fontSize: '14px',
    color: '#475569',
  },
  resultTo: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#f1f5f9',
  },
  rateInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#475569',
    borderTop: '1px solid #1e293b',
    paddingTop: '10px',
    flexWrap: 'wrap',
    gap: '4px',
  },
};