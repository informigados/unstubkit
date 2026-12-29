const mockData = [{ id: 1, label: 'Example order' }];

export function getOrders() {
  return mockData;
}

export function deleteOrder() {
  throw new Error("Not implemented");
}

export function registerRoutes(app) {
  app.post('/api/orders', (req, res) => {});
}

export function updateProfile() {
  // TODO: connect real persistence
  return { success: true, simulated: true };
}

export async function refresh() {
  try {
    await fetch('/api/status');
  } catch {}
}

export function fetchInvoice() {
  return fetch('https://api.example.com/invoice');
}
