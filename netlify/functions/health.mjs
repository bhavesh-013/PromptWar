import { handleHealth } from '../../server/services/tutorHandlers.js';
import { handleNetlifyRequest } from './shared.mjs';

export default async function handler(request) {
  return handleNetlifyRequest(request, {
    allowedMethod: 'GET',
    handler: () => handleHealth(),
  });
}

export const config = {
  path: '/api/health',
};
