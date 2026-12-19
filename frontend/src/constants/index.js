export const imageSources = {
  wedding: '/eventType/wedding.jpg',
  party: '/eventType/party.jpg',
  entertainment: '/eventType/concert.jpg'
};
export const features = [
  { title: 'Event Creation', description: 'Create a events with all services needed for that event.', iconKey: 'calendar' },
  { title: 'Location-Based Search', description: 'Find venues near your specified location.', iconKey: 'location' },
  { title: 'Event To-Dos & Attendees List', description: 'Organize your tasks and attendees.', iconKey: 'clipboard' },
  { title: 'Digital Invitations', description: 'Create custom invitations with Canva templates.', iconKey: 'mail' },
  { title: 'Notifications', description: 'Send details about event via email.', iconKey: 'bell' },
  { title: 'Service Provider Listings', description: 'List your service like caterers, decorators, and more.', iconKey: 'office' },
];

export const canvaLink = {
  wedding : 'https://www.canva.com/search?q=wedding',
  party : 'https://www.canva.com/search?q=party%20posters',
  entertainment : 'https://www.canva.com/search?q=entertainment%20posters'
}

export const eventCategories = {
  wedding: [
    'Catering', 
    'Decorating', 
    'Photography', 
    'Venue', 
    'Music', 
    'Emcee', 
    'Makeup', 
    'Cakeshop', 
    'Purohit'
  ],
  party: [
    'Catering', 
    'Decorating', 
    'Photography', 
    'Venue', 
    'Music', 
    'Emcee', 
    'Cakeshop'
  ],
  entertainment: [
    'Catering', 
    'Decorating', 
    'Photography', 
    'Venue', 
    'Music', 
    'Emcee'
  ]
};


export const eventCategoryImageSources = {
  'Cakeshop' : '/serviceCategory/cakeshop.jpg',
  'Decorating' : '/serviceCategory/decor.jpg',
  'Photography': '/serviceCategory/photography.jpeg', 
  'Venue' : '/serviceCategory/venue.jpg', 
  'Music' : '/serviceCategory/music.JPG', 
  'Emcee' : '/serviceCategory/emcee.jpg', 
  'Makeup' : '/serviceCategory/makeup.jpg', 
  'Catering' : '/serviceCategory/cater.jpg', 
  'Purohit' : '/serviceCategory/purohit.webp'
}

export const serviceCategories = ['Catering', 'Decorating', 'Photography', 'Venue', 'Music', 'Emcee', 'Makeup', 'Cakeshop','Purohit'];

export const MAX_NAME_LENGTH = 50;
export const MAX_PROVIDER_NAME_LENGTH = 60;
export const MAX_EVENT_NAME_LENGTH = 80;