import { url } from "@/conf";
import { getAuthHeaders } from "./authService";

const eventCreatorService = {
  getServicesCategory : async (category,location)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/categoryServices/${category}?location=${encodeURIComponent(location || '')}`, {
        method: 'GET',
        credentials: 'include', 
        headers: {
          ...getAuthHeaders(),
        },
      });
  
      if (response.ok) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error fetching category services :', error);
      return null; 
    }
  },
  getServiceDetails : async (serviceId)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/service/${serviceId}`, {
        method: 'GET',
        credentials: 'include', 
        headers: {
          ...getAuthHeaders(),
        },
      });
  
      if (response.ok) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error fetching service details :', error);
      return null; 
    }
  },
  getServicesBatch : async (emails)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/services/batch`, {
        method: 'POST',
        credentials: 'include', 
        headers: {
          'Content-Type': 'application/json', 
          ...getAuthHeaders(),
        },
        body : emails
      });
  
      if (response.ok) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error fetching services details batch :', error);
      return null; 
    }
  },
  createEvent : async (details)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/event/createEvent`, {
        method: 'POST',
        credentials: 'include', 
        headers: {
          'Content-Type': 'application/json', 
          ...getAuthHeaders(),
        },
        body: JSON.stringify(details),
      });
  
      if (response.status === 201) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error creating event :', error);
      return null; 
    }
  },
  getEventDetails : async (eventId)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/event/${eventId}`, {
        method: 'GET',
        credentials: 'include', 
        headers: {
          ...getAuthHeaders(),
        },
      });
  
      if (response.ok) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error fetching event details :', error);
      return null; 
    }
  },
  updateEventDetails : async (eventId,updateTodoParticipants)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/event/updateTodoParticipants/${eventId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include', 
        body: JSON.stringify(updateTodoParticipants),
      })


    if (response.ok) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error updating todo and participant details :', error);
      return null; 
    }
  },
  deleteEvents : async (deleteEventIds)=>{
    try {
      const response = await fetch(`${url}/api/eventCreator/event/deleteEvents`, {
        method: 'DELETE',
        credentials: 'include', 
        headers: {
          'Content-Type': 'application/json',
        },
        body : deleteEventIds
      });
  
      if (response.ok) {
        const data = await response.json();
        return data; 
      } 
      else if (response.status === 403 || response.status === 401){
        return response;
      } 
      else {
        return null; 
      }
    } catch (error) {
      console.error('Error deleting event details :', error);
      return null; 
    }
  },
  updateServiceStatus: async (eventId, serviceId, status) => {
    try {
      const response = await fetch(`${url}/api/eventCreator/event/${eventId}/service/${serviceId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        const data = await response.json();
        return data;
      } else if (response.status === 403 || response.status === 401) {
        return response;
      } else {
        return null;
      }
    } catch (error) {
      console.error('Error updating service status by creator:', error);
      return null;
    }
  },
  getPendingRequests: async () => {
    try {
      const response = await fetch(`${url}/api/eventCreator/pending-requests`, {
        method: 'GET',
        headers: {
          ...getAuthHeaders(),
        },
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        return data.pendingRequests || [];
      } else {
        return [];
      }
    } catch (error) {
      console.error('Error fetching creator pending requests:', error);
      return [];
    }
  },
  sendEventInvites: async (eventId, recipientIds) => {
    try {
      const response = await fetch(`${url}/api/eventCreator/event/${eventId}/send-invites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({ recipientIds }),
      });

      if (response.ok) {
        const data = await response.json();
        return data;
      } else {
        const errorData = await response.json().catch(() => ({}));
        return { error: errorData.error || 'Failed to send invitations' };
      }
    } catch (error) {
      console.error('Error sending event invites:', error);
      return { error: 'Network error while sending invitations' };
    }
  },
  uploadInvitationMedia: async (eventId, file) => {
    try {
      const formData = new FormData();
      formData.append('invitationFile', file);

      const response = await fetch(`${url}/api/eventCreator/event/${eventId}/invitation-media`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: formData,
      });

      if (response.ok) {
        return await response.json();
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to upload invitation file');
      }
    } catch (error) {
      console.error('Error uploading invitation file:', error);
      throw error;
    }
  },
  deleteInvitationMedia: async (eventId) => {
    try {
      const response = await fetch(`${url}/api/eventCreator/event/${eventId}/invitation-media`, {
        method: 'DELETE',
        headers: {
          ...getAuthHeaders(),
        },
        credentials: 'include',
      });

      if (response.ok) {
        return await response.json();
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to delete invitation file');
      }
    } catch (error) {
      console.error('Error deleting invitation file:', error);
      throw error;
    }
  },
  downloadInvitationFile: async (downloadUrl, fallbackFileName = 'Invitation') => {
    const response = await fetch(downloadUrl, { credentials: 'omit' });
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || 'Unable to download invitation file right now.');
    }

    const blob = await response.blob();
    let filename = fallbackFileName;

    const disposition = response.headers.get('content-disposition') || '';
    const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const asciiMatch = disposition.match(/filename="([^"]+)"/i);
    if (utf8Match?.[1]) {
      filename = decodeURIComponent(utf8Match[1]);
    } else if (asciiMatch?.[1]) {
      filename = asciiMatch[1];
    }

    if (!/\.[a-z0-9]{2,5}$/i.test(filename)) {
      const ct = (response.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('pdf')) filename += '.pdf';
      else if (ct.includes('jpeg') || ct.includes('jpg')) filename += '.jpg';
      else if (ct.includes('webp')) filename += '.webp';
      else if (ct.includes('png')) filename += '.png';
    }

    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  },
  toggleRsvpLock: async (eventId, rsvpLocked) => {
    try {
      const response = await fetch(`${url}/api/eventCreator/event/${eventId}/rsvp-lock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({ rsvpLocked }),
      });

      if (response.ok) {
        return await response.json();
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to update RSVP lock status');
      }
    } catch (error) {
      console.error('Error toggling RSVP lock:', error);
      throw error;
    }
  },
}
export default eventCreatorService;
