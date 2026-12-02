// Settings of the fake API: delay of every request and a chance of a random error.
// Set errorChance to 0 if you do not want to see random errors.
export const API_CONFIG = {
  minDelay: 250,
  maxDelay: 650,
  errorChance: 0.03,
};

// Public file with the catalog, it is served like a normal static file
export const CATALOG_URL = "/api/planets.json";
