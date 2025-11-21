// Shared Kafka Producer Utility
// Used by Booking Service and Owner Service to publish events

const { Kafka } = require('kafkajs');

class KafkaProducer {
  constructor() {
    this.kafka = new Kafka({
      clientId: 'airbnb-clone',
      brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
      retry: {
        initialRetryTime: 100,
        retries: 8
      }
    });

    this.producer = this.kafka.producer();
    this.isConnected = false;
  }

  async connect() {
    try {
      await this.producer.connect();
      this.isConnected = true;
      console.log('✅ Kafka Producer connected');
    } catch (error) {
      console.error('❌ Kafka Producer connection failed:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.isConnected) {
      await this.producer.disconnect();
      this.isConnected = false;
      console.log('🔌 Kafka Producer disconnected');
    }
  }

  /**
   * Publish a booking-created event
   * @param {Object} bookingData - The booking details
   */
  async publishBookingCreated(bookingData) {
    try {
      if (!this.isConnected) {
        console.warn('⚠️ Kafka Producer not connected, attempting to connect...');
        await this.connect();
      }

      const message = {
        topic: 'booking-created',
        messages: [
          {
            key: bookingData.bookingId.toString(),
            value: JSON.stringify({
              bookingId: bookingData.bookingId,
              propertyId: bookingData.property_id,
              travelerId: bookingData.traveler_id,
              ownerId: bookingData.owner_id,
              startDate: bookingData.start_date,
              endDate: bookingData.end_date,
              totalPrice: bookingData.total_price,
              numberOfGuests: bookingData.number_of_guests,
              status: bookingData.status,
              timestamp: new Date().toISOString()
            }),
            headers: {
              'event-type': 'booking-created'
            }
          }
        ]
      };

      await this.producer.send(message);
      console.log(`📤 [Kafka] Published booking-created event: ${bookingData.bookingId}`);
      return true;
    } catch (error) {
      console.error('❌ [Kafka] Failed to publish booking-created event:', error);
      return false;
    }
  }

  /**
   * Publish a booking-status-update event
   * @param {Object} statusData - The status update details
   */
  async publishBookingStatusUpdate(statusData) {
    try {
      if (!this.isConnected) {
        console.warn('⚠️ Kafka Producer not connected, attempting to connect...');
        await this.connect();
      }

      const message = {
        topic: 'booking-status-update',
        messages: [
          {
            key: statusData.bookingId.toString(),
            value: JSON.stringify({
              bookingId: statusData.bookingId,
              status: statusData.status,
              propertyId: statusData.property_id,
              travelerId: statusData.traveler_id,
              ownerId: statusData.owner_id,
              timestamp: new Date().toISOString()
            }),
            headers: {
              'event-type': 'booking-status-update'
            }
          }
        ]
      };

      await this.producer.send(message);
      console.log(`📤 [Kafka] Published booking-status-update event: ${statusData.bookingId} -> ${statusData.status}`);
      return true;
    } catch (error) {
      console.error('❌ [Kafka] Failed to publish booking-status-update event:', error);
      return false;
    }
  }
}

// Singleton instance
let producerInstance = null;

function getProducer() {
  if (!producerInstance) {
    producerInstance = new KafkaProducer();
  }
  return producerInstance;
}

module.exports = { KafkaProducer, getProducer };
