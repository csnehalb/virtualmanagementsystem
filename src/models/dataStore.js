/**
 * In-memory data storage for the virtual event management system
 */

// In-memory arrays to store data
const users = [];
const events = [];
const eventRegistrations = [];

// Helper functions to generate unique IDs
let userIdCounter = 1;
let eventIdCounter = 1;
let registrationIdCounter = 1;

/**
 * User data model
 */
class User {
  constructor({ name, email, password, role = 'attendee' }) {
    this.id = userIdCounter++;
    this.name = name;
    this.email = email;
    this.password = password; // This will be hashed
    this.role = role; // 'organizer' or 'attendee'
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }
}

/**
 * Event data model
 */
class Event {
  constructor({ title, description, date, time, location, maxParticipants, organizerId }) {
    this.id = eventIdCounter++;
    this.title = title;
    this.description = description;
    this.date = date;
    this.time = time;
    this.location = location;
    this.maxParticipants = maxParticipants || null;
    this.organizerId = organizerId;
    this.participants = [];
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  addParticipant(userId) {
    if (!this.participants.includes(userId)) {
      this.participants.push(userId);
      this.updatedAt = new Date();
      return true;
    }
    return false;
  }

  removeParticipant(userId) {
    const index = this.participants.indexOf(userId);
    if (index > -1) {
      this.participants.splice(index, 1);
      this.updatedAt = new Date();
      return true;
    }
    return false;
  }

  isFull() {
    return this.maxParticipants && this.participants.length >= this.maxParticipants;
  }
}

/**
 * Event Registration data model
 */
class EventRegistration {
  constructor({ userId, eventId, status = 'registered' }) {
    this.id = registrationIdCounter++;
    this.userId = userId;
    this.eventId = eventId;
    this.status = status; // 'registered', 'cancelled', 'attended'
    this.registeredAt = new Date();
    this.updatedAt = new Date();
  }
}

// Data access functions
const dataStore = {
  // User operations
  users: {
    getAll: () => users,
    getById: (id) => users.find(user => user.id === parseInt(id)),
    getByEmail: (email) => users.find(user => user.email === email),
    create: (userData) => {
      const user = new User(userData);
      users.push(user);
      return user;
    },
    update: (id, updates) => {
      const user = users.find(user => user.id === parseInt(id));
      if (user) {
        Object.assign(user, updates);
        user.updatedAt = new Date();
        return user;
      }
      return null;
    },
    delete: (id) => {
      const index = users.findIndex(user => user.id === parseInt(id));
      if (index > -1) {
        return users.splice(index, 1)[0];
      }
      return null;
    }
  },

  // Event operations
  events: {
    getAll: () => events,
    getById: (id) => events.find(event => event.id === parseInt(id)),
    getByOrganizer: (organizerId) => events.filter(event => event.organizerId === parseInt(organizerId)),
    create: (eventData) => {
      const event = new Event(eventData);
      events.push(event);
      return event;
    },
    update: (id, updates) => {
      const event = events.find(event => event.id === parseInt(id));
      if (event) {
        Object.assign(event, updates);
        event.updatedAt = new Date();
        return event;
      }
      return null;
    },
    delete: (id) => {
      const index = events.findIndex(event => event.id === parseInt(id));
      if (index > -1) {
        return events.splice(index, 1)[0];
      }
      return null;
    },
    addParticipant: (eventId, userId) => {
      const event = events.find(event => event.id === parseInt(eventId));
      if (event) {
        return event.addParticipant(parseInt(userId));
      }
      return false;
    },
    removeParticipant: (eventId, userId) => {
      const event = events.find(event => event.id === parseInt(eventId));
      if (event) {
        return event.removeParticipant(parseInt(userId));
      }
      return false;
    }
  },

  // Event registration operations
  registrations: {
    getAll: () => eventRegistrations,
    getById: (id) => eventRegistrations.find(reg => reg.id === parseInt(id)),
    getByUser: (userId) => eventRegistrations.filter(reg => reg.userId === parseInt(userId)),
    getByEvent: (eventId) => eventRegistrations.filter(reg => reg.eventId === parseInt(eventId)),
    getByUserAndEvent: (userId, eventId) => eventRegistrations.find(
      reg => reg.userId === parseInt(userId) && reg.eventId === parseInt(eventId)
    ),
    create: (registrationData) => {
      const registration = new EventRegistration(registrationData);
      eventRegistrations.push(registration);
      return registration;
    },
    update: (id, updates) => {
      const registration = eventRegistrations.find(reg => reg.id === parseInt(id));
      if (registration) {
        Object.assign(registration, updates);
        registration.updatedAt = new Date();
        return registration;
      }
      return null;
    },
    delete: (id) => {
      const index = eventRegistrations.findIndex(reg => reg.id === parseInt(id));
      if (index > -1) {
        return eventRegistrations.splice(index, 1)[0];
      }
      return null;
    }
  }
};

module.exports = {
  dataStore,
  User,
  Event,
  EventRegistration
};