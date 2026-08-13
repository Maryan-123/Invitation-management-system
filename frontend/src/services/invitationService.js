import axios from 'axios';
import { getApiBaseUrl } from './apiConfig';

const API_BASE_URL = getApiBaseUrl();
const API_URL = `${API_BASE_URL}/invitations`;

const invitationService = {
  getBatches: async (eventId) => {
    const response = await axios.get(`${API_URL}/batches/${eventId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data;
  },

  createBatch: async (eventId, batchName, totalCount, qtyPerPerson = 1) => {
    const response = await axios.post(`${API_URL}/batches`, {
      event_id: eventId,
      batch_name: batchName,
      total_count: totalCount,
      qty_per_person: qtyPerPerson
    }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data;
  },

  verifyInvitation: async (token) => {
    const response = await axios.post(`${API_URL}/verify`, { token });
    return response.data;
  },

  validateBatchCapacity: async (eventId, invitationsPerParticipant = 2) => {
    const response = await axios.post(`${API_URL}/validate-batch`, {
      eventId,
      invitationsPerParticipant
    }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data.data;
  },

  generateBatchInvitations: async (eventId, invitationsPerParticipant = 2) => {
    const response = await axios.post(`${API_URL}/generate-batch`, {
      eventId,
      invitationsPerParticipant
    }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data;
  }
};

export default invitationService;
