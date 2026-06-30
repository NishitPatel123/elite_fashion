const fallbackHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

export const API_BASE_URL =
  process.env.REACT_APP_BACKEND_URL || `http://${fallbackHost}:8001`;

export const UPI_ID = process.env.REACT_APP_UPI_ID || 'elitefashion@upi';
export const UPI_NAME = process.env.REACT_APP_UPI_NAME || 'Elite Fashion';
