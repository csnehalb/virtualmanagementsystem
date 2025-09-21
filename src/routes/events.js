const express = require('express');
const { dataStore } = require('../models/dataStore');
const { authenticate, authorize, authorizeEventOrganizer } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/events
 * Get all events (public)
 */
router.get('/', (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    
    let events = dataStore.events.getAll();
    
    // Filter by search term if provided
    if (search) {
      const searchTerm = search.toLowerCase();
      events = events.filter(event => 
        event.title.toLowerCase().includes(searchTerm) ||
        event.description.toLowerCase().includes(searchTerm) ||
        event.location.toLowerCase().includes(searchTerm)
      );
    }
    
    // Sort by date (upcoming events first)
    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Pagination
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const paginatedEvents = events.slice(startIndex, endIndex);
    
    // Add organizer info and participant count to each event
    const enrichedEvents = paginatedEvents.map(event => {
      const organizer = dataStore.users.getById(event.organizerId);
      return {
        ...event,
        organizer: organizer ? { id: organizer.id, name: organizer.name, email: organizer.email } : null,
        participantCount: event.participants.length,
        isFullyBooked: event.isFull()
      };
    });
    
    res.json({
      success: true,
      message: 'Events retrieved successfully.',
      data: {
        events: enrichedEvents,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(events.length / limitNum),
          totalEvents: events.length,
          hasNextPage: endIndex < events.length,
          hasPrevPage: pageNum > 1
        }
      }
    });
    
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/events/:id
 * Get a specific event by ID
 */
router.get('/:id', (req, res) => {
  try {
    const eventId = req.params.id;
    const event = dataStore.events.getById(eventId);
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }
    
    // Add organizer info and participant details
    const organizer = dataStore.users.getById(event.organizerId);
    const participants = event.participants.map(participantId => {
      const participant = dataStore.users.getById(participantId);
      return participant ? { 
        id: participant.id, 
        name: participant.name, 
        email: participant.email 
      } : null;
    }).filter(Boolean);
    
    const enrichedEvent = {
      ...event,
      organizer: organizer ? { 
        id: organizer.id, 
        name: organizer.name, 
        email: organizer.email 
      } : null,
      participants,
      participantCount: event.participants.length,
      isFullyBooked: event.isFull()
    };
    
    res.json({
      success: true,
      message: 'Event retrieved successfully.',
      data: {
        event: enrichedEvent
      }
    });
    
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/events
 * Create a new event (organizers only)
 */
router.post('/', authenticate, authorize(['organizer']), (req, res) => {
  try {
    const { title, description, date, time, location, maxParticipants } = req.body;
    
    // Validate required fields
    if (!title || !description || !date || !time || !location) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, date, time, and location are required.'
      });
    }
    
    // Validate date format and ensure it's in the future
    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format.'
      });
    }
    
    if (eventDate < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Event date must be in the future.'
      });
    }
    
    // Validate maxParticipants if provided
    if (maxParticipants && (isNaN(maxParticipants) || maxParticipants < 1)) {
      return res.status(400).json({
        success: false,
        message: 'Maximum participants must be a positive number.'
      });
    }
    
    // Create event
    const eventData = {
      title: title.trim(),
      description: description.trim(),
      date: eventDate.toISOString().split('T')[0], // Store as YYYY-MM-DD
      time: time.trim(),
      location: location.trim(),
      maxParticipants: maxParticipants ? parseInt(maxParticipants) : null,
      organizerId: req.user.id
    };
    
    const event = dataStore.events.create(eventData);
    
    // Add organizer info to response
    const organizer = dataStore.users.getById(event.organizerId);
    const enrichedEvent = {
      ...event,
      organizer: organizer ? { 
        id: organizer.id, 
        name: organizer.name, 
        email: organizer.email 
      } : null,
      participantCount: 0,
      isFullyBooked: false
    };
    
    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: {
        event: enrichedEvent
      }
    });
    
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * PUT /api/events/:id
 * Update an event (event organizer only)
 */
router.put('/:id', authenticate, authorizeEventOrganizer, (req, res) => {
  try {
    const { title, description, date, time, location, maxParticipants } = req.body;
    const event = req.event; // Set by authorizeEventOrganizer middleware
    
    const updates = {};
    
    // Validate and add fields if provided
    if (title) updates.title = title.trim();
    if (description) updates.description = description.trim();
    if (location) updates.location = location.trim();
    if (time) updates.time = time.trim();
    
    if (date) {
      const eventDate = new Date(date);
      if (isNaN(eventDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid date format.'
        });
      }
      
      if (eventDate < new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Event date must be in the future.'
        });
      }
      
      updates.date = eventDate.toISOString().split('T')[0];
    }
    
    if (maxParticipants !== undefined) {
      if (maxParticipants !== null && (isNaN(maxParticipants) || maxParticipants < 1)) {
        return res.status(400).json({
          success: false,
          message: 'Maximum participants must be a positive number or null.'
        });
      }
      
      // Check if reducing maxParticipants would exceed current participants
      if (maxParticipants && maxParticipants < event.participants.length) {
        return res.status(400).json({
          success: false,
          message: `Cannot reduce maximum participants below current participant count (${event.participants.length}).`
        });
      }
      
      updates.maxParticipants = maxParticipants ? parseInt(maxParticipants) : null;
    }
    
    // Update event
    const updatedEvent = dataStore.events.update(event.id, updates);
    
    // Add organizer info to response
    const organizer = dataStore.users.getById(updatedEvent.organizerId);
    const enrichedEvent = {
      ...updatedEvent,
      organizer: organizer ? { 
        id: organizer.id, 
        name: organizer.name, 
        email: organizer.email 
      } : null,
      participantCount: updatedEvent.participants.length,
      isFullyBooked: updatedEvent.isFull()
    };
    
    res.json({
      success: true,
      message: 'Event updated successfully.',
      data: {
        event: enrichedEvent
      }
    });
    
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * DELETE /api/events/:id
 * Delete an event (event organizer only)
 */
router.delete('/:id', authenticate, authorizeEventOrganizer, (req, res) => {
  try {
    const event = req.event; // Set by authorizeEventOrganizer middleware
    
    // Remove all registrations for this event
    const registrations = dataStore.registrations.getByEvent(event.id);
    registrations.forEach(registration => {
      dataStore.registrations.delete(registration.id);
    });
    
    // Delete the event
    dataStore.events.delete(event.id);
    
    res.json({
      success: true,
      message: 'Event deleted successfully.'
    });
    
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/events/organizer/my-events
 * Get events organized by the current user
 */
router.get('/organizer/my-events', authenticate, authorize(['organizer']), (req, res) => {
  try {
    const events = dataStore.events.getByOrganizer(req.user.id);
    
    // Sort by date (upcoming events first)
    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Add participant count to each event
    const enrichedEvents = events.map(event => ({
      ...event,
      participantCount: event.participants.length,
      isFullyBooked: event.isFull()
    }));
    
    res.json({
      success: true,
      message: 'Your events retrieved successfully.',
      data: {
        events: enrichedEvents
      }
    });
    
  } catch (error) {
    console.error('Get organizer events error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;