import { handleTutorSolution } from '../../server/services/tutorHandlers.js';
import { handleNetlifyRequest } from './shared.mjs';

export default async function handler(request) {
  return handleNetlifyRequest(request, {
    allowedMethod: 'POST',
    handler: (payload) => handleTutorSolution(payload),
  });
}

export const config = {
  path: '/api/tutor/solution',
};
