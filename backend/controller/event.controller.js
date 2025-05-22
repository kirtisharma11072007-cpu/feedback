import Event from '../models/Event.model.js';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const getEvents = async (req, res) => {
  try {
    const events = await Event.find({ is_deleted: false })
      .sort({ 'dateRange.startDate': -1 })
      .lean();

    const formattedEvents = events.map(event => ({
      ...event,
      dateRange: {
        startDate: event.dateRange.startDate.toISOString(),
        endDate: event.dateRange.endDate.toISOString()
      }
    }));

    res.json(formattedEvents);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createEvent = async (req, res) => {
  try {
    const metadata = initializeMetadata(req);
    const eventData = {
      ...req.body,
      dateRange: {
        startDate: req.body.dateRange.startDate,
        endDate: req.body.dateRange.endDate || req.body.dateRange.startDate
      },
      metadata,
      is_disabled: false,
      is_deleted: false
    };
    
    const event = new Event(eventData);
    await event.save();
    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    const updatedMetadata = updateDocumentMetadata(req, event.metadata);
    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        metadata: updatedMetadata
      },
      { new: true }
    );
    res.json(updatedEvent);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const updatedMetadata = updateDocumentMetadata(req, event.metadata);
    await Event.findByIdAndUpdate(req.params.id, {
      is_deleted: true,
      is_disabled: true,
      deletion_date: new Date(),
      metadata: updatedMetadata
    });
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
